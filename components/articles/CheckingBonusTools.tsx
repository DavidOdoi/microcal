'use client';

import { useState } from 'react';
import { estimateCheckingBonus } from '@/lib/checking-bonus';
import { ComparisonTable, type ComparisonTableRow } from './ComparisonTable';
import { CostFields, CostResults, inputNumber } from './CheckingAccountCostCalculator';
import styles from './ComparisonArticle.module.css';

export type CheckingBonusRow = ComparisonTableRow & {
  directDeposit: boolean;
  fee: number;
  bonus: number;
  deposit: number | null;
  days: number;
  tiers: { minimumDeposit: number; bonus: number }[] | null;
};

export function CheckingBonusComparison({ rows, columns }: { rows: CheckingBonusRow[]; columns: string[] }) {
  const [noDeposit, setNoDeposit] = useState(false);
  const [noFee, setNoFee] = useState(false);
  const [bonus, setBonus] = useState('');
  const [deposit, setDeposit] = useState('');
  const [days, setDays] = useState('');
  const shown = rows.filter(row => {
    const requiredDeposit = row.tiers
      ? row.tiers.find(tier => tier.bonus >= Number(bonus))?.minimumDeposit ?? Infinity
      : row.deposit;
    return (!noDeposit || !row.directDeposit) && (!noFee || row.fee === 0)
      && (!bonus || row.bonus >= Number(bonus))
      && (!deposit || (requiredDeposit !== null ? requiredDeposit <= Number(deposit) : !row.directDeposit))
      && (!days || row.days <= Number(days));
  });

  return <>
    <p>For tiered offers, the deposit filter uses the deposit needed for the selected bonus amount. Confirm availability in your state before applying.</p>
    <div className={`finance-fields ${styles.moneyMarketFilters}`}>
      <label className={styles.moneyMarketCheckbox}><input type="checkbox" checked={noDeposit} onChange={e => setNoDeposit(e.target.checked)} /> No direct deposit required</label>
      <label className={styles.moneyMarketCheckbox}><input type="checkbox" checked={noFee} onChange={e => setNoFee(e.target.checked)} /> No monthly fee</label>
      <label className="finance-field">Minimum advertised bonus
        <select value={bonus} onChange={e => setBonus(e.target.value)}>
          <option value="">Any amount</option>
          {[200,250,400,450].map(value => <option key={value} value={value}>${value}</option>)}
        </select>
      </label>
      <label className="finance-field">Maximum required direct deposits
        <select value={deposit} onChange={e => setDeposit(e.target.value)}>
          <option value="">Any amount</option>
          {[0,500,1000,2000,5000,8000].map(value => <option key={value} value={value}>${value.toLocaleString('en-US')}</option>)}
        </select>
      </label>
      <label className="finance-field">Maximum qualification period
        <select value={days} onChange={e => setDays(e.target.value)}>
          <option value="">Any period</option>
          {[60,75,90].map(value => <option key={value} value={value}>{value} days</option>)}
        </select>
      </label>
    </div>
    <p aria-live="polite">{shown.length ? `Showing ${shown.length} of ${rows.length} listed offers.` : 'No listed offers match these filters.'}</p>
    {shown.length > 0 && <ComparisonTable headingId="compare" caption="Checking bonus amounts, qualification windows, and fees" rowHeader="Account" columns={columns} rows={shown} />}
  </>;
}

const fields = [
  { key: 'bonus', label: 'Advertised bonus', money: true },
  { key: 'months', label: 'Months keeping the account', max: 1200 },
  { key: 'monthlyFee', label: 'Monthly maintenance fee', money: true },
  { key: 'waivedMonths', label: 'Months with a fee waiver' },
  { key: 'otherFees', label: 'Other banking charges', money: true },
  { key: 'taxRate', label: 'Combined marginal tax rate', unit: '%', max: 100, step: '0.01' },
] as const;
const firstDefaults = { bonus: '400', months: '12', monthlyFee: '15', waivedMonths: '0', otherFees: '0', taxRate: '22' };
const secondDefaults = { bonus: '250', months: '12', monthlyFee: '0', waivedMonths: '0', otherFees: '0', taxRate: '22' };
type Values = typeof firstDefaults;

function estimate(values: Values) {
  return estimateCheckingBonus({
    bonus: inputNumber(values.bonus, 2), months: inputNumber(values.months, 0),
    monthlyFee: inputNumber(values.monthlyFee, 2), waivedMonths: inputNumber(values.waivedMonths, 0),
    otherFees: inputNumber(values.otherFees, 2), taxRate: inputNumber(values.taxRate, 2) / 100,
  });
}

function results(label: string, result: ReturnType<typeof estimate>): [string, number][] | null {
  return result && [[label, result.net], ['Maintenance costs', result.maintenance], ['Other banking charges', result.otherFees], ['Estimated tax', result.tax]];
}

export function CheckingBonusCalculator() {
  const [first, setFirst] = useState(firstDefaults);
  const [second, setSecond] = useState(secondDefaults);
  const firstResult = estimate(first);
  const secondResult = estimate(second);
  const error = 'Enter nonnegative dollar amounts, a tax rate from 0% to 100%, and whole months. Waived months must fit within the retention period.';
  const difference = firstResult && secondResult ? secondResult.net - firstResult.net : null;

  return <div className={styles.checkingCalculator}>
    <div className={`finance-input-panel ${styles.checkingAccounts}`}>
      <CostFields title="First offer" fields={fields} values={first} onChange={(key, value) => setFirst(previous => ({ ...previous, [key]: value }))} />
      <CostFields title="Second offer" fields={fields} values={second} onChange={(key, value) => setSecond(previous => ({ ...previous, [key]: value }))} />
      <div className={styles.checkingActions}>
        <button type="button" className="calculator-reset" onClick={() => { setFirst(firstDefaults); setSecond(secondDefaults); }}>Reset</button>
      </div>
    </div>
    <div className={`finance-calculator-grid ${styles.onlineBankingResults}`}>
      <CostResults rows={results('First offer net bonus', firstResult)} invalidMessage={error} />
      <CostResults rows={results('Second offer net bonus', secondResult)} invalidMessage={error} />
    </div>
    {difference !== null && <CostResults rows={[[difference === 0 ? 'Difference between offers' : difference > 0 ? 'Second offer estimated advantage' : 'First offer estimated advantage', Math.abs(difference)]]} />}
    <p>This illustration assumes you earn both bonuses. Tax uses the marginal rate you enter. Actual tax depends on your circumstances.</p>
  </div>;
}
