import { ohioLocalTaxes, oregonLocalTaxes, pennsylvaniaLocalTaxes, type OhioLocal, type OregonLocal, type PennsylvaniaLocal } from './regional-income-tax.ts';
import { calculateNyPfl2026 } from './payroll-calculations.ts';
import type { FilingStatus } from './federal-tax.ts';
import { calculateTexasIncomeTax, type TexasIncomeTaxInput } from './texas-income-tax-calculations.ts';

type Matrix = Partial<Record<FilingStatus, number[]>>;
type Rule = {
  rates: number[];
  ceilings?: Matrix;
  deduction?: number | Partial<Record<FilingStatus, number>> | 'federal';
  exemption?: number | Partial<Record<FilingStatus, number>>;
  dependent?: number;
  personalCredit?: number;
  dependentCredit?: number;
  payroll?: { label: string; rate: number; cap?: number };
  manualLocal?: boolean;
  notes?: string;
};

const same = (single: number, joint: number, head = single) => ({ single, separate: single, joint, head });
const ceilings = (single: number[], joint = single, head = single, separate = single) => ({ single, joint, head, separate });
const southCarolinaSciad = {
  single: { maximum: 15000, start: 40000, end: 95000 },
  separate: { maximum: 15000, start: 40000, end: 95000 },
  joint: { maximum: 30000, start: 80000, end: 190000 },
  head: { maximum: 22500, start: 60000, end: 142500 },
} satisfies Record<FilingStatus, { maximum: number; start: number; end: number }>;

export function southCarolinaIncomeAdjustedDeduction(federalAgi: number, status: FilingStatus) {
  const { maximum, start, end } = southCarolinaSciad[status];
  const phaseoutCents = Math.round(Math.max(0, Math.min(federalAgi, end) - start) * 100);
  const reduction = 10 * Math.floor(maximum * phaseoutCents / ((end - start) * 1000));
  return { maximum, reduction, deduction: maximum - reduction };
}

const rhodeIslandRates = [.0375, .0475, .0599];
const rhodeIslandSchedules = {
  2026: { brackets: [82050, 186450], bases: [0, 3076.88, 8035.88], deduction: same(11200, 22400, 16800), exemption: 5250, phaseStart: 261000, phaseStep: 7450 },
  2027: { brackets: [84700, 192550], bases: [0, 3176.25, 8299.13], deduction: { single: 11550, joint: 23150, separate: 11575, head: 17350 }, exemption: 5400, phaseStart: 269550, phaseStep: 7700 },
};

