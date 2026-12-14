'use client';

import Link from 'next/link';

import { calculateTexasIncomeTax, texasIncomeTaxYear, validateTexasIncomeTax, type TexasIncomeTaxInput } from '@/lib/texas-income-tax-calculations';
import { estimateStateIncomeTax, hasStateIncomeTax, incomeTaxStateName, stateIncomeTaxRules, type StateAdjustments, type StateIncomeTaxCode } from '@/lib/state-income-tax-estimates';
import { regionalStateFields, regionalStateInputs } from './RegionalStateFields';
import { PaycheckDistribution } from './PaycheckDistribution';
import { ScenarioCalculator, scenarioMoney as money, type ScenarioField, type ScenarioValues } from './ScenarioCalculator';

const usd = (cents: number) => money(cents / 100);
const percent = (value: number) => `${value.toFixed(2)}%`;
const joint = ({ status }: ScenarioValues) => status === 'joint';
const contributionFields = [
  { key: 'traditional', label: 'Eligible traditional 401(k) contribution', help: 'Reduces federal income-taxable wages. Social Security and Medicare generally still apply.' },
  { key: 'roth', label: 'Roth 401(k) contribution', help: 'Reduces cash take-home without reducing federal income-taxable or FICA wages.' },
  { key: 'cafeteria', label: 'Eligible FICA-exempt cafeteria-plan deductions', help: 'Enter benefits already eligible for exclusion from both federal income tax and FICA.' },
];

const fields: ScenarioField[] = [
  { key: 'year', label: 'Tax year', value: String(texasIncomeTaxYear), options: [[String(texasIncomeTaxYear), String(texasIncomeTaxYear)]] },
  { key: 'wages', label: 'Annual gross W-2 wages', prefix: '$', value: '75000' },
  { key: 'status', label: 'Filing status', value: 'single', options: [['single', 'Single'], ['joint', 'Married filing jointly'], ['separate', 'Married filing separately'], ['head', 'Head of household']] },
  { key: 'spouse-wages', label: 'Spouse annual gross W-2 wages', prefix: '$', value: '0', visibleWhen: joint },
  { key: 'periods', label: 'Pay frequency', value: '12', options: [['52', 'Weekly'], ['26', 'Biweekly'], ['24', 'Semimonthly'], ['12', 'Monthly'], ['1', 'Annually']] },
  ...contributionFields.map(field => ({ ...field, prefix: '$', value: '0', advanced: true })),
  ...contributionFields.map(field => ({ ...field, key: `spouse-${field.key}`, label: `Spouse: ${field.label}`, prefix: '$', value: '0', advanced: true, visibleWhen: joint })),
  { key: 'deduction', label: 'Federal deduction choice', value: 'standard', options: [['standard', 'Regular standard deduction'], ['itemized', 'Entered itemized deduction']], advanced: true },
  { key: 'itemized', label: 'Eligible federal itemized deduction', prefix: '$', value: '0', advanced: true, visibleWhen: ({ deduction }) => deduction === 'itemized' },
  { key: 'adjustments', label: 'Other qualified federal deductions', prefix: '$', value: '0', advanced: true, help: 'Enter eligible adjustments to income only. Keep payroll contributions and itemized deductions out of this field.' },
  { key: 'credits', label: 'Eligible federal nonrefundable credits', prefix: '$', value: '0', advanced: true },
  { key: 'comparison', label: 'Estimated state and local income tax elsewhere (optional)', prefix: '$', value: '', optional: true, advanced: true,
    help: 'Enter an annual estimate for the same wages to compare cash take-home. Federal tax, payroll tax and deductions are held constant.' },
];

function parse(values: ScenarioValues): TexasIncomeTaxInput {
  const employee = (prefix = '') => ({
    wages: Number(values[prefix + 'wages']), traditional: Number(values[prefix + 'traditional']) + Number(values[prefix + 'federal-only-retirement'] ?? 0),
    roth: Number(values[prefix + 'roth']), cafeteria: Number(values[prefix + 'cafeteria']),
  });
  const qualifyingSurvivingSpouse = values.status === 'surviving-spouse';
  return {
    year: Number(values.year), status: qualifyingSurvivingSpouse ? 'joint' : values.status as TexasIncomeTaxInput['status'],
    qualifyingSurvivingSpouse, periods: Number(values.periods),
    employee: employee(), spouse: joint(values) ? employee('spouse-') : undefined,
    deduction: values.deduction as TexasIncomeTaxInput['deduction'], itemized: values.deduction === 'itemized' ? Number(values.itemized) : 0,
    adjustments: Number(values.adjustments), credits: Number(values.credits),
    ageBlindnessConditions: values.deduction === 'standard'
      ? Number(values[joint(values) ? 'joint-age-blindness' : 'age-blindness'] ?? 0) : 0,
    enhancedSeniorDeduction: values.status === 'separate' ? 0 : Number(values['senior-deduction'] ?? 0),
    refundableCredits: Number(values['refundable-credits'] ?? 0),
    comparisonTax: values.comparison?.trim() ? Number(values.comparison) : undefined,
  };
}

