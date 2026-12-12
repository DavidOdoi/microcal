'use client';

import { useState, type ReactNode } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { price } from '@/lib/commercial-comparison';
import { workforceRates } from '@/lib/international-workforce';
import { amountInCents, deelCore, employeeCount, gustoPayroll, onPayPayroll, payrollMonthly, squarePayroll } from '@/lib/payroll-comparison';
import { entityEstimate, runwayEstimate, switchingEstimate } from '@/lib/payroll-planning';
import { InternationalWorkforceCalculator } from './InternationalWorkforceCalculator';
import { CostResults } from './PayrollComparisonCalculator';
import styles from './FinancialComparison.module.css';

type Field = { label: string; initial?: string; count?: boolean; optional?: boolean };
function Scenario({ title, fields, note, output }: {
  title: string; fields: Field[]; note: string; output: (values: number[]) => ReactNode;
}) {
  const initial = () => fields.map(field => field.initial ?? '');
  const [inputs, setInputs] = useState(initial);
  const values = fields.map(({ count, optional }, index) =>
    optional && inputs[index] === '' ? 0 : count ? employeeCount(inputs[index]) : amountInCents(inputs[index]));
  return <section><h3>{title}</h3><div className={styles.tool}><CalculatorLayout>
    <div className="finance-input-panel">
      <div className="finance-fields">{fields.map(({ label, count }, index) => <CalculatorNumberField
        key={label} label={label} value={inputs[index]} min={count ? 1 : 0} max={1_000_000} step={count ? '1' : '.01'}
        prefix={count ? undefined : '$'} onChange={value => setInputs(current => current.map((input, i) => i === index ? value : input))} />)}</div>
      <button type="button" className="finance-utility-button" onClick={() => setInputs(initial())}>Reset</button>
    </div>
    <div className="finance-results-panel" aria-live="polite">
      {values.some(value => value === null) ? <p>Enter all required amounts. Counts must be positive whole numbers and amounts must be between $0 and $1,000,000.</p> : output(values as number[])}
      <p>{note}</p>
    </div>
  </CalculatorLayout></div></section>;
}

function StartupCosts() {
  const [employees, setEmployees] = useState('10');
  const [multi, setMulti] = useState(false);
  const [quote, setQuote] = useState('');
  const [extra, setExtra] = useState('');
  const [setup, setSetup] = useState('');
  const count = employeeCount(employees);
  const rippling = quote ? amountInCents(quote) : 0;
  const ongoing = extra ? amountInCents(extra) : 0;
  const implementation = setup ? amountInCents(setup) : 0;
  const valid = count !== null && rippling !== null && ongoing !== null && implementation !== null;
  const rows = valid ? [
    ...gustoPayroll.slice(multi ? 1 : 0).map(plan => ({ name: `Gusto ${plan.name}`, monthly: payrollMonthly(plan, count) })),
    { name: 'OnPay Essentials', monthly: payrollMonthly(onPayPayroll, count) },
    { name: multi ? 'Square full-service (confirm state coverage)' : 'Square full-service payroll', monthly: payrollMonthly(squarePayroll, count) },
    { name: 'Deel US Payroll and HR Core', monthly: payrollMonthly(deelCore, count) },
    ...quote ? [{ name: 'Rippling entered quote', monthly: rippling }] : [],
  ].map(row => ({ ...row, monthly: row.monthly + ongoing, annual: (row.monthly + ongoing) * 12 + implementation })) : [];

  return <section><h3>Startup payroll cost calculator</h3><div className={styles.tool}><CalculatorLayout>
    <div className="finance-input-panel"><div className="finance-fields">
      <CalculatorNumberField label="Employees" value={employees} onChange={setEmployees} min={1} max={1_000_000} step="1" />
      <CalculatorNumberField label="Rippling monthly quote (optional)" value={quote} onChange={setQuote} step=".01" prefix="$" />
      <CalculatorNumberField label="Additional monthly costs (optional)" value={extra} onChange={setExtra} step=".01" prefix="$" />
      <CalculatorNumberField label="One-time implementation (optional)" value={setup} onChange={setSetup} step=".01" prefix="$" />
    </div>
    <label><input type="checkbox" checked={multi} onChange={event => setMulti(event.target.checked)} /> Multi-state payroll required</label>
    <button className="finance-utility-button" type="button" onClick={() => {
      setEmployees('10'); setMulti(false); setQuote(''); setExtra(''); setSetup('');
    }}>Reset</button></div>
    <div className="finance-results-panel" aria-live="polite">
      {valid ? <>
        {multi && <p>Gusto Simple is excluded. Confirm Square supports each required state and local tax jurisdiction.</p>}
        {!quote && <p>Enter a complete Rippling quote to add it to the comparison.</p>}
        <CostResults rows={rows} caption="Modeled US startup payroll expenses" annualLabel={setup ? 'First-year cost' : 'Annualized cost'} />
        <p>Deel US Core and domestic payroll plans cover different services. Estimates exclude temporary promotions and unentered charges.</p>
      </> : <p>Enter a positive whole employee count and valid nonnegative amounts.</p>}
    </div>
  </CalculatorLayout></div></section>;
}