export const stateIncomeTaxRules = {
  alabama: { rates: [.02,.04,.05], ceilings: ceilings([500,3000],[1000,6000]), deduction: same(2500,5000), exemption: same(1500,3000,3000), manualLocal: true,
    notes: 'The default Alabama deduction is the minimum modeled amount. Enter your eligible deduction from the official income-based schedule if it is higher. You can also enter your eligible federal income tax deduction, dependent exemptions and overtime deduction. Federal payroll taxes do not count toward the federal income tax deduction.' },
  alaska: { rates: [0], payroll: { label: 'Alaska employee unemployment insurance', rate: .005, cap: 54200 },
    notes: 'The default unemployment estimate assumes one covered employer per worker. Enter a different employee contribution if your coverage differs. An entered Permanent Fund Dividend is federal taxable income and does not increase payroll wages.' },
  arizona: { rates: [.025], deduction: 'federal' },
  arkansas: { rates: [0,.02,.03,.034,.037], ceilings: ceilings([5599,11199,15999,26399]), deduction: 2470, personalCredit: 29,
    notes: 'This preview uses the supplied withholding deduction and credit as modeling assumptions. Confirm annual return amounts and any required table rounding against the final instructions.' },
  california: { rates: [.01,.02,.04,.06,.08,.093,.103,.113,.123], ceilings: ceilings(
    [11456,27157,42861,59498,75197,384109,460927,768213],
    [22912,54314,85722,118996,150394,768218,921854,1536426],
    [22927,54316,70018,86654,102356,522385,626864,1044771]),
    deduction: same(5900,11800,11800), personalCredit: 158, dependentCredit: 491,
    payroll: { label: 'California State Disability Insurance', rate: .013 },
    notes: 'California applies an additional 1% above $1 million of taxable income. Above $100,000 AGI the preview leaves exemption credits to the manual entry, so it will not overstate a credit while the tax-year phaseout schedule is unchecked.' },
  colorado: { rates: [.044], deduction: 'federal', manualLocal: true, payroll: { label: 'Colorado employee FAMLI contribution', rate: .0044, cap: 184500 },
    notes: 'Colorado starts with federal taxable income and applies state adjustments. Enter any required addbacks, including qualifying federal deductions that Colorado disallows. The model uses the 2026 statutory rate.' },
  connecticut: { rates: [.02,.045,.055,.06,.065,.069,.0699], ceilings: ceilings([10000,50000,100000,200000,250000,500000],[20000,100000,200000,400000,500000,1000000],[16000,80000,160000,320000,400000,800000],[10000,50000,100000,200000,250000,500000]),
    payroll: { label: 'Connecticut Paid Leave', rate: .005, cap: 184500 },
    notes: 'This preview calculates the initial tax and reduced-rate adjustment. Enter the recapture and personal tax credit from the official Connecticut worksheet. Those schedules are not automatically applied.' },
  delaware: { rates: [0,.022,.039,.048,.052,.0555,.066], ceilings: ceilings([2000,5000,10000,20000,25000,60000]), deduction: same(3250,6500), personalCredit: 110, dependentCredit: 110, manualLocal: true,
    payroll: { label: 'Delaware Paid Leave employee contribution', rate: .004, cap: 184500 },
    notes: 'The default Paid Leave amount assumes full coverage at the maximum employee rate. Enter your actual employee contribution if your employer covers part of it, offers parental-only coverage or is exempt. For a separate Delaware return, run each spouse’s wages separately.' },
  florida: { rates: [0] },
  georgia: { rates: [.0499], deduction: same(15000,30000), dependent: 5000,
    notes: 'Enter only eligible Georgia deductions and credits. Georgia overtime and cash tip deductions are separate from federal adjustments and eligibility rules.' },
  hawaii: { rates: [.014,.032,.055,.064,.068,.072,.076,.079,.0825,.09,.10,.11],
    ceilings: ceilings([9600,14400,19200,24000,36000,48000,125000,175000,225000,275000,325000],
      [19200,28800,38400,48000,72000,96000,250000,350000,450000,550000,650000],
      [14400,21600,28800,36000,54000,72000,187500,262500,337500,412500,487500]),
    deduction: same(8000,16000,12000), exemption: 1144, dependent: 1144, payroll: { label: 'Hawaii employee temporary disability estimate', rate: .005 },
    notes: 'The bracket calculation is an estimate. Hawaii may require tax-table lookups. TDI is capped per week, so the annual estimate assumes evenly distributed wages and 52 paid weeks.' },
  idaho: { rates: [.053], deduction: 'federal',
    notes: 'Enter the published 2026 zero-tax threshold in advanced settings to calculate Idaho tax and take-home pay. Enter eligible refundable food tax credits separately.' },
  illinois: { rates: [.0495], exemption: 2925, dependent: 2925,
    notes: 'Ordinary exemption allowances are phased out entirely above the applicable federal AGI ceiling. Enter any other eligible Illinois adjustments separately.' },
  indiana: { rates: [.0295], exemption: 1000, dependent: 1000, manualLocal: true,
    notes: 'Enter the applicable county rate and verify the county of residence or employment rules. Special dependent, renter, property-tax and senior deductions must be entered as eligible amounts.' },
  iowa: { rates: [.038], deduction: 'federal', personalCredit: 40, dependentCredit: 40, manualLocal: true,
    notes: 'Enter the applicable Iowa school district surtax percentage if it applies. The surtax is based on modeled state tax after credits, rather than wages.' },
  kansas: { rates: [.052,.0558], ceilings: ceilings([23000],[46000]), deduction: { single:3605,joint:8240,separate:4120,head:6180 }, exemption: same(9160,18320), dependent: 2320,
    notes: 'This uses continuous bracket calculations. Kansas may require a tax-table lookup on the return.' },
  kentucky: { rates: [.035], deduction: 3360, manualLocal: true,
    notes: 'The joint model uses one standard deduction. Joint filers evaluating separate calculations can run each spouse separately. Verify the locality’s taxable wage definition before entering occupational tax.' },
  louisiana: { rates: [.03], deduction: { single:12875,separate:12875,joint:25750,head:25750 },
    notes: 'The default deductions come from the supplied 2026 withholding schedule and are provisional for annual returns. Enter the applicable return deduction if confirmed.' },
  maine: { rates: [.058,.0675,.0715], ceilings: ceilings([27400,64850],[54850,129750],[41100,97300]), deduction: same(15700,31400,23550),
    exemption: same(5300,10600), payroll: { label: 'Maine employee Paid Family and Medical Leave contribution', rate: .005, cap: 184500 },
    notes: 'This uses the supplied 2026 phaseout schedules, the modeled employee Paid Leave share and a 2% surcharge above the applicable taxable-income threshold.' },
  maryland: { rates: [.02,.03,.04,.0475,.05,.0525,.055,.0575,.0625,.065],
    ceilings: ceilings([1000,2000,3000,100000,125000,150000,250000,500000,1000000],[1000,2000,3000,150000,175000,225000,300000,600000,1200000],[1000,2000,3000,150000,175000,225000,300000,600000,1200000]),
    deduction: same(3400,6800,6800), exemption: 3200, dependent:3200, manualLocal:true,
    notes: 'The default deduction is the provisional amount in the brief. Enter the applicable annual deduction and local tax. A manual annual local amount can reflect county-specific progressive brackets. State leave withholding is excluded by default.' },
  massachusetts: { rates: [.05], exemption: same(4400,8800,6800), dependent: 1000,
    payroll: { label: 'Massachusetts employee Paid Family and Medical Leave contribution', rate: .0046, cap: 184500 },
    notes: 'The model includes the capped eligible FICA deduction and the 2026 surtax. The maximum employee Paid Leave contribution is modeled by default and can be replaced with your actual employee cost.' },
  michigan: { rates: [.0425], exemption: 5900, dependent: 5900, manualLocal: true,
    notes: 'Enter the city tax rate and city-taxable wages after applicable local exemptions. Detroit and other taxing cities apply different exemptions and residency definitions.' },
  minnesota: { rates: [.0535,.068,.0785,.0985], ceilings: ceilings(
    [33310,109430,203150],[48700,193480,337930],[41010,164800,270060],[24350,96740,168965]),
    deduction: same(15300,30600,23000), dependent: 5300,
    payroll: { label: 'Minnesota employee Paid Leave contribution', rate: .0044, cap: 184500 },
    notes: 'The default uses the maximum ordinary employee Paid Leave contribution. Enter the applicable state deduction and employee contribution if your circumstances differ.' },
  mississippi: { rates: [0,.04], ceilings: ceilings([10000]), deduction: same(2300,4600,3400),
    exemption: same(6000,12000,8000), dependent: 1500,
    notes: 'For a combined return, the preview shows the lower estimate from a single calculation and a separate calculation using an equal split of joint deductions and exemptions. Use a taxable income override for a single combined calculation.' },
  missouri: { rates: [0,.02,.025,.03,.035,.04,.045,.047],
    ceilings: ceilings([1348,2696,4044,5392,6740,8088,9436]), deduction: 'federal', manualLocal: true,
    notes: 'Kansas City and St. Louis each impose a 1% earnings tax where applicable. The default federal income tax deduction uses the latest return schedule supplied in the brief and is provisional for 2026.' },
  montana: { rates: [.047, .0565], ceilings: ceilings([47500], [95000], [71250]), deduction: 'federal',
    notes: 'This estimate uses ordinary wage income. Enter your eligible refundable Montana Earned Income Tax Credit manually. Qualifying long-term capital gains use separate rules.' },
  nevada: { rates: [0], notes: 'Nevada has no individual state or local wage income tax. Employer business taxes and unemployment insurance are excluded from employee payroll deductions.' },
  'new-hampshire': { rates: [0], notes: 'New Hampshire has no individual wage income tax or mandatory statewide employee paid leave contribution. The estimate excludes taxes owed to another state.' },
  'new-jersey': { rates: [.014, .0175, .035, .05525, .0637, .0897, .1075],
    ceilings: ceilings([20000, 35000, 40000, 75000, 500000, 1000000]), exemption: 1000, dependent: 1500,
    notes: 'This models full-year New Jersey residency with ordinary private-sector employee coverage, unless you choose another arrangement or enter an actual contribution. Use eligible state amounts from your return worksheets. Out-of-state taxes and credits are excluded unless entered.' },
  'new-mexico': { rates: [.015, .032, .043, .047, .049, .059],
    ceilings: ceilings([5500, 16500, 33500, 66500, 210000], [8000, 25000, 50000, 100000, 315000],
      [8000, 25000, 50000, 100000, 315000], [4000, 12500, 25000, 50000, 157500]),
    deduction: 'federal',
    notes: 'The estimate applies the low- and middle-income exemption and any eligible special dependent deduction. Enter confirmed military income exemptions, state adjustments and eligible credits separately.' },
  'new-york': { rates: [.039, .044, .0515, .054, .059, .0685, .0965, .103, .109],
    ceilings: ceilings([8500, 11700, 13900, 80650, 215400, 1077550, 5000000, 25000000],
      [17150, 23600, 27900, 161550, 323200, 2155350, 5000000, 25000000],
      [12800, 17650, 20900, 107650, 269300, 1616450, 5000000, 25000000]),
    deduction: same(8000, 16050, 11200), dependent: 1000,
    notes: 'The 2026 planning estimate uses ordinary W-2 wages and an independent New York deduction. Local credits are entered manually. Taxes or credits due to another state are outside the estimate.' },
  'north-dakota': { rates: [0, .0195, .025],
    ceilings: ceilings([49575, 250400], [82800, 304850], [66400, 277600], [41400, 152425]),
    deduction: 'federal',
    notes: 'North Dakota starts with federal taxable income. Enter applicable state additions, subtractions and credits. The calculator uses the 2026 state schedule and keeps federal payroll taxes separate.' },
  ohio: { rates: [0, .0275], ceilings: ceilings([26050]),
    notes: 'Ohio uses enacted 2026 rates and the exemption amounts from the draft 2026 instructions. City and school district inputs default to zero. Enter the verified rates and wage bases that apply to you.' },
  oklahoma: { rates: [0, .025, .035, .045], ceilings: ceilings([3750, 4900, 7200], [7500, 9800, 14400], [7500, 9800, 14400]),
    deduction: same(6350, 12700, 9350), exemption: 1000, dependent: 1000 },
  oregon: { rates: [.0475, .0675, .0875, .099], ceilings: ceilings([4550, 11400, 125000], [9100, 22800, 250000], [9100, 22800, 250000]),
    deduction: same(2900, 5800, 4650), personalCredit: 260, dependentCredit: 260,
    notes: 'Oregon uses the 2026 estimated-tax schedule. Verify final OR-40 figures before filing. If you are in the federal tax subtraction phaseout, enter the eligible amount from your Oregon worksheet. The Workers’ Benefit Fund assessment is included when covered hours are entered.' },
  pennsylvania: { rates: [.0307], payroll: { label: 'Pennsylvania employee unemployment compensation', rate: .0007 },
    notes: 'Pennsylvania starts with gross wages for this model. Enter only eligible Pennsylvania-specific subtractions, or use Pennsylvania taxable compensation from your records. Set the applicable local rates and enter any Local Services Tax separately.' },
  'rhode-island': { rates: rhodeIslandRates, payroll: { label: 'Rhode Island Temporary Disability Insurance (TDI)', rate: .011 },
    notes: 'This model assumes full-year Rhode Island residency. In 2027 it estimates state income tax only. The phaseout bands are provisional pending the final worksheet.' },
  'south-carolina': { rates: [.0199, .0521], ceilings: ceilings([30000]), dependent: 5040,
    notes: 'This estimate uses the 2026 South Carolina reform for full-year residents. Enter any required South Carolina conformity adjustments and credits you have already qualified for. The 2027 state parameters are pending.' },
  'south-dakota': { rates: [0] },
} satisfies Record<string, Rule>;

