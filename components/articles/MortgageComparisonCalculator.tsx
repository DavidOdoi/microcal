'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { annualizeMortgageSchedule, type amortizeMortgage } from '@/lib/mortgage-calculations';
import { brokerMortgageOffer, compareMortgageInvestment, compareMortgagePaymentFrequency, compareMortgageRecast, compareMortgageTerms, mortgageOffer, mortgagePaymentStrategies, type MortgageInvestmentInput } from '@/lib/mortgage-comparison-calculations';
import { comparisonDollars } from '@/lib/financial-comparison';
import { ComparisonCostBars } from './ComparisonCostBars';
import styles from './CommercialComparison.module.css';

export type MortgageTool = 'apr' | 'term' | 'recast' | 'biweekly' | 'invest' | 'broker' | 'credit-union';
type Field = { key: string; label: string; initial: string; unit?: 'dollars' | 'percent' | 'months' | 'years'; optional?: boolean; advanced?: boolean };
const dollars = (value: number) => comparisonDollars.format(value);
const field = (key: string, label: string, initial: number | '', unit: Field['unit'] = 'dollars'): Field => ({
  key, label, initial: String(initial), unit, optional: initial === '',
});

const advanced = (item: Field): Field => ({ ...item, advanced: true });

const fields: Record<MortgageTool, Field[]> = {
  apr: [
    field('principal', 'Original loan amount', 300000),
    field('rateA', 'Offer A interest rate', 6, 'percent'), field('termA', 'Offer A term', 30, 'years'),
    field('pointsA', 'Offer A discount points', 0, 'percent'), field('chargesA', 'Offer A other qualifying prepaid finance charges', 9000),
    field('rateB', 'Offer B interest rate', 6.25, 'percent'), field('termB', 'Offer B term', 30, 'years'),
    field('pointsB', 'Offer B discount points', 0, 'percent'), field('chargesB', 'Offer B other qualifying prepaid finance charges', 2000),
    field('hold', 'Expected holding period', 60, 'months'),
  ],
  term: [
    field('price', 'Home price', 375000), field('down', 'Down payment', 75000),
    field('rate20', '20-year interest rate', 6, 'percent'), field('rate30', '30-year interest rate', 6, 'percent'),
    field('tax', 'Annual property taxes', 0), field('insurance', 'Annual homeowners insurance', 0),
    field('pmi', 'Monthly mortgage insurance', 0), field('hoa', 'Monthly HOA fees', 0),
    field('extra', 'Voluntary extra principal per month on the 30-year mortgage', 0),
  ],
  recast: [
    field('balance', 'Existing outstanding principal', 300000), field('rate', 'Current interest rate', 6.5, 'percent'),
    field('term', 'Remaining term', 300, 'months'), field('manual', 'Existing principal and interest payment (optional)', ''),
    field('contribution', 'Principal contribution', 50000), field('recastFee', 'Recast fee', 250),
    field('newRate', 'Refinance interest rate', 5.5, 'percent'), field('newTerm', 'Refinance term', 300, 'months'),
    field('closing', 'Refinance closing costs', 5000), field('extra', 'Extra monthly principal without recasting', 0),
    field('hold', 'Expected holding period', 60, 'months'),
  ],
  biweekly: [
    field('balance', 'Outstanding mortgage principal', 300000), field('rate', 'Contractual interest rate', 6, 'percent'),
    field('term', 'Remaining term', 360, 'months'), field('manual', 'Existing principal and interest payment (optional)', ''),
    field('extra', 'Additional recurring monthly principal', 0),
    advanced(field('enrollment', 'Program enrollment fee', 0)), advanced(field('recurring', 'Recurring monthly program fee', 0)),
  ],
  invest: [
    field('balance', 'Outstanding mortgage balance', 300000), field('rate', 'Contractual mortgage interest rate', 6, 'percent'),
    field('term', 'Remaining mortgage term', 360, 'months'), field('extra', 'Additional cash available per month', 500),
    field('lump', 'Initial lump sum', 0), field('return', 'Expected effective annual investment return', 6, 'percent'),
    field('hold', 'Comparison period', 360, 'months'),
    advanced(field('annualFee', 'Annual investment fee', 0, 'percent')),
    advanced(field('taxDrag', 'Annual investment tax drag', 0, 'percent')),
    advanced(field('taxBenefit', 'Effective mortgage-interest tax benefit', 0, 'percent')),
    advanced(field('prepayFee', 'Prepayment fee paid from the initial lump sum', 0)),
    advanced(field('split', 'Additional cash toward principal in optional split strategy', '', 'percent')),
  ],
  broker: [
    ...['A', 'B'].flatMap(letter => {
      const label = letter === 'A' ? 'Broker-arranged offer' : 'Direct-lender offer';
      return [
        field('principal' + letter, label + ' loan amount', 300000),
        field('rate' + letter, label + ' interest rate', letter === 'A' ? 6 : 6.25, 'percent'),
        field('term' + letter, label + ' term', 30, 'years'),
        field('points' + letter, label + ' discount points', 0, 'percent'),
        field('charges' + letter, label + ' other APR-eligible prepaid charges', letter === 'A' ? 9000 : 2000),
        advanced(field('other' + letter, label + ' other upfront closing costs', 0)),
        advanced(field('credits' + letter, label + ' lender credits', 0)),
        advanced(field('financed' + letter, label + ' financed costs', 0)),
      ];
    }),
    field('hold', 'Expected holding period', 60, 'months'),
  ],
  'credit-union': [
    ...['A', 'B'].flatMap(letter => {
      const label = letter === 'A' ? 'Credit union offer' : 'Bank offer';
      return [
        field('principal' + letter, label + ' loan amount', 300000),
        field('rate' + letter, label + ' interest rate', letter === 'A' ? 6 : 6.25, 'percent'),
        field('term' + letter, label + ' term', 30, 'years'),
        field('points' + letter, label + ' discount points', 0, 'percent'),
        field('charges' + letter, label + ' other APR-eligible prepaid charges', 4000),
        advanced(field('other' + letter, label + ' other upfront closing costs', 0)),
        advanced(field('credits' + letter, label + ' lender credits', 0)),
        advanced(field('financed' + letter, label + ' financed costs', 0)),
        advanced(field('pmi' + letter, label + ' monthly mortgage insurance', 0)),
        advanced(field('pmiMonths' + letter, label + ' mortgage insurance duration', 0, 'months')),
      ];
    }),
    field('hold', 'Expected holding period', 60, 'months'),
  ],
};