export function TexasIncomeTaxCalculator() {
  return <NoStateIncomeTaxCalculator />;
}

const tennesseeWorkStates: [string, string][] = [
  ['tennessee', 'Tennessee only'], ['alabama', 'Alabama'], ['arkansas', 'Arkansas'],
  ['georgia', 'Georgia'], ['kentucky', 'Kentucky'], ['mississippi', 'Mississippi'],
  ['missouri', 'Missouri'], ['north-carolina', 'North Carolina'], ['virginia', 'Virginia'],
  ['other', 'Another state or multiple states'],
];
const workStateTaxGuidance: Record<string, string> = {
  'north-carolina': 'https://www.ncdor.gov/taxes-forms/individual-income-tax',
  virginia: 'https://www.tax.virginia.gov/nonresidents',
};
const tennesseeFields: ScenarioField[] = [
  ...fields.filter(field => field.key !== 'comparison').map(field => {
    if (field.key === 'year') return { ...field, options: [['2026', '2026'], ['2027', '2027']] as [string, string][] };
    if (field.key === 'status') return { ...field, options: [...field.options!, ['surviving-spouse', 'Qualifying surviving spouse'] as [string, string]] };
    if (field.key === 'deduction') return { ...field, options: [['standard', 'Standard deduction'], ['itemized', 'Entered itemized deduction']] as [string, string][] };
    return field;
  }),
  { key: 'tn-work-state', label: 'Where do you or your spouse work?', value: 'tennessee', options: tennesseeWorkStates },
  { key: 'refundable-credits', label: 'Eligible federal refundable credits', prefix: '$', value: '0', advanced: true,
    help: 'Enter the refundable amount you qualify to claim. Exclude paycheck withholding.' },
  ...[false, true].map((jointReturn): ScenarioField => ({
    key: jointReturn ? 'joint-age-blindness' : 'age-blindness', label: 'Eligible age 65 or blindness conditions',
    value: '0', options: Array.from({ length: jointReturn ? 5 : 3 }, (_, count) => [String(count), String(count)]),
    advanced: true, visibleWhen: values => values.deduction === 'standard' && joint(values) === jointReturn,
    help: 'Count one for each eligible age or blindness condition. A person who meets both conditions counts twice.',
  })),
  { key: 'senior-deduction', label: 'Eligible enhanced senior deduction', prefix: '$', value: '0', advanced: true, max: 12000,
    visibleWhen: ({ status }) => status !== 'separate',
    help: 'Enter the eligible amount from Schedule 1-A after any income phaseout. This deduction is available with either deduction choice.' },
];

export function TennesseeIncomeTaxCalculator() {
  return <NoStateIncomeTaxCalculator tennessee />;
}