export type StateIncomeTaxCode = keyof typeof stateIncomeTaxRules;
export const incomeTaxStateName = (code: StateIncomeTaxCode) => code.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
export const hasStateIncomeTax = (code: StateIncomeTaxCode) => stateIncomeTaxRules[code].rates.some(rate => rate > 0);
const amount = (config: number | Partial<Record<FilingStatus, number>> | undefined, status: FilingStatus) =>
  typeof config === 'number' ? config : config?.[status] ?? 0;

export function stateBracketTax(taxable: number, thresholds: number[], rates: number[]) {
  let total = 0;
  let lower = 0;
  for (let i = 0; i < rates.length; i++) {
    const upper = thresholds[i] ?? Infinity;
    total += Math.max(0, Math.min(taxable, upper) - lower) * rates[i];
    lower = upper;
  }
  return total;
}

export type StateAdjustments = {
  dependents: number; deduction?: number; adjustments: number; addbacks: number; credits?: number;
  refundable: number; localRate: number; localTaxable?: number; localTax?: number; payroll?: number;
  threshold?: number; federalDeduction?: number; employeeOvertime: number; spouseOvertime: number; tips: number;
  recapture: number; dividend: number; taxableOverride?: number; payrollRate?: number;
  claimedAsDependent?: boolean;
  voluntaryPremiums?: number;
  northDakotaEmployment?: 'resident' | 'resident-interstate' | 'reciprocal-wages' | 'other-nonresident';
  ohio?: { employment?: 'resident' | 'resident-interstate' | 'reciprocal' | 'nonresident'; magi?: number; employeeQualifyingIncome?: number; spouseQualifyingIncome?: number; local: OhioLocal };
  oklahoma?: { seniors: number; blind: number };
  oregon?: { federalSubtraction?: number; transitWages?: number; paidLeave?: number; coveredHours: number; employerPaysWbf: boolean; local: OregonLocal };
  pennsylvania?: PennsylvaniaLocal;
  southDakotaWorksOutOfState?: boolean;
  rhodeIsland?: { modifiedAgi?: number; coveredWages?: number; spouseCoveredWages?: number; federalEitc?: number };
  newYork?: {
    residence: 'other' | 'nyc' | 'yonkers' | 'nonresident';
    work: 'other' | 'nyc' | 'yonkers' | 'outside';
    subtractions?: number;
    yonkersEarnings?: number;
    yonkersStateTaxBase?: number;
    localCredit?: number;
    paidFamilyLeave?: number;
    disability?: number;
    disabilityWeeks?: number;
    spouseDisabilityWeeks?: number;
  };
  newJersey?: {
    grossIncome?: number; federalOnlyRetirement: number; extraExemptions: number;
    propertyDeduction: number; claimPropertyCredit: boolean;
    coveredWages?: number; spouseCoveredWages?: number; governmentCoverage: boolean; spouseGovernmentCoverage: boolean;
  };
};