const assumptions: Record<MortgageTool, string> = {
  apr: 'Enter discount points as a percentage of principal. Exclude points from other charges. The educational APR estimate assumes regular monthly payments and eligible fees paid upfront. Irregular periods, mortgage insurance and additional applicable charges may require a different calculation for an official Regulation Z disclosure.',
  term: 'All rates are illustrative. Required housing costs include entered taxes, insurance and HOA fees. Voluntary principal payments are separate. Future mortgage insurance cancellation is not modeled.',
  recast: 'Enter an optional current payment to model its effect on payoff. Recasting assumes the existing rate and remaining term. Extra monthly principal applies only to the payment-without-recasting scenario. Financed closing costs accrue interest and are included once in borrowing cost. A simple cash break-even can be inadequate when costs are financed or repayment terms differ.',
  biweekly: 'The accelerated biweekly estimate adds one-twelfth of the required payment to monthly principal. It does not simulate exact dates of half-payments. Twice-monthly installments do not add an extra yearly payment. Ask your servicer how it credits partial payments and whether fees or prepayment restrictions apply.',
  invest: 'Investment returns are hypothetical and can be negative. Shared housing expenses and the home’s value are excluded. Returns are effective annual rates with end-of-month contributions. Separately entered annual fees and ongoing tax drag multiply the annual growth factor by one minus each rate. Any entered mortgage-interest tax benefit is invested each month; liquidation taxes are excluded. A split strategy uses the same percentage for the initial lump sum and additional monthly cash. An entered prepayment fee comes from the initial prepayment allocation.',
  broker: 'The example offers are illustrative. Enter discount points separately. APR uses only entered eligible cash-paid charges, with lender credits applied to eligible charges first. Financed charges increase the loan balance and are counted once in economic cost; enter those charges only in the financed field. Actual Loan Estimates may treat fees and credits differently.',
  'credit-union': 'Use comparable loan amounts and quotes. If mortgage insurance applies, enter the monthly amount and the number of months you expect to pay it. The APR estimate uses the eligible upfront charges you enter. Use your lender’s disclosed APR for offers with mortgage insurance.',
};