function NoStateIncomeTaxCalculator({ tennessee = false }: { tennessee?: boolean }) {
  const name = tennessee ? 'Tennessee' : 'Texas';
  return <ScenarioCalculator id={tennessee ? 'tennessee-income-tax' : 'texas-income-tax'}
    title={`Your ${name} Income Tax Estimate`} action="Calculate Tax" fields={tennessee ? tennesseeFields : fields}
    copyResults shareInputs copySuccessMessage={`${name} income tax results copied.`}
    validate={values => validateTexasIncomeTax(parse(values), 0, tennessee)}
    compute={values => {
      const input = parse(values);
      const result = calculateTexasIncomeTax(input, 0, tennessee);
      const workState = values['tn-work-state'];
      const interstate = tennessee && workState !== 'tennessee';
      const workStateName = tennesseeWorkStates.find(([code]) => code === workState)?.[1];
      const interstateWarning = workState === 'other'
        ? 'You may owe nonresident income tax in the states where you work. The estimates below exclude those taxes.'
        : `You may owe ${workStateName} nonresident income tax. The estimates below exclude ${workStateName} income tax.`;
      const comparisonYear = input.year === 2026 ? 2027 : 2026;
      const otherYear = tennessee && !interstate ? calculateTexasIncomeTax({ ...input, year: comparisonYear }, 0, true) : undefined;
      const summary = { label: interstate ? 'Combined take-home unavailable' : 'Estimated annual cash take-home',
        amount: interstate ? 'Out-of-state tax excluded' : usd(result.cash), period: 'Per year' };
      const cashLabel = interstate ? 'Annual cash take-home before out-of-state tax' : 'Annual cash take-home after employee deductions';
      const periodLabel = interstate ? 'Average cash per pay period before out-of-state tax' : 'Average cash take-home per selected pay period';
      return {
        summary,
        secondarySummary: otherYear && { label: `${comparisonYear} cash take-home with the same inputs`, amount: usd(otherYear.cash), period: 'Per year' },
        summaryVisual: <>
          <div className="finance-income-tax-summary">
            <span>{summary.label}</span>
            <strong>{summary.amount}</strong>
            {interstate ? <>
              <span>{interstateWarning}</span>
              {workStateTaxGuidance[workState] ? <a className="finance-income-tax-link" href={workStateTaxGuidance[workState]}>{workStateName} individual income tax guidance</a>
                : workState !== 'other' && <Link className="finance-income-tax-link" href={`/calculators/${workState}-income-tax-calculator/`}>{workStateName} Income Tax Calculator</Link>}
            </> : <span>{usd(result.periodicCash)} average per pay period · {percent(result.effectiveRate)} effective combined tax rate</span>}
            {tennessee && <span>Tennessee does not impose personal state income tax.</span>}
          </div>
          {!interstate && result.gross > 0 && result.cash >= 0 && result.federalTax >= result.refundableCredits && <PaycheckDistribution period="Per year" gross={result.gross}
            net={result.cash} federal={result.federalTax - result.refundableCredits} stateAndLocal={result.stateTax + result.localTax}
            fica={result.socialSecurity + result.medicare + result.additionalMedicare} other={result.deductions} />}
        </>,
        metrics: [
          ['Gross annual W-2 income', usd(result.gross)],
          ['Federal income-taxable wages', money(result.federalWages)],
          ...(tennessee ? [['Federal adjusted gross income', money(result.federal.agi)] as [string, string]] : []),
          ['Federal taxable income', money(result.federal.taxableIncome)],
          [values.deduction === 'itemized' ? 'Federal itemized deduction used' : 'Federal standard deduction used', money(result.federal.deduction)],
          ['Federal income tax', usd(result.federalTax)],
          ...(tennessee ? [
            ['Federal nonrefundable credits applied', money(result.federal.nonrefundableApplied)] as [string, string],
            ['Federal refundable credits applied', usd(result.refundableCredits)] as [string, string],
            ['Enhanced senior deduction applied', money(input.enhancedSeniorDeduction ?? 0)] as [string, string],
          ] : []),
          ['Employee Social Security', usd(result.socialSecurity)],
          ['Regular Medicare', usd(result.medicare)],
          ['Additional Medicare tax', usd(result.additionalMedicare)],
          [tennessee ? 'Tennessee income tax' : 'Texas individual income tax', usd(result.stateTax)],
          ['Local personal income tax', usd(result.localTax)],
          ...(tennessee ? [['Tennessee employee unemployment insurance', usd(0)] as [string, string]] : []),
          [result.refundableCredits ? 'Total estimated taxes net of refundable credits'
            : interstate ? 'Total estimated federal taxes' : 'Total estimated annual taxes', usd(result.totalTax)],
          [interstate ? 'Annual income after federal taxes' : 'Annual income after taxes', usd(result.afterTax)],
          ...(tennessee ? [[interstate ? 'Average income after federal taxes per pay period' : 'Average income after taxes per pay period', usd(result.periodicAfterTax)] as [string, string]] : []),
          ['Employee retirement and benefit deductions', usd(result.deductions)],
          [cashLabel, usd(result.cash)],
          [periodLabel, usd(result.periodicCash)],
          ['Marginal federal income tax rate', percent(result.federal.marginalRate)],
          ['Effective federal income tax rate', percent(result.federalRate)],
          [interstate ? 'Effective federal income and payroll tax rate' : 'Effective combined tax rate', percent(result.effectiveRate)],
          [interstate ? 'Gross income retained after federal taxes' : 'Gross income retained after taxes', percent(result.percentRetained)],
          ...(result.otherStateCash === undefined ? [] : [
            ['Estimated annual cash take-home with the entered comparison tax', usd(result.otherStateCash)] as [string, string],
            ['Difference in annual cash take-home', usd(result.cash - result.otherStateCash)] as [string, string],
          ]),
        ],
        notes: [
          ...(interstate ? [interstateWarning] : []),
          'This bracket-based model estimates annual liability and average pay-period income for ordinary W-2 wages. Employer withholding and tax-return calculations can differ.',
          ...(tennessee ? ['Additional Medicare tax uses the filing-status threshold for annual liability. Employers begin withholding it when wages they pay an employee exceed $200,000.'] : []),
          'Enter only amounts you already qualify to deduct or claim. This estimate excludes self-employment tax, special federal deductions and credits unless entered, investment taxes, and sales and property taxes.',
        ],
        schedule: {
          caption: 'Federal marginal tax bracket breakdown', headers: ['Taxable income range', 'Rate', 'Income taxed', 'Tax'],
          rows: result.federal.rows.map(row => [
            Number.isFinite(row.upper) ? `${money(row.lower)} to ${money(row.upper)}` : `Above ${money(row.lower)}`,
            percent(row.rate * 100), money(row.taxable), money(row.tax),
          ]),
        },
      };
    }} />;
}

const optionalDollars = (key: string, label: string, help?: string): ScenarioField =>
  ({ key, label, prefix: '$', value: '', optional: true, advanced: true, help });
const optionalNumber = (values: ScenarioValues, key: string) =>
  values[key]?.trim() ? Number(values[key]) : undefined;

type StateSettings = { rates: number[]; notes?: string; manualLocal?: boolean; payroll?: { label: string; rate: number } };
const stateSettings: Record<StateIncomeTaxCode, StateSettings> = stateIncomeTaxRules;