const standardContractorExpense = (id: 'deel' | 'remote', count: number) => String((workforceRates[id].contractors[0].cents ?? 0) * count / 100);
const eorRate = String((workforceRates.deel.eor[0].cents ?? 0) / 100);

export function PayrollClusterTools({ variant }: { variant: 'alternatives' | 'review' | 'startup' }) {
  return <section id="cluster-cost" aria-label="Cost calculators">
    {variant === 'startup' ? <StartupCosts /> : <InternationalWorkforceCalculator opponent={variant} />}
    {variant === 'alternatives' && <Scenario title="Switching cost calculator" fields={[
      { label: 'Current monthly service expense', initial: standardContractorExpense('deel', 25) },
      { label: 'Alternative monthly service expense', initial: standardContractorExpense('remote', 25) },
      { label: 'One-time migration costs', initial: '1500' },
      { label: 'Remaining contractual charges (optional)', optional: true },
    ]} note="EOR migrations may involve employment liabilities, notice obligations and legal costs outside this software comparison."
    output={values => {
      const result = switchingEstimate(values[0], values[1], values[2], values[3]);
      return <dl>
        <dt>Monthly savings</dt><dd>{price(result.monthlySavings)}</dd>
        <dt>Annual savings before switching costs</dt><dd>{price(result.annualSavings)}</dd>
        <dt>Total switching expense</dt><dd>{price(result.switchingExpense)}</dd>
        <dt>First-year net savings</dt><dd>{price(result.netFirstYear)}</dd>
        <dt>Break-even period</dt><dd>{result.breakEvenMonths === null ? 'No break-even at these monthly costs' : `${result.breakEvenMonths.toLocaleString('en-US', { maximumFractionDigits: 2 })} months`}</dd>
      </dl>;
    }} />}
    {variant === 'review' && <Scenario title="EOR versus own-entity calculator" fields={[
      { label: 'Employees', initial: '3', count: true },
      { label: 'Monthly EOR service fee per employee', initial: eorRate },
      { label: 'Estimated monthly entity administration' },
      { label: 'One-time entity establishment' },
      { label: 'Other monthly entity expenses (optional)', optional: true },
    ]} note="This compares administrative expenses. Employment costs, legal obligations and whether a local entity is suitable depend on the country and arrangement."
    output={values => {
      const result = entityEstimate(values[0], values[1], values[2], values[3], values[4]);
      return <dl><dt>First-year EOR service fees</dt><dd>{price(result.eor)}</dd>
        <dt>First-year own-entity administration and setup</dt><dd>{price(result.entity)}</dd></dl>;
    }} />}
    {variant === 'startup' && <Scenario title="Startup runway calculator" fields={[
      { label: 'Available cash', initial: '300000' },
      { label: 'Existing monthly operating expenses', initial: '20000' },
      { label: 'New monthly payroll service expenses', initial: '95' },
      { label: 'Other new monthly employment expenses (optional)', optional: true },
    ]} note="This model assumes constant expenses, no new revenue and no unexpected cash-flow changes. The $2,995 EOR example assumes other employment costs are already in the original operating budget."
    output={values => {
      const result = runwayEstimate(values[0], values[1], values[2], values[3]);
      return <dl><dt>Modeled monthly operating expenses</dt><dd>{price(result.expenses)}</dd>
        <dt>Estimated runway</dt><dd>{result.months === null ? 'Enter positive monthly operating expenses to estimate runway.' : `${result.months.toFixed(2)} months`}</dd></dl>;
    }} />}
  </section>;
}
