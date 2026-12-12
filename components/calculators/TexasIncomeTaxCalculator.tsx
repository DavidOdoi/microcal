'use client';

import { calculateTexasIncomeTax, texasIncomeTaxYear, validateTexasIncomeTax, type TexasIncomeTaxInput } from '@/lib/texas-income-tax-calculations';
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
    wages: Number(values[prefix + 'wages']), traditional: Number(values[prefix + 'traditional']),
    roth: Number(values[prefix + 'roth']), cafeteria: Number(values[prefix + 'cafeteria']),
  });
  return {
    year: Number(values.year), status: values.status as TexasIncomeTaxInput['status'], periods: Number(values.periods),
    employee: employee(), spouse: joint(values) ? employee('spouse-') : undefined,
    deduction: values.deduction as TexasIncomeTaxInput['deduction'], itemized: values.deduction === 'itemized' ? Number(values.itemized) : 0,
    adjustments: Number(values.adjustments), credits: Number(values.credits),
    comparisonTax: values.comparison.trim() ? Number(values.comparison) : undefined,
  };
}

export function TexasIncomeTaxCalculator() {
  return <ScenarioCalculator id="texas-income-tax" title="Your Texas Income Tax Estimate" action="Calculate Tax" fields={fields} copyResults shareInputs
    copySuccessMessage="Texas income tax results copied."
    validate={values => validateTexasIncomeTax(parse(values))}
    compute={values => {
      const result = calculateTexasIncomeTax(parse(values));
      const summary = { label: 'Estimated annual cash take-home', amount: usd(result.cash), period: 'Per year' };
      return {
        summary,
        summaryVisual: <>
          <div className="finance-income-tax-summary">
            <span>{summary.label}</span>
            <strong>{summary.amount}</strong>
            <span>{usd(result.periodicCash)} average per pay period · {percent(result.effectiveRate)} effective combined tax rate</span>
          </div>
          {result.gross > 0 && result.cash >= 0 && <PaycheckDistribution period="Per year" gross={result.gross}
            net={result.cash} federal={result.federalTax} stateAndLocal={result.stateTax + result.localTax}
            fica={result.socialSecurity + result.medicare + result.additionalMedicare} other={result.deductions} />}
        </>,
        metrics: [
          ['Gross annual W-2 income', usd(result.gross)],
          ['Federal income-taxable wages', money(result.federalWages)],
          ['Federal taxable income', money(result.federal.taxableIncome)],
          [values.deduction === 'itemized' ? 'Federal itemized deduction used' : 'Federal standard deduction used', money(result.federal.deduction)],
          ['Federal income tax', usd(result.federalTax)],
          ['Employee Social Security', usd(result.socialSecurity)],
          ['Regular Medicare', usd(result.medicare)],
          ['Additional Medicare tax', usd(result.additionalMedicare)],
          ['Texas individual income tax', usd(result.stateTax)],
          ['Local personal income tax', usd(result.localTax)],
          ['Total estimated annual taxes', usd(result.totalTax)],
          ['Annual income after taxes', usd(result.afterTax)],
          ['Employee retirement and benefit deductions', usd(result.deductions)],
          ['Annual cash take-home after employee deductions', usd(result.cash)],
          ['Average cash take-home per selected pay period', usd(result.periodicCash)],
          ['Marginal federal income tax rate', percent(result.federal.marginalRate)],
          ['Effective federal income tax rate', percent(result.federalRate)],
          ['Effective combined tax rate', percent(result.effectiveRate)],
          ['Gross income retained after taxes', percent(result.percentRetained)],
          ...(result.otherStateCash === undefined ? [] : [
            ['Estimated annual cash take-home with the entered comparison tax', usd(result.otherStateCash)] as [string, string],
            ['Difference in annual cash take-home', usd(result.cash - result.otherStateCash)] as [string, string],
          ]),
        ],
        notes: [
          'This bracket-based model estimates annual liability and average pay-period income for ordinary W-2 wages. Employer withholding and tax-return calculations can differ.',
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
