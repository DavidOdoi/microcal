import type { StateAdjustments, StateIncomeTaxCode } from '@/lib/state-income-tax-estimates';
import type { ScenarioField, ScenarioValues } from './ScenarioCalculator';

const dollars = (key: string, label: string, help?: string): ScenarioField =>
  ({ key, label, prefix: '$', value: '', optional: true, advanced: true, help });
const rate = (key: string, label: string): ScenarioField => ({ key, label, value: '0', unit: '%', max: 100, advanced: true });
const choice = (key: string, label: string, options: [string, string][]): ScenarioField =>
  ({ key, label, value: options[0][0], options, advanced: true });
const count = (key: string, label: string, max = 2): ScenarioField =>
  ({ key, label, value: '0', max, step: '1', advanced: true });

const ohioFields: ScenarioField[] = [
  { ...choice('oh-employment', 'Residency and employment', [
    ['resident', 'Ohio resident working in Ohio'], ['resident-interstate', 'Ohio resident earning wages in another state'],
    ['reciprocal', 'Nonresident with confirmed reciprocal Ohio wages'], ['nonresident', 'Other nonresident or part-year Ohio resident'],
  ]), advanced: false },
  dollars('oh-magi', 'Ohio MAGI from the exemption or credit worksheet', 'Leave blank for the modeled wage-only MAGI.'),
  dollars('oh-worker-qualifying', 'Your qualifying income for the Ohio joint filing credit'),
  { ...dollars('oh-spouse-qualifying', 'Spouse qualifying income for the Ohio joint filing credit'), visibleWhen: v => v.status === 'joint' },
  choice('oh-city', 'Municipal tax situation', [
    ['same', 'One taxable city, or no city income tax'], ['different', 'Separate work and residence cities'],
    ['columbus', 'Columbus resident working in a different municipality'],
  ]),
  rate('oh-work-rate', 'Employment or single-city tax rate'),
  dollars('oh-work-wages', 'Taxable employment city wages'),
  { ...rate('oh-resident-rate', 'Residence city tax rate'), visibleWhen: v => v['oh-city'] === 'different' },
  { ...dollars('oh-resident-wages', 'Taxable residence city wages'), visibleWhen: v => v['oh-city'] !== 'same' },
  { ...dollars('oh-city-credit', 'Eligible residence city credit for tax paid elsewhere'), visibleWhen: v => v['oh-city'] === 'different' },
  rate('oh-school-rate', 'Residential school district income tax rate'),
  choice('oh-school-base', 'School district tax base', [['traditional', 'Traditional income'], ['earned', 'Earned income']]),
  { ...dollars('oh-school-wages', 'Qualifying school district earned wages'), visibleWhen: v => v['oh-school-base'] === 'earned' },
];

const oklahomaFields = [
  count('ok-seniors', 'Number of taxpayers age 65 or older', 2),
  count('ok-blind', 'Number of taxpayers who qualify for the blindness exemption', 2),
];

const oregonFields: ScenarioField[] = [
  dollars('or-fed-subtraction', 'Eligible Oregon subtraction for federal income tax', 'In the phaseout range, use the amount from your Oregon worksheet.'),
  dollars('or-transit-wages', 'Combined Oregon transit-taxable wages'),
  dollars('or-paid-leave', 'Actual combined employee Paid Leave Oregon contribution', 'Enter zero if the employer covers the entire employee share.'),
  count('or-covered-hours', 'Combined Workers’ Benefit Fund covered hours', 17568),
  choice('or-wbf-paid', 'Workers’ Benefit Fund contribution', [['employee', 'Employee pays the modeled share'], ['employer', 'Employer pays the full assessment']]),
  dollars('or-metro', 'Eligible taxable income for Metro Supportive Housing Services'),
  dollars('or-multnomah', 'Eligible taxable income for Multnomah County Preschool for All'),
  count('or-arts-adults', 'Eligible adult Portland Arts Tax filers'),
  choice('or-arts-household', 'Portland Arts Tax income threshold', [['filing', 'Use the federal filing status'], ['household', 'Use the joint household threshold']]),
];