function stateFields(code: StateIncomeTaxCode) {
  const settings = stateSettings[code];
  const hasIncomeTax = hasStateIncomeTax(code);
  const isSouthDakota = code === 'south-dakota';
  const isSouthCarolina = code === 'south-carolina';
  const isRhodeIsland = code === 'rhode-island';
  const nyFields: ScenarioField[] = code === 'new-york' ? [
    { key: 'ny-residence', label: 'Where do you live?', value: 'other', options: [
      ['other', 'New York outside NYC and Yonkers'], ['nyc', 'New York City'], ['yonkers', 'Yonkers'], ['nonresident', 'Outside New York or part-year resident'],
    ] },
    { key: 'ny-work', label: 'Where do you earn your wages?', value: 'other', options: [
      ['other', 'New York outside NYC and Yonkers'], ['nyc', 'New York City'], ['yonkers', 'Yonkers'], ['outside', 'Outside New York'],
    ] },
    { ...optionalDollars('ny-yonkers-earnings', 'Taxable Yonkers nonresident earnings', 'Enter the taxable amount after the exclusions and exemptions on your Yonkers return. Enter 0 if none are taxable.'),
      advanced: false, visibleWhen: values => values['ny-work'] === 'yonkers' && values['ny-residence'] !== 'yonkers' },
    { ...optionalDollars('ny-yonkers-state-tax', 'Adjusted New York State tax from the Yonkers worksheet'),
      visibleWhen: values => values['ny-residence'] === 'yonkers' },
    optionalDollars('ny-subtractions', 'Eligible New York subtractions from federal AGI'),
    optionalDollars('ny-local-credit', 'Eligible New York City or Yonkers nonrefundable credits'),
    optionalDollars('ny-pfl', 'Actual annual employee Paid Family Leave contributions', 'Enter the household total if it differs from the modeled amount. Enter 0 if your employer pays all of it.'),
    optionalDollars('ny-disability', 'Actual annual employee disability insurance contributions', 'Enter the household total, or enter 0 if your employer pays all of it.'),
    { key: 'ny-disability-weeks', label: 'Paid disability coverage weeks', value: '52', min: 0, max: 52, step: '1', advanced: true },
    { key: 'spouse-ny-disability-weeks', label: 'Spouse: Paid disability coverage weeks', value: '52', min: 0, max: 52, step: '1', advanced: true, visibleWhen: joint },
  ] : [];
  const ndFields: ScenarioField[] = code === 'north-dakota' ? [
    { key: 'nd-employment', label: 'Residency and employment', value: 'resident', options: [
      ['resident', 'North Dakota resident working in North Dakota'],
      ['resident-interstate', 'North Dakota resident with wages from another state'],
      ['reciprocal-wages', 'Minnesota or Montana resident with confirmed reciprocal wages'],
      ['other-nonresident', 'Other nonresident or part-year North Dakota resident'],
    ] },
    optionalDollars('state-addbacks', 'Required North Dakota additions'),
    optionalDollars('state-adjustments', 'Eligible North Dakota subtractions'),
    optionalDollars('state-credits', 'Eligible North Dakota nonrefundable credits'),
    optionalDollars('state-refundable', 'Eligible North Dakota refundable credits'),
  ] : [];
  return [
    ...fields.filter(field => field.key !== 'comparison').map(field => {
      if (isSouthDakota && field.key === 'year') {
        return { ...field, options: [['2026', '2026'], ['2027', '2027']] as [string, string][] };
      }
      if (isRhodeIsland && field.key === 'year') {
        return { ...field, options: [['2026', '2026'], ['2027', '2027 (state income tax only)']] as [string, string][] };
      }
      if (['north-dakota', 'oklahoma', 'oregon', 'pennsylvania', 'rhode-island', 'south-carolina', 'south-dakota'].includes(code) && field.key === 'status') {
        return { ...field, options: [...field.options!, ['surviving-spouse', 'Qualifying surviving spouse'] as [string, string]] };
      }
      if (isRhodeIsland && ['periods', 'deduction', 'itemized', 'credits'].includes(field.key)) {
        return { ...field, visibleWhen: (values: ScenarioValues) => values.year === '2026' && (field.visibleWhen?.(values) ?? true) };
      }
      return field;
    }),
    ...(isSouthDakota ? [{
      key: 'sd-work-state', label: 'Where do you or your spouse work?', value: 'south-dakota',
      options: [['south-dakota', 'South Dakota only'], ['minnesota', 'Minnesota'], ['iowa', 'Iowa'], ['nebraska', 'Nebraska'], ['other', 'Another state or multiple states']],
    } satisfies ScenarioField] : []),
    ...nyFields,
    ...ndFields,
    ...regionalStateFields(code),
    ...(hasIncomeTax && code !== 'north-dakota' ? [
      { key: 'dependents', label: 'Qualifying state dependents', value: '0', max: 100, step: '1', advanced: true },
      ...(isRhodeIsland || isSouthCarolina ? [] : [optionalDollars('state-deduction', 'Eligible state deduction override')]),
      optionalDollars('state-addbacks', 'Required state income additions', isSouthCarolina ? 'Include any South Carolina additions for federal provisions the state does not follow.' : undefined),
      optionalDollars('state-adjustments', isRhodeIsland ? 'Eligible Rhode Island income subtractions' : 'Other eligible state deductions or exemptions'),
      optionalDollars('state-taxable', 'State taxable income override', 'Enter the amount from your state worksheet to replace the modeled taxable income.'),
      optionalDollars('state-credits', 'Eligible state nonrefundable credits (total)', 'Replaces any automatic state credits.'),
      optionalDollars('state-refundable', isRhodeIsland ? 'Other eligible Rhode Island refundable credits' : 'Eligible state refundable credits'),
    ] : []),
    ...(settings.manualLocal ? [
      { key: 'local-rate', label: code === 'iowa' ? 'School district surtax rate' : 'Local income tax rate', unit: '%', value: '0', max: 100, advanced: true },
      optionalDollars('local-taxable', code === 'iowa' ? 'School district surtax base override' : 'Local taxable income override'),
      optionalDollars('local-tax', 'Annual local income tax override'),
    ] : []),
    ...(settings.payroll || code === 'maryland' || code === 'new-jersey' ? [{
      ...optionalDollars('state-payroll', isRhodeIsland ? 'Actual annual household TDI contributions' : 'Annual employee state payroll contribution override'),
      visibleWhen: isRhodeIsland ? (values: ScenarioValues) => values.year === '2026' : undefined,
    }] : []),
    ...(code === 'minnesota' ? [{ key: 'state-payroll-rate', label: 'Minnesota employee Paid Leave rate', unit: '%', value: '', optional: true, max: 0.44, advanced: true }] : []),
    ...(code === 'alaska' ? [optionalDollars('dividend', 'Taxable Alaska Permanent Fund Dividend')] : []),
    ...(code === 'idaho' ? [optionalDollars('threshold', 'Official Idaho zero-rate threshold for 2026')] : []),
    ...(code === 'alabama' || code === 'missouri' ? [optionalDollars('federal-state-deduction', 'Eligible federal income tax deduction for the state return')] : []),
    ...(code === 'alabama' || code === 'georgia' ? [optionalDollars('state-overtime', 'Eligible overtime for the state deduction')] : []),
    ...(code === 'alabama' ? [{ ...optionalDollars('spouse-state-overtime', 'Spouse eligible overtime for the state deduction'), visibleWhen: joint }] : []),
    ...(code === 'georgia' ? [optionalDollars('state-tips', 'Eligible tips for the state deduction')] : []),
    ...(code === 'connecticut' ? [optionalDollars('state-recapture', 'Connecticut tax recapture from state worksheet')] : []),
    ...(['new-mexico', 'new-york', 'ohio', 'oklahoma', 'oregon', 'rhode-island'].includes(code) ? [
      { key: 'claimed-as-dependent', label: 'Can someone else claim you as a dependent?', value: 'no', options: [['no', 'No'], ['yes', 'Yes']], advanced: true } satisfies ScenarioField,
    ] : []),
    ...(code === 'new-hampshire' || code === 'new-jersey' ? [
      { key: 'work-state', label: 'Do you earn wages in another state?', value: 'no', options: [['no', 'No'], ['yes', 'Yes']], advanced: true } satisfies ScenarioField,
    ] : []),
    ...(code === 'new-hampshire' ? [
      optionalDollars('voluntary-premiums', 'Annual after-tax voluntary insurance premiums', 'Include only amounts you pay from your take-home pay.'),
    ] : []),
    ...(code === 'new-jersey' ? [
      optionalDollars('nj-gross', 'Combined New Jersey taxable wages from W-2 Box 16', 'Use the total across qualifying jobs and both spouses on a joint return before state exemptions and deductions.'),
      optionalDollars('federal-only-retirement', 'Federally deferred retirement contributions taxable in New Jersey', 'Include applicable 403(b) or 457 contributions. Keep these out of the traditional 401(k) field.'),
      { ...optionalDollars('spouse-federal-only-retirement', 'Spouse: Federally deferred retirement contributions taxable in New Jersey'), visibleWhen: joint },
      optionalDollars('nj-extra-exemptions', 'Total eligible New Jersey age, disability, veteran or college exemptions'),
      { key: 'nj-property', label: 'Eligible New Jersey property tax benefit', value: 'none', options: [['none', 'None'], ['deduction', 'Deduction'], ['credit', '$50 refundable credit']], advanced: true } satisfies ScenarioField,
      { ...optionalDollars('nj-property-deduction', 'Eligible property tax deduction', 'Enter the amount allowed under your filing status. For eligible renters, qualifying rent may count at 18%.'), max: 15000,
        visibleWhen: (values: ScenarioValues) => values['nj-property'] === 'deduction' },
      optionalDollars('nj-covered', 'Covered wages for New Jersey employee insurance'),
      { ...optionalDollars('spouse-nj-covered', 'Spouse: Covered wages for New Jersey employee insurance'), visibleWhen: joint },
      { key: 'nj-coverage', label: 'Employee unemployment insurance arrangement', value: 'ordinary',
        options: [['ordinary', 'Ordinary private-sector coverage'], ['government', 'Qualifying government reimbursable employer']], advanced: true } satisfies ScenarioField,
      { key: 'spouse-nj-coverage', label: 'Spouse: Employee unemployment insurance arrangement', value: 'ordinary',
        options: [['ordinary', 'Ordinary private-sector coverage'], ['government', 'Qualifying government reimbursable employer']], advanced: true, visibleWhen: joint } satisfies ScenarioField,
    ] : []),
  ];
}