type Schedule = ReturnType<typeof amortizeMortgage>['schedule'];
type Series = { name: string; schedule: Schedule; principal: number };
type Row = [string, ...(string | number)[]];
type Result = { names: string[]; rows: Row[]; figures: { title: string; amounts: number[] }[]; note: string; series?: Series[]; history?: { title: string; values: number[][] }[]; detailTables?: { caption: string; rows: Row[] }[] };

function resultsFor(tool: MortgageTool, values: Record<string, string>): Result | null {
  const n = (key: string) => Number(values[key]);
  if (tool === 'apr' || tool === 'broker' || tool === 'credit-union') {
    const hold = n('hold');
    const offer = (letter: 'A' | 'B') => tool === 'apr'
      ? mortgageOffer(n('principal'), n('rate' + letter), n('term' + letter) * 12, n('points' + letter), n('charges' + letter), hold)
      : brokerMortgageOffer(n('principal' + letter), n('rate' + letter), n('term' + letter) * 12, n('points' + letter), n('charges' + letter),
        n('other' + letter), n('credits' + letter), n('financed' + letter), hold);
    const a = offer('A');
    const b = offer('B');
    if (!a || !b) return null;
    const names = tool === 'apr' ? ['Offer A', 'Offer B']
      : tool === 'credit-union' ? ['Credit union offer', 'Bank offer'] : ['Broker-arranged offer', 'Direct-lender offer'];
    const premiums = (letter: 'A' | 'B', months: number) => tool === 'credit-union'
      ? n('pmi' + letter) * Math.min(months, n('term' + letter) * 12, n('pmiMonths' + letter)) : 0;
    const holdingA = a.holdingCost + premiums('A', hold);
    const holdingB = b.holdingCost + premiums('B', hold);
    const fullA = a.fullCost + premiums('A', Infinity);
    const fullB = b.fullCost + premiums('B', Infinity);
    const lower = (left: number, right: number, label: string, equalWithin: number) => Math.abs(left - right) < equalWithin
      ? `The offers have the same modeled ${label} to the displayed precision.`
      : `${left < right ? names[0] : names[1]} has the lower modeled ${label}.`;
    return { names, rows: [
      ['Monthly principal and interest', a.payment, b.payment],
      ...(tool === 'credit-union' ? [['Initial monthly payment with entered mortgage insurance', a.payment + premiums('A', 1), b.payment + premiums('B', 1)] satisfies Row] : []),
      [tool === 'credit-union' ? 'Estimated APR excluding mortgage insurance' : 'Estimated APR', `${a.apr.toFixed(3)}%`, `${b.apr.toFixed(3)}%`],
      ['Upfront financing expense', a.fees, b.fees], ...(tool !== 'apr' ? [['Financed charges', a.financedFees, b.financedFees] satisfies Row] : []), ['Total scheduled interest', a.totalInterest, b.totalInterest],
      ['Full-term borrowing expense', fullA, fullB], ['Remaining principal', a.holdingBalance, b.holdingBalance],
      ['Interest during holding period', a.holdingInterest, b.holdingInterest], ['Borrowing expense during holding period', holdingA, holdingB],
    ], figures: [{ title: `Borrowing expense over ${hold} months`, amounts: [holdingA, holdingB] }],
    note: `${tool !== 'apr' ? lower(fullA, fullB, 'full-term borrowing expense', .005) : lower(a.apr, b.apr, 'full-term APR', .0005)} ${lower(holdingA, holdingB, `${hold}-month borrowing expense`, .005)} The modeled difference over that period is ${dollars(Math.abs(holdingA - holdingB))}. Borrowing expense excludes repaid principal.` };
  }

  if (tool === 'term') {
    const result = compareMortgageTerms({
      homePrice: n('price'), downPayment: n('down'), downUnit: values.downUnit === 'percent' ? 'percent' : 'dollars',
      rate20: n('rate20'), rate30: n('rate30'), annualTax: n('tax'), annualInsurance: n('insurance'),
      monthlyInsurance: n('pmi'), hoa: n('hoa'), extra: n('extra'),
    });
    if (!result) return null;
    const { loan20, loan30, accelerated, principal, monthlyHousingCosts } = result;
    const charts = [loan20, loan30, ...(n('extra') ? [accelerated] : [])];
    const names = ['20-year', '30-year', ...(n('extra') ? ['30-year with extra principal'] : [])];
    return { names, rows: [
      ['Monthly principal and interest', ...charts.map(loan => loan.payment)],
      ['Total required monthly housing payment', ...charts.map(loan => loan.payment + monthlyHousingCosts)],
      ['Voluntary extra per month', 0, 0, ...(n('extra') ? [n('extra')] : [])],
      ['Lifetime modeled interest', ...charts.map(loan => loan.totalInterest)],
      ['Payoff period', ...charts.map(loan => `${loan.schedule.length} months`)],
      ['First payment principal', ...charts.map(loan => loan.schedule[0].principalPaid)],
      ['First payment interest', ...charts.map(loan => loan.schedule[0].interest)],
    ], figures: [
      { title: 'Required monthly principal and interest', amounts: charts.map(loan => loan.payment) },
      { title: 'Lifetime modeled interest', amounts: charts.map(loan => loan.totalInterest) },
    ], series: charts.map((loan, index) => ({ name: names[index], principal, schedule: loan.schedule })),
    note: `The required payments differ by ${dollars(Math.abs(loan20.payment - loan30.payment))} per month. Scheduled interest differs by ${dollars(Math.abs(loan20.totalInterest - loan30.totalInterest))} over the full terms.${n('extra') ? ` Voluntary payments on the 30-year loan save ${dollars(loan30.totalInterest - accelerated.totalInterest)} in modeled interest.` : ''}` };
  }

  if (tool === 'biweekly') {
    const principal = n('balance');
    const result = compareMortgagePaymentFrequency({
      balance: principal, rate: n('rate'), months: n('term'), manualPayment: values.manual.trim() ? n('manual') : undefined,
      extra: n('extra'), enrollment: n('enrollment'), recurringFee: n('recurring'),
    });
    if (!result) return null;
    const { payment, models } = result;
    const index = Number(values.strategy);
    const selected = models[index];
    const names = [...mortgagePaymentStrategies];
    return { names, rows: [
      ['Required monthly principal and interest', ...models.map(() => payment)],
      ['Typical twice-monthly or biweekly installment', '—', payment / 2, '—', payment / 2],
      ['Annual payment commitment before final-payment adjustments', ...models.map(model => 12 * payment + model.annualExtra)],
      ['Additional annual principal commitment', ...models.map(model => model.annualExtra)],
      ['Payoff duration', ...models.map(model => `${model.schedule.length} months`)],
      ['Lifetime interest', ...models.map(model => model.totalInterest)],
      ['Program expenses', ...models.map(model => model.programFees)],
      ['Gross interest savings', ...models.map(model => model.interestSaved)],
      ['Net savings after program fees', ...models.map(model => model.netSaved)],
      ['Time saved', ...models.map(model => `${model.monthsSaved} months`)],
    ], figures: [
      { title: 'Average planned monthly debt payment', amounts: models.map(model => payment + model.annualExtra / 12) },
      { title: 'Lifetime interest', amounts: models.map(model => model.totalInterest) },
    ], series: [0, ...(index ? [index] : [1])].map(i => ({ name: names[i], principal, schedule: models[i].schedule })),
    note: `${names[index]} pays off in ${selected.schedule.length} months in the model, with ${dollars(selected.netSaved)} in estimated net savings versus scheduled monthly payments. Exact timing depends on how payments are posted.` };
  }

  if (tool === 'invest') {
    const input: MortgageInvestmentInput = {
      balance: n('balance'), rate: n('rate'), months: n('term'), extra: n('extra'), lump: n('lump'), annualReturn: n('return'),
      annualFee: n('annualFee'), horizon: n('hold'), prepaymentFee: n('prepayFee'), investmentTaxDrag: n('taxDrag'),
      mortgageTaxBenefit: n('taxBenefit'), split: values.split.trim() ? n('split') : undefined,
    };
    const result = compareMortgageInvestment(input);
    if (!result) return null;
    const { payment, budget, scenarios } = result;
    const names = ['Mortgage first', 'Invest first', ...(input.split === undefined ? [] : ['Split strategy'])];
    const milestones = scenarios[0].timeline.map(row => row.month).filter(month => month > 0 && (month % 12 === 0 || month === input.horizon));
    const difference = scenarios[0].end.wealth - scenarios[1].end.wealth;
    const sensitivities = Array.from(new Set([3, 6, 9, input.annualReturn])).sort((a, b) => a - b);
    return { names, rows: [
      ['Required mortgage payment', ...scenarios.map(() => payment)],
      ['Equal monthly budget', ...scenarios.map(() => budget)],
      ['Payoff timing', ...scenarios.map(model => model.payoff === null ? 'Beyond selected period' : `Month ${model.payoff}`)],
      ['Mortgage interest during period', ...scenarios.map(model => model.totalInterest)],
      ['Mortgage balance remaining', ...scenarios.map(model => model.end.outstanding)],
      ['Cumulative investment contributions', ...scenarios.map(model => model.contributions)],
      ['Projected investments', ...scenarios.map(model => model.end.investment)],
      ['Comparative financial wealth', ...scenarios.map(model => model.end.wealth)],
    ], figures: [], history: [
      { title: 'Comparative financial wealth', values: scenarios.map(model => model.timeline.map(row => row.wealth)) },
      { title: 'Remaining mortgage principal', values: scenarios.map(model => model.timeline.map(row => row.outstanding)) },
      { title: 'Projected investments', values: scenarios.map(model => model.timeline.map(row => row.investment)) },
    ], detailTables: [
      { caption: 'Comparative financial wealth by year', rows: milestones.map(month => [`Month ${month}`, ...scenarios.map(model => model.timeline[month].wealth)]) },
      { caption: 'Return sensitivity at the selected horizon', rows: sensitivities.map(rate => [
        `${rate}% effective annual return`, ...compareMortgageInvestment({ ...input, annualReturn: rate })!.scenarios.map(model => model.end.wealth),
      ]) },
    ], note: `Projected investment returns are hypothetical. ${Math.abs(difference) < .005 ? 'Both strategies reach the same modeled comparative financial wealth.' : `${difference > 0 ? 'Mortgage first' : 'Invest first'} ends ${dollars(Math.abs(difference))} ahead in this model.`} Comparative wealth is investments minus outstanding mortgage principal.` };
  }

  const hold = n('hold');
  const result = compareMortgageRecast({
    balance: n('balance'), rate: n('rate'), months: n('term'), manualPayment: values.manual.trim() ? n('manual') : undefined,
    contribution: n('contribution'), recastFee: n('recastFee'), newRate: n('newRate'), newMonths: n('newTerm'),
    closing: n('closing'), financeClosing: values.financeClosing === 'financed', extra: n('extra'), holdMonths: hold,
  });
  if (!result) return null;
  const { keep, recast, refinance, extraOnly, additionalCashCost, monthlySavings, breakEven } = result;
  const scenarios = [keep, recast, refinance, extraOnly];
  const names = ['Keep loan', 'Recast', 'Refinance', 'Principal payment only'];
  return { names, rows: [
    ['Starting principal', ...scenarios.map(loan => loan.principal)],
    ['Required monthly principal and interest', ...scenarios.map(loan => loan.payment)],
    ['Voluntary extra per month', 0, 0, 0, n('extra')],
    ['Cash-paid fees', ...scenarios.map(loan => loan.cashFees)],
    ['Financed fees', ...scenarios.map(loan => loan.financedFees)],
    ['Remaining principal', ...scenarios.map(loan => loan.holdingBalance)],
    ['Interest over holding period', ...scenarios.map(loan => loan.holdingInterest)],
    ['Borrowing expense over holding period', ...scenarios.map(loan => loan.holdingCost)],
    ['Full-term interest', ...scenarios.map(loan => loan.totalInterest)],
    ['Full-term borrowing expense', ...scenarios.map(loan => loan.fullCost)],
    ['Payoff period', ...scenarios.map(loan => `${loan.schedule.length} months`)],
  ], figures: [{ title: `Borrowing expense over ${hold} months`, amounts: scenarios.map(loan => loan.holdingCost) }],
  note: breakEven === null ? 'Refinancing has no positive monthly payment savings relative to recasting, so there is no simple break-even.'
    : `Refinancing saves ${dollars(monthlySavings)} a month versus recasting. ${additionalCashCost > 0 ? `Recovering the additional ${dollars(additionalCashCost)} of cash-paid fees takes about ${breakEven.toFixed(1)} months.` : 'There is no additional cash-paid fee to recover. Compare financed fees and remaining balances before choosing.'}` };
}

