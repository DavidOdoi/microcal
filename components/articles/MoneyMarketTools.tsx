'use client';

import { useId, useState } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { estimateMoneyMarketInterest } from '@/lib/money-market-interest';
import { ComparisonTable, type ComparisonTableRow } from './ComparisonTable';
import { CostResults } from './CheckingAccountCostCalculator';
import styles from './ComparisonArticle.module.css';


export type MoneyMarketComparisonRow = ComparisonTableRow & {
  apy: number | null;
  opening: number | null;
  fee: number | null;
  debit: boolean | null;
  checks: boolean | null;
  excludedStates: string[];
};

const states = [
  'AK','AL','AR','AZ','CA','CO','CT','DC','DE','FL','GA','HI','IA','ID','IL','IN','KS','KY','LA','MA','MD','ME',
  'MI','MN','MO','MS','MT','NC','ND','NE','NH','NJ','NM','NV','NY','OH','OK','OR','PA','RI','SC','SD','TN','TX',
  'UT','VA','VT','WA','WI','WV','WY',
];
const stateNames = states.map(code => {
  const names = { NE: 'Nebraska', KS: 'Kansas', MO: 'Missouri', OK: 'Oklahoma', AR: 'Arkansas' };
  return [code, names[code as keyof typeof names] ?? code] as const;
});

export function MoneyMarketComparison({ rows, columns }: { rows: MoneyMarketComparisonRow[]; columns: string[] }) {
  const [sort, setSort] = useState('editorial');
  const [state, setState] = useState('');
  const [debit, setDebit] = useState(false);
  const [checks, setChecks] = useState(false);
  const shown = rows.filter(row => !row.excludedStates.includes(state) && (!debit || row.debit === true) && (!checks || row.checks === true));
  if (sort === 'apy') shown.sort((a, b) => (b.apy ?? -Infinity) - (a.apy ?? -Infinity));
  if (sort === 'opening') shown.sort((a, b) => (a.opening ?? Infinity) - (b.opening ?? Infinity));
  if (sort === 'fee') shown.sort((a, b) => (a.fee ?? Infinity) - (b.fee ?? Infinity));

  return <>
    <p>APYs are dated snapshots. The state filter hides offers with a documented exclusion. Confirm availability and current terms with the bank.</p>
    <div className={`finance-fields ${styles.moneyMarketFilters}`}>
      <label className="finance-field">Sort accounts
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="editorial">Editorial order</option>
          <option value="apy">Historical APY, highest first</option>
          <option value="opening">Opening deposit, lowest first</option>
          <option value="fee">Monthly fee, lowest first</option>
        </select>
      </label>
      <label className="finance-field">State or district
        <select value={state} onChange={e => setState(e.target.value)}>
          <option value="">All locations</option>
          {stateNames.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <label className={styles.moneyMarketCheckbox}><input type="checkbox" checked={debit} onChange={e => setDebit(e.target.checked)} /> Debit card available</label>
      <label className={styles.moneyMarketCheckbox}><input type="checkbox" checked={checks} onChange={e => setChecks(e.target.checked)} /> Check writing available</label>
    </div>
    <p aria-live="polite">{shown.length ? `Showing ${shown.length} of ${rows.length} accounts.` : 'No accounts match these filters.'}</p>
    <ComparisonTable headingId="compare" caption="Money market account terms and historical APYs" rowHeader="Account" columns={columns} rows={shown} />
  </>;
}

const defaults = { deposit: '10000', apy: '4', months: '12', monthlyFee: '0', feeMonths: '0' };
const formatPercent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function MoneyMarketInterestCalculator() {
  const [values, setValues] = useState(defaults);
  const summaryId = useId();
  const update = (key: keyof typeof defaults) => (value: string) => setValues(previous => ({ ...previous, [key]: value }));
  const result = Object.values(values).some(value => value === '') ? null : estimateMoneyMarketInterest({
    deposit: Number(values.deposit), apy: Number(values.apy), months: Number(values.months),
    monthlyFee: Number(values.monthlyFee), feeMonths: Number(values.feeMonths),
  });

  return <>
    <CalculatorLayout className={styles.checkingCalculator}>
      <div className="finance-input-panel">
        <fieldset className="finance-fields calculator-payment-options" aria-describedby={summaryId}>
          <legend>Projection assumptions</legend>
          <CalculatorNumberField label="Initial deposit" value={values.deposit} onChange={update('deposit')} prefix="$" max={1e12} />
          <CalculatorNumberField label="Annual percentage yield" value={values.apy} onChange={update('apy')} unit="%" max={100} />
          <CalculatorNumberField label="Savings duration" value={values.months} onChange={update('months')} unit="months" min={1} max={1200} step="1" />
          <CalculatorNumberField label="Monthly maintenance fee" value={values.monthlyFee} onChange={update('monthlyFee')} prefix="$" max={1e12} />
          <CalculatorNumberField label="Months fee applies" value={values.feeMonths} onChange={update('feeMonths')} max={Number(values.months) || undefined} step="1" />
        </fieldset>
        <button className={`calculator-reset ${styles.checkingActions}`} type="button" onClick={() => setValues(defaults)}>Reset</button>
      </div>
      <div>
        <CostResults rows={result && [
          ['Estimated ending balance', result.ending * 100],
          ['Gross interest', result.gross * 100],
          ['Maintenance fees', result.fees * 100],
          ['Estimated net earnings', result.net * 100],
        ]} invalidMessage="Enter nonnegative dollar amounts, an APY from 0% to 100%, and whole months. Fee months must fit within the savings duration." />
        {result && <p aria-live="polite">Net return over the selected period: {result.netReturn === null ? 'Unavailable with a $0 deposit' : `${formatPercent.format(result.netReturn)}%`}.</p>}
        {result && result.ending < 0 && <p>Estimated fees exceed the available balance. Check the bank’s terms for how it handles this situation.</p>}
      </div>
    </CalculatorLayout>
    <p id={summaryId}>This estimate assumes a constant APY and subtracts fees at the end. Fees charged periodically can reduce the interest earned.</p>
  </>;
}