export function StateIncomeTaxCalculator({ code }: { code: StateIncomeTaxCode }) {
  const name = incomeTaxStateName(code);
  const isSouthDakota = code === 'south-dakota';
  const settings = stateSettings[code];
  const showAdditionalBreakdown = ['nevada', 'new-hampshire', 'new-jersey', 'new-mexico', 'new-york', 'north-dakota', 'ohio', 'oklahoma', 'oregon', 'pennsylvania', 'rhode-island', 'south-carolina', 'south-dakota'].includes(code);
  const display = (cents: number | null) => cents === null
    ? (code === 'idaho' ? 'Requires 2026 threshold' : 'Estimate incomplete') : usd(cents);
  return <ScenarioCalculator id={`${code}-income-tax`} title={`Your ${name} Income Tax Estimate`}
    action="Calculate Tax" fields={stateFields(code)} copyResults shareInputs copySuccessMessage={`${name} income tax results copied.`}
    validate={values => {
      const input = parse(values);
      const validationInput = code === 'rhode-island' && input.year === 2027 ? { ...input, year: 2026 } : input;
      const errors = validateTexasIncomeTax(validationInput, Number(values.dividend ?? 0), isSouthDakota);
      const wagesAfterBenefits = [input.employee, ...(input.spouse ? [input.spouse] : [])]
        .reduce((total, worker) => total + worker.wages - worker.traditional - worker.roth - worker.cafeteria, 0);
      if (Number(values['voluntary-premiums'] ?? 0) > wagesAfterBenefits) {
        errors.push('Annual voluntary premiums cannot exceed wages after other employee deductions.');
      }
      return errors;
    }}
    compute={values => {
      const input = parse(values);
      const sdWorkState = values['sd-work-state'] ?? 'south-dakota';
      const sdCrossBorder = isSouthDakota && sdWorkState !== 'south-dakota';
      const stateAdjustments: StateAdjustments = {
        ...regionalStateInputs(code, values),
        dependents: Number(values.dependents ?? 0), deduction: optionalNumber(values, 'state-deduction'),
        adjustments: Number(values['state-adjustments'] ?? 0), addbacks: Number(values['state-addbacks'] ?? 0),
        credits: optionalNumber(values, 'state-credits'), refundable: Number(values['state-refundable'] ?? 0),
        localRate: Number(values['local-rate'] ?? 0), localTaxable: optionalNumber(values, 'local-taxable'),
        localTax: optionalNumber(values, 'local-tax'), payroll: optionalNumber(values, 'state-payroll'),
        payrollRate: optionalNumber(values, 'state-payroll-rate'), taxableOverride: optionalNumber(values, 'state-taxable'),
        threshold: optionalNumber(values, 'threshold'), federalDeduction: optionalNumber(values, 'federal-state-deduction'),
        employeeOvertime: Number(values['state-overtime'] ?? 0), spouseOvertime: Number(values['spouse-state-overtime'] ?? 0),
        tips: Number(values['state-tips'] ?? 0), recapture: Number(values['state-recapture'] ?? 0),
        dividend: Number(values.dividend ?? 0),
        claimedAsDependent: values['claimed-as-dependent'] === 'yes',
        voluntaryPremiums: Number(values['voluntary-premiums'] ?? 0),
        southDakotaWorksOutOfState: sdCrossBorder,
        northDakotaEmployment: values['nd-employment'] as StateAdjustments['northDakotaEmployment'],
        newYork: code === 'new-york' ? {
          residence: values['ny-residence'] as NonNullable<StateAdjustments['newYork']>['residence'],
          work: values['ny-work'] as NonNullable<StateAdjustments['newYork']>['work'],
          subtractions: optionalNumber(values, 'ny-subtractions'),
          yonkersEarnings: optionalNumber(values, 'ny-yonkers-earnings'),
          yonkersStateTaxBase: optionalNumber(values, 'ny-yonkers-state-tax'),
          localCredit: optionalNumber(values, 'ny-local-credit'),
          paidFamilyLeave: optionalNumber(values, 'ny-pfl'),
          disability: optionalNumber(values, 'ny-disability'),
          disabilityWeeks: Number(values['ny-disability-weeks']),
          spouseDisabilityWeeks: Number(values['spouse-ny-disability-weeks']),
        } : undefined,
        newJersey: code === 'new-jersey' ? {
          grossIncome: optionalNumber(values, 'nj-gross'),
          federalOnlyRetirement: Number(values['federal-only-retirement'] ?? 0)
            + (joint(values) ? Number(values['spouse-federal-only-retirement'] ?? 0) : 0),
          extraExemptions: Number(values['nj-extra-exemptions'] ?? 0),
          propertyDeduction: values['nj-property'] === 'deduction' ? Number(values['nj-property-deduction'] ?? 0) : 0,
          claimPropertyCredit: values['nj-property'] === 'credit',
          coveredWages: optionalNumber(values, 'nj-covered'),
          spouseCoveredWages: optionalNumber(values, 'spouse-nj-covered'),
          governmentCoverage: values['nj-coverage'] === 'government',
          spouseGovernmentCoverage: values['spouse-nj-coverage'] === 'government',
        } : undefined,
      };
      const result = estimateStateIncomeTax(code, input, stateAdjustments);
      const comparisonYear = input.year === 2027 ? 2026 : 2027;
      const otherYear = isSouthDakota && !sdCrossBorder
        ? estimateStateIncomeTax(code, { ...input, year: comparisonYear }, stateAdjustments)
        : undefined;
      const rhodeIslandMetrics: [string, string][] = code === 'rhode-island' ? [
        ['Rhode Island adjusted gross income', money(result.stateAgi)],
        ['Rhode Island deduction and exemptions retained', `${result.riAllowancePercent}%`],
        ['Ordinary Rhode Island tax using return schedule', money(result.riReturnTax)],
      ] : [];
      if (code === 'rhode-island' && values.year === '2027') {
        return {
          summary: { label: 'Estimated Rhode Island income tax', amount: display(result.stateTax), period: '2027' },
          metrics: [
            ...rhodeIslandMetrics,
            ['Standard deduction', money(result.deduction)],
            ['Personal and dependent exemptions', money(result.exemptions)],
            ['Rhode Island taxable income', money(result.stateTaxable)],
            ['Ordinary Rhode Island income tax before credits', money(result.grossStateTax)],
            ['High-income surtax', money(result.surtax)],
            ['Eligible nonrefundable credits applied', money(result.appliedNonrefundable)],
            ['Eligible refundable credits applied', money(result.refundable)],
          ],
          notes: [settings.notes!, result.takeHomeUnavailable!],
        };
      }
      const summary = { label: 'Estimated annual cash take-home', amount: display(result.cash), period: 'Per year' };
      const effective = result.totalTax === null ? 'Unavailable' : percent(result.gross ? result.totalTax / result.gross * 100 : 0);
      return {
        summary,
        secondarySummary: otherYear && otherYear.cash !== null
          ? { label: `${comparisonYear} cash take-home with the same inputs`, amount: usd(otherYear.cash), period: 'Per year' }
          : undefined,
        summaryVisual: sdCrossBorder ? <div className="finance-income-tax-summary">
          <span>Combined take-home unavailable</span>
          <p>{result.takeHomeUnavailable}</p>
          {(sdWorkState === 'minnesota' || sdWorkState === 'iowa') && <p>
            See the <Link href={`/calculators/${sdWorkState}-income-tax-calculator/`}>{sdWorkState === 'minnesota' ? 'Minnesota' : 'Iowa'} Income Tax Calculator</Link> for state tax information. Use the work state’s nonresident instructions to determine what you owe.
          </p>}
          {sdWorkState === 'nebraska' && <p>See the <a href="https://revenue.nebraska.gov/individuals">Nebraska Department of Revenue’s individual tax guidance</a> for nonresident rules.</p>}
        </div> : result.cash === null ? undefined : <>
          <div className="finance-income-tax-summary">
            <span>{summary.label}</span><strong>{summary.amount}</strong>
            <span>{display(result.periodicCash)} average per pay period · {effective} effective combined rate</span>
            {isSouthDakota && <span>South Dakota does not impose personal state income tax.</span>}
            {result.zeroRateLimit !== undefined && <span>0% North Dakota tax on the first {money(result.zeroRateLimit)} of taxable income</span>}
          </div>
          {result.sciad && <div className="finance-sciad-indicator">
            <span>South Carolina Income Adjusted Deduction</span>
            <strong>{money(result.sciad.deduction)} of {money(result.sciad.maximum)}</strong>
            <div className="finance-progress" role="progressbar" aria-label="South Carolina Income Adjusted Deduction available"
              aria-valuemin={0} aria-valuemax={result.sciad.maximum} aria-valuenow={result.sciad.deduction}>
              <span style={{ width: `${result.sciad.deduction / result.sciad.maximum * 100}%` }} />
            </div>
          </div>}
          {result.gross > 0 && result.cash >= 0 && result.stateTax !== null && result.localTax !== null && result.stateTax + result.localTax >= 0 &&
            <PaycheckDistribution period="Per year" gross={result.gross} net={result.cash} federal={result.federalTax}
              stateAndLocal={result.stateTax + result.localTax}
              fica={result.socialSecurity + result.medicare + result.additionalMedicare}
              other={result.statePayroll + result.deductions} />}
        </>,
        metrics: [
          ['Gross annual income included', usd(result.gross)],
          ...(showAdditionalBreakdown ? [
            ['Federal adjusted gross income', money(result.federal.agi)] as [string, string],
            [values.deduction === 'itemized' ? 'Federal itemized deduction used' : 'Federal standard deduction used', money(result.federal.deduction)] as [string, string],
            ['Federal nonrefundable credits applied', money(result.federal.nonrefundableApplied)] as [string, string],
          ] : []),
          ['Federal taxable income', money(result.federal.taxableIncome)],
          ['Federal income tax', usd(result.federalTax)],
          ['Employee Social Security', usd(result.socialSecurity)],
          ['Regular Medicare', usd(result.medicare)],
          ['Additional Medicare tax', usd(result.additionalMedicare)],
          ...(!hasStateIncomeTax(code) || code === 'north-dakota' ? [] : [
            ['State deduction used', money(result.deduction)] as [string, string],
            ['State exemptions', money(result.exemptions)] as [string, string],
            ['State taxable income before bracket-specific adjustments', money(result.stateTaxable)] as [string, string],
          ]),
          ...(code === 'north-dakota' ? [
            ['North Dakota net income adjustments', money(Number(values['state-addbacks'] ?? 0) - Number(values['state-adjustments'] ?? 0))] as [string, string],
            ['North Dakota taxable income', result.stateTaxUnavailable ? display(null) : money(result.stateTaxable)] as [string, string],
            ['North Dakota 0% bracket limit', money(result.zeroRateLimit ?? 0)] as [string, string],
            ['Effective North Dakota income tax rate', result.stateTax === null ? display(null) : percent(result.gross ? result.stateTax / result.gross * 100 : 0)] as [string, string],
          ] : []),
          ...(code === 'new-york' ? [
            ['New York adjusted gross income', result.stateTaxUnavailable?.includes('nonresident') ? display(null) : money(result.stateAgi)] as [string, string],
            ['NYC resident income tax before local credits', usd(result.newYorkCityTax)] as [string, string],
            ['Yonkers income tax before local credits', display(result.yonkersTax)] as [string, string],
          ] : []),
          ...(code === 'new-mexico' ? [['New Mexico special dependent deduction', money(result.dependentDeduction)] as [string, string]] : []),
          ...(code === 'ohio' ? [['Ohio joint filing credit', money(result.ohioJointCredit)] as [string, string]] : []),
          ...rhodeIslandMetrics,
          ...(result.sciad ? [
            ['Maximum South Carolina Income Adjusted Deduction', money(result.sciad.maximum)],
            ['Income Adjusted Deduction phaseout reduction', money(result.sciad.reduction)],
          ] as [string, string][] : []),
          ...(result.scMarginalRate === undefined ? [] : [
            ['South Carolina tax rate on the next $1,000 of adjusted gross income before credits', percent(result.scMarginalRate)] as [string, string],
          ]),
          ...(code === 'rhode-island' ? [['Rhode Island Earned Income Tax Credit', money(result.riEitc)] as [string, string]] : []),
          ...(code === 'oregon' ? [['Oregon federal income tax subtraction', result.stateTaxUnavailable ? display(null) : money(result.federalSubtraction)] as [string, string]] : []),
          ...(showAdditionalBreakdown && hasStateIncomeTax(code) ? [
            [`${name} nonrefundable credits applied`, result.stateTax === null ? display(null) : money(result.appliedNonrefundable)] as [string, string],
            [`${name} refundable credits applied`, money(result.refundable)] as [string, string],
            [`${name} marginal income tax bracket`, result.stateTax === null ? display(null) : percent(result.marginalRate)] as [string, string],
          ] : []),
          [`${name} individual income tax`, display(result.stateTax)],
          ...result.localTaxDetails.map(({ label, cents }): [string, string] => [label, result.localTax === null ? display(null) : usd(cents)]),
          ['Local personal income tax', display(result.localTax)],
          ...(code === 'rhode-island' ? [] : result.statePayrollDetails).map(({ label, cents }): [string, string] => [label, usd(cents)]),
          [settings.payroll?.label ?? 'Employee state payroll contributions', usd(result.statePayroll)],
          ['Total taxes and mandatory contributions', display(result.totalTax)],
          ['Annual income after taxes and mandatory contributions', display(result.afterTax)],
          ['Employee retirement and benefit deductions', usd(result.deductions)],
          ['Annual cash take-home after employee deductions', display(result.cash)],
          ['Average cash take-home per selected pay period', display(result.periodicCash)],
          ...(showAdditionalBreakdown ? [
            ['Marginal federal income tax rate', percent(result.federal.marginalRate)] as [string, string],
            ['Effective federal income tax rate', percent(result.federalRate)] as [string, string],
          ] : []),
          ['Effective combined rate', effective],
        ],
        notes: [
          `This ${input.year} planning estimate uses ordinary W-2 income and shows average pay-period take-home when available. Employer withholding and tax returns can differ.`,
          ...(settings.notes ? [settings.notes] : []),
          ...(code !== 'idaho' && result.stateTaxUnavailable ? [result.stateTaxUnavailable] : []),
          ...(result.takeHomeUnavailable && !sdCrossBorder ? [result.takeHomeUnavailable] : []),
          ...(result.localTaxUnavailable ? [result.localTaxUnavailable] : []),
          ...(values['work-state'] === 'yes' ? [code === 'new-hampshire'
            ? 'Massachusetts and other states can tax wages earned there. This estimate does not calculate their nonresident taxes.'
            : 'Interstate income sourcing, reciprocity and resident credits depend on where you earn the wages. Enter an eligible New Jersey credit separately.'] : []),
        ],
      };
    }} />;
}
