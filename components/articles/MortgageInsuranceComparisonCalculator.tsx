'use client';

import { ScenarioCalculator, scenarioMoney as dollars, type ScenarioField } from '@/components/calculators/ScenarioCalculator';
import { calculateMortgage } from '@/lib/mortgage-calculations';

const fields: ScenarioField[] = [
  { key: 'price', label: 'Home purchase price', prefix: '$', value: '350000', min: 1 },
  { key: 'down', label: 'Down payment', prefix: '$', value: '35000' },
  { key: 'rate', label: 'Interest rate', unit: '%', value: '6', max: 100 },
  { key: 'years', label: 'Loan term', unit: 'years', value: '30', min: 1, max: 50, step: '1' },
  { key: 'insurance', label: 'Annual homeowners insurance', prefix: '$', value: '1800' },
  { key: 'tax', label: 'Annual property taxes', prefix: '$', value: '4200' },
  { key: 'method', label: 'Mortgage insurance method', value: 'annual', options: [['annual', 'Annual conventional PMI rate'], ['manual', 'Enter a monthly premium']] },
  { key: 'premium', label: 'Annual mortgage insurance rate', unit: '%', value: '0.6', max: 100, visibleWhen: values => values.method === 'annual' },
  { key: 'monthly', label: 'Monthly mortgage insurance', prefix: '$', value: '0', visibleWhen: values => values.method === 'manual' },
  { key: 'hoa', label: 'Monthly HOA dues', prefix: '$', value: '0', advanced: true },
  { key: 'other', label: 'Annual additional property insurance', prefix: '$', value: '0', advanced: true },
];

export function MortgageInsuranceComparisonCalculator() {
  return <ScenarioCalculator id="mortgage-insurance-calculator" title="Mortgage and home insurance estimate" fields={fields}
    validate={values => Number(values.down) >= Number(values.price) ? ['The down payment must be below the home purchase price.'] : []}
    compute={values => {
      const n = (key: string) => Number(values[key]);
      const result = calculateMortgage({
        homePrice: n('price'), downPayment: n('down'), annualRate: n('rate'), years: n('years'),
        annualInsurance: n('insurance'), annualFloodInsurance: n('other'), annualTax: n('tax'), monthlyHoa: n('hoa'),
        annualPmiRate: values.method === 'annual' ? n('premium') : undefined,
        monthlyPmi: values.method === 'manual' ? n('monthly') : 0,
      });
      return {
        summary: { label: 'Estimated monthly housing payment', amount: dollars(result.monthlyTotal), period: 'Per month' },
        metrics: [
          ['Principal and interest', dollars(result.monthlyPrincipalInterest)],
          ['Mortgage insurance', dollars(result.monthlyPmi)],
          ['Homeowners insurance', dollars(result.monthlyInsurance)],
          ['Additional property insurance', dollars(result.monthlyFloodInsurance)],
          ['Property taxes', dollars(result.monthlyTax)],
          ['HOA dues', dollars(result.monthlyHoa)],
          ['Payment without mortgage insurance', dollars(result.monthlyTotal - result.monthlyPmi)],
        ],
        notes: ['Use premiums from your own quotes. The estimated payment without mortgage insurance assumes all other costs stay the same. Ask your servicer when cancellation is available.'],
      };
    }} />;
}