function ResultTable({ caption, names, rows }: { caption: string; names: string[]; rows: Row[] }) {
  return <div className="finance-table-wrap" role="region" aria-label={caption} tabIndex={0}>
    <table>
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Measure</th>{names.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
      <tbody>{rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>{cells.map((value, index) =>
        <td key={names[index]}>{typeof value === 'number' ? dollars(value) : value}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

function BalanceChart({ series }: { series: Series[] }) {
  const schedules = series.map(({ schedule }) => annualizeMortgageSchedule(schedule));
  const years = Math.max(...schedules.map(schedule => schedule.length));
  const maximum = Math.max(...series.map(loan => loan.principal), 1);
  const colors = ['#087448', '#445674', '#8b4921'];
  const rows: Row[] = [];
  for (let year = 1; year <= years; year++) {
    rows.push([`Year ${year}`, ...schedules.map(schedule => {
      const row = schedule[year - 1];
      return row ? `${dollars(row.balance)} remaining · ${dollars(row.principalPaid)} principal repaid` : 'Paid off';
    })]);
  }
  return <>
    <figure className={styles.costChart}>
      <figcaption>Outstanding principal by year</figcaption>
      <svg viewBox="0 0 420 130" width="100%" role="img" aria-label="Loan balances from original principal to zero. The yearly amortization table below gives exact amounts.">
        <path d="M12 6V110H408" fill="none" stroke="#78877f" />
        {schedules.map((schedule, index) => <polyline key={series[index].name} fill="none" stroke={colors[index]} strokeWidth="2.5"
          strokeDasharray={index ? (index === 1 ? '6 4' : '2 4') : undefined}
          points={[
            `12,${110 - 100 * series[index].principal / maximum}`,
            ...schedule.map(row => `${12 + row.year * 396 / years},${110 - 100 * row.balance / maximum}`),
          ].join(' ')} />)}
        <text x="12" y="126" fontSize="9">Start</text><text x="408" y="126" fontSize="9" textAnchor="end">Year {years}</text>
      </svg>
      <ul role="list">{series.map(({ name }, index) => <li key={name}><span style={{ color: colors[index] }}>{['━', '┄', '···'][index]}</span> {name}</li>)}</ul>
    </figure>
    <details className="finance-schedule"><summary>View annual amortization</summary>
      <ResultTable caption="Annual balances and principal repaid" names={series.map(({ name }) => name)} rows={rows} />
    </details>
  </>;
}

function InvestmentChart({ title, values, names }: { title: string; values: number[][]; names: string[] }) {
  const all = values.flat();
  const low = Math.min(0, ...all);
  const high = Math.max(0, ...all);
  const y = (amount: number) => 10 + (high - amount) * 100 / Math.max(1, high - low);
  const colors = ['#087448', '#445674', '#8b4921'];
  return <figure className={styles.costChart}><figcaption>{title}</figcaption>
    <svg viewBox="0 0 420 126" width="100%" role="img" aria-label={`${title} from month 0 to month ${values[0].length - 1}. Full-period and comparison figures follow in the results tables.`}>
      <path d={`M40 ${y(0)}H410`} stroke="#78877f" />
      <text x="0" y={y(0) + 4} fontSize="9">$0</text>
      {values.map((series, i) => <polyline key={names[i]} fill="none" stroke={colors[i]} strokeWidth="2.5" strokeDasharray={i === 1 ? '6 4' : i === 2 ? '2 4' : undefined}
        points={series.map((value, month) => `${40 + 370 * month / (series.length - 1)},${y(value)}`).join(' ')} />)}
    </svg>
    <ul role="list">{values.map((series, i) => <li key={names[i]}><span style={{ color: colors[i] }}>{['━', '┄', '···'][i]} {names[i]}</span> <strong>{dollars(series[series.length - 1])}</strong></li>)}</ul>
  </figure>;
}

export function MortgageComparisonCalculator({ tool }: { tool: MortgageTool }) {
  const defaults: Record<string, string> = { ...Object.fromEntries(fields[tool].map(item => [item.key, item.initial])), downUnit: 'dollars', financeClosing: 'upfront', strategy: '1' };
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [submitted, setSubmitted] = useState(defaults);
  const [error, setError] = useState('');
  const output = resultsFor(tool, submitted)!;
  const changed = Object.keys(values).some(key => values[key] !== submitted[key]);
  const update = (key: string, value: string) => setValues(previous => ({ ...previous, [key]: value }));
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fields[tool].some(item => !item.optional && !values[item.key].trim())) {
      setError('Enter each required amount or term. Enter 0 for charges you do not pay.');
    } else if (tool === 'credit-union' && ['A', 'B'].some(letter => {
      const premium = Number(values['pmi' + letter]);
      const months = Number(values['pmiMonths' + letter]);
      return !Number.isFinite(premium) || premium < 0 || !Number.isInteger(months) || months < 0
        || months > Number(values['term' + letter]) * 12 || (premium > 0 && months === 0);
    })) {
      setError('Enter a whole number of months within the loan term for each monthly mortgage insurance premium.');
    } else if (!resultsFor(tool, values)) {
      setError('Check the entered amounts, rates and terms. A down payment cannot equal or exceed the purchase price, qualifying fees cannot use up the amount financed, and the current payment must amortize the balance. Investment returns must be above −100%.');
    } else {
      setError('');
      setSubmitted(values);
    }
  }

  const choice = (key: string, label: string, options: [string, string][]): ReactNode => <label className="finance-field">
    <span>{label}</span><select value={values[key]} onChange={event => update(key, event.target.value)}>
      {options.map(([value, name]) => <option value={value} key={value}>{name}</option>)}
    </select>
  </label>;

  const renderField = ({ key, label, unit }: Field) => {
    const percent = unit === 'percent' || key === 'down' && values.downUnit === 'percent';
    return <div key={key}>
      {key === 'down' && choice('downUnit', 'Down payment format', [['dollars', 'Dollars'], ['percent', 'Percentage of home price']])}
      <CalculatorNumberField label={label} value={values[key]} onChange={value => update(key, value)}
        max={percent ? 100 : unit === 'months' ? 600 : unit === 'years' ? 50 : 1e12}
        min={key === 'return' ? -99.999999 : key.startsWith('pmiMonths') ? 0 : unit === 'months' || unit === 'years' ? 1 : 0}
        step={unit === 'months' || unit === 'years' ? '1' : 'any'}
        prefix={unit === 'dollars' && !percent ? '$' : undefined}
        unit={percent ? '%' : unit === 'months' || unit === 'years' ? unit : undefined} />
    </div>;
  };
  const advancedFields = fields[tool].filter(item => item.advanced);
  return <>
    <CalculatorLayout>
      <form className="finance-input-panel" onSubmit={calculate}>
        <div className="finance-fields">
          {fields[tool].filter(item => !item.advanced).map(renderField)}
          {tool === 'biweekly' && choice('strategy', 'Repayment strategy to highlight', mortgagePaymentStrategies.map((name, index) => [String(index), name]))}
          {advancedFields.length > 0 && <details className="finance-advanced"><summary>Advanced settings</summary>
            <div className="finance-fields">{advancedFields.map(renderField)}</div>
          </details>}
          {tool === 'recast' && choice('financeClosing', 'How refinance closing costs are paid', [['upfront', 'Paid upfront'], ['financed', 'Added to the loan']])}
        </div>
        <div className="calculator-form-actions">
          <button className="calculator-calculate" type="submit"><Calculator size={18} aria-hidden="true" />Calculate comparison</button>
          <button className="calculator-reset" type="button" onClick={() => { setValues(defaults); setSubmitted(defaults); setError(''); }}><RotateCcw size={17} aria-hidden="true" />Reset</button>
        </div>
        {error && <p className="calculator-status error" role="alert">{error}</p>}
      </form>
      <div className="finance-results-panel" aria-label="Mortgage comparison results">
        <p aria-live="polite">{changed ? 'Inputs changed. Select Calculate comparison to update the results.' : output.note}</p>
        <ResultTable caption="Mortgage comparison results" names={output.names} rows={output.rows} />
        {output.figures.map(figure => <figure className={styles.costChart} key={figure.title}><figcaption>{figure.title}</figcaption>
          <ComparisonCostBars maximum={Math.max(1, ...figure.amounts) * 100} rows={figure.amounts.map((amount, index) => ({ label: output.names[index], total: Math.round(amount * 100), position: index + 1 }))} />
        </figure>)}
        {output.series && <BalanceChart series={output.series} />}
        {output.history?.map(chart => <InvestmentChart key={chart.title} {...chart} names={output.names} />)}
        {output.detailTables?.map(table => <details className="finance-schedule" key={table.caption}>
          <summary>{table.caption}</summary><ResultTable {...table} names={output.names} />
        </details>)}
      </div>
    </CalculatorLayout>
    <details className="finance-advanced"><summary>Calculator assumptions and limitations</summary><p>{assumptions[tool]}</p></details>
  </>;
}