const pennsylvaniaFields: ScenarioField[] = [
  choice('pa-local-kind', 'Local wage tax system', [['eit', 'Ordinary Earned Income Tax'], ['philadelphia', 'Philadelphia Wage Tax']]),
  { ...rate('pa-resident-rate', 'Total residential Earned Income Tax rate'), visibleWhen: v => v['pa-local-kind'] === 'eit' },
  { ...rate('pa-work-rate', 'Nonresident employment municipality rate'), visibleWhen: v => v['pa-local-kind'] === 'eit' },
  { ...rate('pa-philadelphia-rate', 'Applicable Philadelphia Wage Tax rate'),
    help: 'Use the effective rate for your residency and payment dates.', visibleWhen: v => v['pa-local-kind'] === 'philadelphia' },
  dollars('pa-local-wages', 'Qualifying local taxable wages'),
  dollars('pa-services-tax', 'Annual Local Services Tax'),
];

const rhodeIslandFields: ScenarioField[] = [
  dollars('ri-magi', 'Rhode Island modified AGI for phaseout purposes', 'Leave blank to use modeled Rhode Island adjusted gross income.'),
  { ...dollars('ri-covered', 'Your annual TDI-covered wages', 'Leave blank to use wages after qualifying pretax contributions. Enter zero for uncovered wages.'), visibleWhen: v => v.year === '2026' },
  { ...dollars('ri-spouse-covered', 'Spouse annual TDI-covered wages'), visibleWhen: v => v.year === '2026' && v.status === 'joint' },
  { ...dollars('ri-eitc', 'Qualifying federal Earned Income Tax Credit', 'Enter the amount you already qualify for. The estimate applies the 16% Rhode Island credit.'), visibleWhen: v => v.year === '2026' },
];

const fieldsByCode: Partial<Record<StateIncomeTaxCode, ScenarioField[]>> = {
  ohio: ohioFields, oklahoma: oklahomaFields, oregon: oregonFields, pennsylvania: pennsylvaniaFields, 'rhode-island': rhodeIslandFields,
};
export function regionalStateFields(code: StateIncomeTaxCode) { return fieldsByCode[code] ?? []; }

export function regionalStateInputs(code: StateIncomeTaxCode, values: ScenarioValues): Partial<StateAdjustments> {
  const n = (key: string) => Number(values[key] || 0);
  const optional = (key: string) => values[key]?.trim() ? n(key) : undefined;
  switch (code) {
    case 'ohio': return { ohio: { employment: values['oh-employment'] as NonNullable<StateAdjustments['ohio']>['employment'], magi: optional('oh-magi'), employeeQualifyingIncome: optional('oh-worker-qualifying'),
      spouseQualifyingIncome: optional('oh-spouse-qualifying'),
      local: {
        sameCity: values['oh-city'] === 'same', columbusCredit: values['oh-city'] === 'columbus',
        workRate: n('oh-work-rate'), workWages: optional('oh-work-wages'),
        residentRate: values['oh-city'] === 'columbus' ? 2.5 : n('oh-resident-rate'),
        residentWages: optional('oh-resident-wages'), credit: optional('oh-city-credit'),
        schoolRate: n('oh-school-rate'), schoolBase: values['oh-school-base'] === 'earned' ? 'earned' : 'traditional',
        schoolWages: optional('oh-school-wages'),
      },
    } };
    case 'oklahoma': return { oklahoma: { seniors: n('ok-seniors'), blind: n('ok-blind') } };
    case 'oregon': return { oregon: { federalSubtraction: optional('or-fed-subtraction'), transitWages: optional('or-transit-wages'),
      paidLeave: optional('or-paid-leave'), coveredHours: n('or-covered-hours'), employerPaysWbf: values['or-wbf-paid'] === 'employer',
      local: { metroIncome: optional('or-metro'), multnomahIncome: optional('or-multnomah'), artsAdults: n('or-arts-adults'),
        artsHousehold: values['or-arts-household'] === 'household' },
    } };
    case 'pennsylvania': return { pennsylvania: { kind: values['pa-local-kind'] === 'philadelphia' ? 'philadelphia' : 'eit',
      wages: optional('pa-local-wages'), servicesTax: n('pa-services-tax'), residentRate: n('pa-resident-rate'),
      workRate: values['pa-local-kind'] === 'philadelphia' ? n('pa-philadelphia-rate') : n('pa-work-rate'),
    } };
    case 'rhode-island': return { rhodeIsland: {
      modifiedAgi: optional('ri-magi'), coveredWages: optional('ri-covered'),
      spouseCoveredWages: optional('ri-spouse-covered'), federalEitc: optional('ri-eitc'),
    } };
    default: return {};
  }
}