const newJerseyInsurancePrograms = [
  { label: 'New Jersey Unemployment Insurance', rate: .003825, cap: 44800 },
  { label: 'New Jersey Workforce Development', rate: .000425, cap: 44800 },
  { label: 'New Jersey Temporary Disability Insurance', rate: .0019, cap: 171100 },
  { label: 'New Jersey Family Leave Insurance', rate: .0023, cap: 171100 },
];

const moneyCents = (dollars: number) => Math.round(dollars * 100);
const phase = (agi: number, start: number, range: number) => 1 - Math.max(0, Math.min(1, (agi - start) / range));

export function estimateStateIncomeTax(code: StateIncomeTaxCode, input: TexasIncomeTaxInput, extra: StateAdjustments) {
  const rule: Rule = stateIncomeTaxRules[code];
  const ri = code === 'rhode-island' ? extra.rhodeIsland : undefined;
  const rhodeIslandStateOnly = code === 'rhode-island' && input.year === 2027;
  const federal = calculateTexasIncomeTax(rhodeIslandStateOnly ? { ...input, year: 2026 } : input, extra.dividend, code === 'south-dakota');
  const status = input.status;
  const workers = [input.employee, ...(status === 'joint' && input.spouse ? [input.spouse] : [])];
  const eligibles = status === 'joint' ? 2 : 1;
  const nj = extra.newJersey;
  const oh = code === 'ohio' ? extra.ohio : undefined;
  const or = code === 'oregon' ? extra.oregon : undefined;
  const ohioReciprocal = oh?.employment === 'reciprocal';
  const ndEmployment = code === 'north-dakota' ? extra.northDakotaEmployment ?? 'resident' : undefined;
  const ndReciprocalWages = ndEmployment === 'reciprocal-wages';
  const ny = code === 'new-york' ? extra.newYork : undefined;
  const agi = code === 'new-jersey'
    ? (nj?.grossIncome ?? federal.federalWages + (nj?.federalOnlyRetirement ?? 0)) + extra.addbacks
    : code === 'pennsylvania' ? federal.gross / 100 + extra.addbacks
      : federal.federal.agi + extra.addbacks - (ny?.subtractions ?? 0);
  const sciad = code === 'south-carolina' ? southCarolinaIncomeAdjustedDeduction(federal.federal.agi, status) : undefined;
  let deduction = rule.deduction === 'federal' ? federal.federal.deduction : amount(rule.deduction, status);
  let exemptions = typeof rule.exemption === 'number' ? rule.exemption * eligibles : amount(rule.exemption, status);
  exemptions += (rule.dependent ?? 0) * extra.dependents;
  let adjustment = extra.adjustments;
  let credit = (rule.personalCredit ?? 0) * eligibles + (rule.dependentCredit ?? 0) * extra.dependents;
  let surtax = 0;
  let dependentDeduction = 0;
  let riAllowancePercent = 100;
  const riSchedule = code === 'rhode-island' ? rhodeIslandSchedules[rhodeIslandStateOnly ? 2027 : 2026] : undefined;
  const riAgi = Math.max(0, agi - adjustment);
  if (riSchedule) {
    const excess = Math.max(0, (ri?.modifiedAgi ?? riAgi) - riSchedule.phaseStart);
    riAllowancePercent = Math.max(0, 100 - 20 * Math.ceil(excess / riSchedule.phaseStep));
    deduction = riSchedule.deduction[status] * riAllowancePercent / 100;
    const personalExemptions = eligibles - Number(Boolean(input.qualifyingSurvivingSpouse || extra.claimedAsDependent));
    exemptions = riSchedule.exemption * (personalExemptions + extra.dependents) * riAllowancePercent / 100;
  }

  if (code === 'alabama') adjustment += (extra.federalDeduction ?? federal.federalTax / 100)
    + Math.min(extra.employeeOvertime,1000) + (status === 'joint' && input.spouse ? Math.min(extra.spouseOvertime,1000) : 0);
  if (code === 'georgia') adjustment += Math.min(extra.employeeOvertime,1750) + Math.min(extra.tips,1750);
  if (code === 'colorado' && agi > 300000) deduction = Math.min(deduction, status === 'joint' ? 2000 : 1000);
  if (code === 'illinois' && agi > (status === 'joint' ? 500000 : 250000)) exemptions = 0;
  if (code === 'iowa' && status === 'head') credit += 40;
  if (code === 'connecticut') {
    const full = { single:15000,joint:24000,separate:12000,head:19000 }[status];
    const start = { single:30000,joint:48000,separate:24000,head:38000 }[status];
    exemptions = Math.max(0, full - 1000 * Math.ceil(Math.max(0, agi - start) / 1000));
    const limits = { single:[56500,5000,25,250], joint:[100500,5000,50,500], separate:[50250,2500,25,250], head:[78500,4000,40,400] }[status];
    const [startPhase, width, step, cap] = limits;
    surtax = Math.min(cap, Math.ceil(Math.max(0,agi-startPhase)/width)*step) + extra.recapture;
  }
  if (code === 'maine') {
    deduction *= phase(agi, {single:102250,separate:102250,joint:204550,head:153400}[status], status === 'joint' ? 150000 : status === 'head' ? 112500 : 75000);
    exemptions *= phase(agi, {single:341000,separate:204575,joint:409150,head:375050}[status], status === 'separate' ? 62500 : 125000);
  }
  if (code === 'maryland') {
    const [a,b,c] = status === 'joint' || status === 'head' ? [150000,175000,200000] : [100000,125000,150000];
    exemptions *= agi <= a ? 1 : agi <= b ? .5 : agi <= c ? .25 : 0;
  }
  if (code === 'minnesota') {
    const [start, next] = status === 'separate' ? [122200,168900] : [244400,337800];
    const reduction = .03 * Math.max(0, Math.min(agi,next) - start) + .10 * Math.max(0, agi - next);
    deduction -= agi > 1107750 ? deduction * .8 : Math.min(reduction, deduction * .8);
    const threshold = {single:244500,joint:366700,separate:183350,head:305600}[status];
    exemptions *= Math.max(0, 1 - .02 * Math.ceil(Math.max(0, agi - threshold) / (status === 'separate' ? 1250 : 2500)));
  }
  if (code === 'missouri') {
    const rate = agi <= 25000 ? .35 : agi <= 50000 ? .25 : agi <= 100000 ? .15 : agi <= 125000 ? .05 : 0;
    adjustment += extra.federalDeduction ?? Math.min(status === 'joint' ? 10000 : 5000, rate * federal.federalTax / 100);
  }
  let federalSubtraction = 0;
  let ohioJointCredit = 0;
  let orSubtractionRequired = false;
  const ohioMagi = oh?.magi ?? Math.max(0, agi - extra.adjustments);
  if (code === 'ohio') {
    const exemption = ohioMagi <= 40000 ? 2400 : ohioMagi <= 80000 ? 2150 : ohioMagi < 500000 ? 1900 : 0;
    exemptions = exemption * ((extra.claimedAsDependent ? Math.max(0, eligibles - 1) : eligibles) + extra.dependents);
  }
  if (code === 'oklahoma') {
    const taxpayerCount = extra.claimedAsDependent || input.qualifyingSurvivingSpouse ? 1 : 0;
    exemptions -= taxpayerCount * 1000;
    const eligibleAdults = Math.max(0, eligibles - taxpayerCount);
    const threshold = { single: 15000, joint: 25000, separate: 12500, head: 19000 }[status];
    const seniorCount = federal.federal.agi <= threshold && !input.qualifyingSurvivingSpouse ? extra.oklahoma?.seniors ?? 0 : 0;
    exemptions += 1000 * (Math.min(eligibleAdults, seniorCount) + Math.min(eligibleAdults, extra.oklahoma?.blind ?? 0));
  }
  if (code === 'oregon') {
    const jointGroup = status === 'joint' || status === 'head';
    const maxSubtraction = status === 'separate' ? 4375 : 8750;
    const phaseStart = jointGroup ? 250000 : 125000;
    const phaseEnd = jointGroup ? 290000 : 145000;
    orSubtractionRequired = federal.federal.agi >= phaseStart && federal.federal.agi < phaseEnd
      && or?.federalSubtraction === undefined;
    const cap = federal.federal.agi >= phaseEnd ? 0 : maxSubtraction;
    federalSubtraction = Math.min(federal.federalTax / 100, cap, or?.federalSubtraction ?? cap);
    adjustment += federalSubtraction;
    const eligiblePeople = eligibles - (extra.claimedAsDependent || input.qualifyingSurvivingSpouse ? 1 : 0) + extra.dependents;
    credit = federal.federal.agi <= (jointGroup ? 200000 : 100000) ? eligiblePeople * 260 : 0;
  }
  if (code === 'new-york' && status === 'single' && extra.claimedAsDependent) deduction = 3100;
  if (code === 'new-jersey') {
    exemptions += nj?.extraExemptions ?? 0;
    if (!nj?.claimPropertyCredit) deduction += Math.min(15000, nj?.propertyDeduction ?? 0);
  }
  if (code === 'new-mexico') {
    const [threshold, rate] = status === 'single' ? [20000, .15] : status === 'separate' ? [15000, .20] : [30000, .10];
    const exemptionCount = (extra.claimedAsDependent ? 0 : eligibles) + extra.dependents;
    exemptions = Math.max(0, 2500 - Math.max(0, federal.federal.agi - threshold) * rate) * exemptionCount;
    if (!extra.claimedAsDependent && (status === 'joint' || status === 'head')) {
      dependentDeduction = 4000 * Math.max(0, extra.dependents - 1);
      adjustment += dependentDeduction;
    }
  }
  if (code === 'massachusetts') adjustment += workers.reduce((sum, worker) => {
    const wages = worker.wages - worker.cafeteria;
    return sum + Math.min(2000, .062 * Math.min(184500,wages) + .0145*wages);
  },0);
  if (!riSchedule) deduction = sciad?.deduction ?? extra.deduction ?? deduction;
  const stateTaxable = ndReciprocalWages || ohioReciprocal ? 0 : extra.taxableOverride ?? (code === 'north-dakota'
    ? Math.max(0, federal.federal.taxableIncome + extra.addbacks - adjustment)
    : Math.max(0, agi - deduction - exemptions - adjustment));
  const taxable = code === 'arkansas' && stateTaxable <= 94700 ? Math.floor(stateTaxable / 100) * 100 + 50
    : code === 'delaware' && stateTaxable <= 60000 && stateTaxable > 2000 ? Math.floor(stateTaxable/50)*50+25 : stateTaxable;
  const njJointSchedule = code === 'new-jersey' && (status === 'joint' || status === 'head');
  const belowNjMinimum = code === 'new-jersey' && agi <= (njJointSchedule ? 20000 : 10000);
  const thresholds = njJointSchedule ? [20000, 50000, 70000, 80000, 150000, 500000, 1000000] : riSchedule?.brackets ?? rule.ceilings?.[status] ?? [];
  const rates = njJointSchedule ? [.014, .0175, .0245, .035, .05525, .0637, .0897, .1075] : rule.rates;
  let grossTax = belowNjMinimum ? 0 : stateBracketTax(taxable, thresholds, rates);
  if (code === 'arkansas') {
    if (stateTaxable <= 94700) {
      const cutoffs = [5599,11199,15999,26399,94700];
      const index = cutoffs.findIndex(limit => stateTaxable <= limit);
      grossTax = taxable * rule.rates[index] - [0,111.98,223.97,287.97,367.16][index];
    } else {
      const wholeDollars = Math.round(stateTaxable);
      const transition = Math.max(0, 290 - 10 * Math.max(0, Math.floor((wholeDollars - 94701) / 100)));
      grossTax = taxable * .037 - 79.90 - transition;
    }
    grossTax = Math.round(grossTax);
  }
  if (code === 'mississippi' && status === 'joint' && input.spouse && extra.taxableOverride === undefined) {
    const perWorker = (input.adjustments + adjustment + exemptions + deduction - extra.addbacks) / 2;
    const splitTax = workers.reduce((sum, worker) =>
      sum + Math.max(0, worker.wages - worker.traditional - worker.cafeteria - perWorker - 10000) * .04, 0);
    grossTax = Math.min(grossTax, splitTax);
  }
  if (code === 'missouri') {
    const cutoffs = rule.ceilings?.[status] ?? [];
    const bracket = cutoffs.findIndex(limit => taxable <= limit);
    const index = bracket < 0 ? cutoffs.length : bracket;
    grossTax = [0,0,27,61,101,148,202,263][index] + Math.max(0, taxable - (cutoffs[index - 1] ?? 0)) * rule.rates[index];
  }
  let ndTaxCents: number | undefined;
  if (code === 'north-dakota') {
    const [zeroRateLimit, topRateStart] = thresholds;
    const taxableCents = moneyCents(taxable);
    const lowerSlice = Math.max(0, taxableCents - zeroRateLimit * 100);
    const upperSlice = taxableCents - topRateStart * 100;
    // The upper schedule uses the published, cent-rounded base tax in Form ND-1ES.
    const topBaseCents = { single: 391609, joint: 432998, separate: 216499, head: 411840 }[status];
    ndTaxCents = upperSlice > 0
      ? topBaseCents + Math.round(upperSlice * 25 / 1000)
      : Math.round(lowerSlice * 195 / 10000);
    grossTax = ndTaxCents / 100;
  }
  if (code === 'ohio' && taxable > 26050) {
    grossTax += 332;
    const spousesQualify = status === 'joint' && input.spouse && !input.qualifyingSurvivingSpouse
      && workers.every((worker, index) => ((index === 0 ? oh?.employeeQualifyingIncome : oh?.spouseQualifyingIncome)
        ?? (worker.wages - worker.traditional - worker.cafeteria)) >= 500);
    if (spousesQualify && ohioMagi < 500000) {
      const creditBase = Math.max(0, ohioMagi - exemptions);
      const rate = creditBase <= 25000 ? .20 : creditBase <= 50000 ? .15 : creditBase <= 75000 ? .10 : .05;
      ohioJointCredit = Math.min(650, Math.max(0, grossTax - (extra.credits ?? 0)) * rate);
    }
  }
  if (code === 'idaho') grossTax = Math.max(0,stateTaxable-(extra.threshold ?? 0))*.053;
  if (code === 'california') {
    surtax += Math.max(0, stateTaxable - 1e6) * .01;
    if (agi > 100000) credit = 0;
  }
  if (rhodeIslandStateOnly) surtax = Math.max(0, stateTaxable - 1e6) * .01;
  if (code === 'massachusetts') surtax += Math.max(0, stateTaxable - 1107750) * .04;
  if (code === 'maine') surtax += Math.max(0, stateTaxable - (status === 'single' || status === 'separate' ? 750000 : 1000000)) * .02;

  const riEitc = riSchedule && !rhodeIslandStateOnly ? (ri?.federalEitc ?? 0) * .16 : 0;
  const refundable = riEitc + (ndReciprocalWages || ohioReciprocal ? 0 : extra.refundable) + (code === 'new-jersey' && nj?.claimPropertyCredit ? 50 : 0);
  const appliedNonrefundable = Math.min(Math.max(0, grossTax + surtax), (extra.credits ?? credit) + ohioJointCredit);
  const bracketIndex = thresholds.findIndex(limit => taxable < limit);
  const rateIndex = bracketIndex < 0 ? rates.length - 1 : bracketIndex;
  const scFutureSciad = sciad && extra.taxableOverride === undefined
    ? southCarolinaIncomeAdjustedDeduction(federal.federal.agi + 1000, status) : undefined;
  const scMarginalRate = sciad && scFutureSciad
    ? (stateBracketTax(Math.max(0, agi + 1000 - scFutureSciad.deduction - exemptions - adjustment), thresholds, rates) - grossTax) / 10
    : undefined;
  const marginalRate = belowNjMinimum || ndReciprocalWages ? 0 : rates[rateIndex] * 100;
  const riReturnTax = riSchedule
    ? riSchedule.bases[rateIndex] + (taxable - (thresholds[rateIndex - 1] ?? 0)) * rates[rateIndex]
    : 0;
  const stateTaxUnavailable = oh?.employment === 'nonresident' ? 'Ohio nonresident income allocation is required.'
    : orSubtractionRequired ? 'Enter the eligible Oregon federal income tax subtraction from your worksheet to complete this estimate.'
    : ndEmployment === 'other-nonresident' ? 'North Dakota nonresident income allocation is required.'
    : code === 'idaho' && extra.threshold === undefined ? 'Enter the 2026 Idaho threshold.'
    : code === 'new-york' && ny?.residence === 'nonresident' ? 'New York nonresident or part-year income allocation is required.'
      : code === 'new-york' && agi > 107650 ? 'A New York supplemental tax worksheet is required above $107,650 of New York adjusted gross income.'
        : undefined;
  const ordinaryTax = Math.max(0, grossTax + surtax - appliedNonrefundable);
  const stateBeforeRefund = ndTaxCents === undefined
    ? moneyCents(code === 'oregon' || code === 'oklahoma' || code === 'ohio' || riSchedule || sciad ? Math.round(ordinaryTax * 1e7) / 1e7 : ordinaryTax)
    : Math.max(0, ndTaxCents - moneyCents(appliedNonrefundable));
  const stateTax = stateTaxUnavailable ? null : stateBeforeRefund - moneyCents(refundable);
  const localBase = code === 'iowa' ? Math.max(0,(stateTax ?? 0)/100)
    : code === 'indiana' || code === 'maryland' ? stateTaxable : federal.gross / 100;
  let localTax: number | null = moneyCents(extra.localTax ?? ((extra.localTaxable ?? localBase) * extra.localRate / 100));
  let localTaxUnavailable: string | undefined;
  let newYorkCityTax = 0;
  let yonkersTax: number | null = 0;
  if (code === 'new-york') {
    if (ny?.residence === 'nyc') {
      const cityThresholds = { single: [12000, 25000, 50000], separate: [12000, 25000, 50000],
        joint: [21600, 45000, 90000], head: [14400, 30000, 60000] }[status];
      newYorkCityTax = moneyCents(stateBracketTax(stateTaxable, cityThresholds, [.03078, .03762, .03819, .03876]));
    } else if (ny?.residence === 'yonkers') {
      const base = ny.yonkersStateTaxBase ?? (stateTax === null ? undefined : stateBeforeRefund / 100);
      yonkersTax = base !== undefined ? moneyCents(base * .1675) : null;
      if (yonkersTax === null) localTaxUnavailable = 'Enter your adjusted state tax from the Yonkers worksheet.';
    }
    if (ny?.work === 'yonkers' && ny.residence !== 'yonkers') {
      if (ny.yonkersEarnings === undefined) {
        yonkersTax = null;
        localTaxUnavailable = 'Enter Yonkers taxable earnings after applicable exemptions and exclusions.';
      } else {
        yonkersTax = moneyCents(ny.yonkersEarnings * .005);
      }
    }
    localTax = yonkersTax === null ? null : Math.max(0, newYorkCityTax + yonkersTax - moneyCents(ny?.localCredit ?? 0));
  }
  const localTaxDetails = oh ? ohioLocalTaxes(oh.local, federal.gross / 100, Math.max(0, ohioMagi - exemptions))
    : or ? oregonLocalTaxes(or.local, status, stateTaxable)
      : code === 'pennsylvania' && extra.pennsylvania ? pennsylvaniaLocalTaxes(extra.pennsylvania, federal.gross / 100) : [];
  if (localTaxDetails.length) localTax = localTaxDetails.reduce((total, item) => total + item.cents, 0);
  if (orSubtractionRequired && or && or.local.artsAdults > 0) localTax = null;

  const modeledPayroll = rule.payroll ? workers.reduce((sum,worker) => {
    const share = Math.min(rule.payroll!.cap ?? Infinity,worker.wages)*(extra.payrollRate === undefined ? rule.payroll!.rate : extra.payrollRate / 100);
    return sum + (code === 'hawaii' ? Math.min(390,share) : share);
  },0) : 0;
  let statePayrollDetails = code === 'new-jersey' && extra.payroll === undefined
    ? newJerseyInsurancePrograms.map(({ label, rate, cap }, index) => ({
      label,
      cents: workers.reduce((sum, worker, workerIndex) => {
        const covered = (workerIndex === 0 ? nj?.coveredWages : nj?.spouseCoveredWages) ?? worker.wages;
        const government = workerIndex === 0 ? nj?.governmentCoverage : nj?.spouseGovernmentCoverage;
        const employeeRate = index === 0 && government ? .000825 : rate;
        return sum + moneyCents(Math.min(covered, cap) * employeeRate);
      }, 0),
    })) : [];
  if (code === 'new-york') {
    const paidFamilyLeave = workers.reduce((sum, worker) =>
      sum + moneyCents(calculateNyPfl2026(worker.wages, 0, ny?.work !== 'outside')), 0);
    const disability = workers.reduce((sum, worker, index) => {
      const weeks = (index === 0 ? ny?.disabilityWeeks : ny?.spouseDisabilityWeeks) ?? 52;
      return sum + (ny?.work === 'outside' ? 0 : moneyCents(Math.min(worker.wages * .005, weeks * .6)));
    }, 0);
    statePayrollDetails = [
      { label: 'New York Paid Family Leave', cents: ny?.paidFamilyLeave === undefined ? paidFamilyLeave : moneyCents(ny.paidFamilyLeave) },
      { label: 'New York disability insurance', cents: ny?.disability === undefined ? disability : moneyCents(ny.disability) },
    ];
  }
  if (code === 'oregon') {
    const transit = moneyCents((or?.transitWages ?? federal.gross / 100) * .001);
    const leave = moneyCents(or?.paidLeave ?? workers.reduce((sum, worker) => sum + Math.min(worker.wages, 184500) * .006, 0));
    const fund = or?.employerPaysWbf ? 0 : moneyCents((or?.coveredHours ?? 0) * .009);
    statePayrollDetails = [
      { label: 'Oregon Statewide Transit Tax', cents: transit },
      { label: 'Employee Paid Leave Oregon', cents: leave },
      { label: 'Workers’ Benefit Fund assessment', cents: fund },
    ];
  }
  if (riSchedule && !rhodeIslandStateOnly) {
    const tdi = workers.reduce((sum, worker, index) => {
      const covered = (index === 0 ? ri?.coveredWages : ri?.spouseCoveredWages)
        ?? worker.wages - worker.traditional - worker.cafeteria;
      return sum + moneyCents(Math.min(100000, covered) * .011);
    }, 0);
    statePayrollDetails = [{ label: 'Rhode Island Temporary Disability Insurance (TDI)', cents: tdi }];
  }
  const statePayroll = rhodeIslandStateOnly ? 0 : extra.payroll === undefined && statePayrollDetails.length
    ? statePayrollDetails.reduce((sum, program) => sum + program.cents, 0) : moneyCents(extra.payroll ?? modeledPayroll);
  const takeHomeUnavailable = rhodeIslandStateOnly
    ? '2027 take-home is unavailable while federal tax inputs and Rhode Island TDI parameters are pending.'
    : code === 'south-dakota' && extra.southDakotaWorksOutOfState
    ? 'South Dakota income tax is $0. Your work state may tax those wages, so combined take-home is unavailable.'
    : ohioReciprocal
    ? 'Qualifying reciprocal wages are exempt from Ohio state income tax. Your home state may tax the wages, and Ohio municipal taxes can still apply.'
    : oh?.employment === 'resident-interstate' ? 'This estimate excludes income tax owed to another state. Combined take-home is unavailable.'
    : ndReciprocalWages
    ? 'Qualifying wages are exempt from North Dakota income tax. Minnesota or Montana taxes may apply, so combined take-home is unavailable.'
    : ndEmployment === 'resident-interstate'
      ? 'This estimate shows North Dakota tax with any credits you entered. Tax owed to another state is excluded from the model, so combined take-home is unavailable.'
      : undefined;
  const totalTax = stateTax === null || localTax === null || takeHomeUnavailable ? null : federal.totalTax + stateTax + localTax + statePayroll;
  const afterTax = totalTax === null ? null : code === 'oregon' || riSchedule
    ? Math.round(Math.round((federal.gross - totalTax + stateBeforeRefund - ordinaryTax * 100) * 1e5) / 1e5)
    : federal.gross - totalTax;
  const deductions = federal.deductions + moneyCents(extra.voluntaryPremiums ?? 0);
  const cash = afterTax === null ? null : afterTax - deductions;
  return { ...federal, stateAgi: riSchedule ? riAgi : agi, grossStateTax: grossTax, sciad, scMarginalRate, surtax, riAllowancePercent, riEitc, riReturnTax, stateTaxable, stateTax, localTax, localTaxDetails, federalSubtraction, ohioJointCredit, takeHomeUnavailable, zeroRateLimit: code === 'north-dakota' ? thresholds[0] : undefined, newYorkCityTax, yonkersTax, stateTaxUnavailable, localTaxUnavailable, statePayroll, totalTax, afterTax, cash, deduction, exemptions,
    deductions, statePayrollDetails, marginalRate, appliedNonrefundable, refundable, dependentDeduction, includedIncome: federal.gross, periodicCash: cash === null ? null : Math.round(cash/input.periods) };
}
