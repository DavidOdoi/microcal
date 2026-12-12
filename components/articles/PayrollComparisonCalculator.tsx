'use client';

import { useState } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { price } from '@/lib/commercial-comparison';
import {
  amountInCents, contractorFees, contractorMethods, deelContractor, deelCore, deelEor, employeeCount,
  firstYear, gustoPayroll, onPayExtensions, onPayPayroll, paychexStarting, payrollMonthly, type PayrollProvider,
} from '@/lib/payroll-comparison';
import { ComparisonCostBars } from './ComparisonCostBars';
import styles from './FinancialComparison.module.css';
import chartStyles from './CommercialComparison.module.css';

type Cost = { name: string; monthly: number; annual: number };
type Mode = 'domestic' | 'contractors' | 'employment';
const cost = (name: string, monthly: number, setup = 0): Cost => ({ name, monthly, annual: firstYear(monthly, setup) });

export function CostResults({ rows, caption, annualLabel = 'Annual cost' }: { rows: Cost[]; caption: string; annualLabel?: string }) {
  const highest = Math.max(1, ...rows.map(row => row.annual));
  return <>
    <div className={styles.costTable} role="region" tabIndex={0} aria-label={caption}>
      <table className={styles.table}>
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Service</th><th scope="col">Monthly cost</th><th scope="col">{annualLabel}</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.name}>
        <th scope="row">{row.name}</th><td>{price(row.monthly)}</td><td>{price(row.annual)}</td>
      </tr>)}</tbody>
      </table>
    </div>
    <figure className={chartStyles.costChart}>
      <figcaption>{annualLabel}</figcaption>
      <ComparisonCostBars maximum={highest} rows={rows.map((row, index) => ({ label: row.name, total: row.annual, position: index % 3 }))} />
    </figure>
  </>;
}

function DomesticPayroll({ provider }: { provider: PayrollProvider }) {
  const [employees, setEmployees] = useState(provider === 'rippling' ? '25' : '10');
  const [quote, setQuote] = useState('');
  const [setup, setSetup] = useState('');
  const [monthlyTools, setMonthlyTools] = useState('');
  const [planIndex, setPlanIndex] = useState(1);
  const [multiState, setMultiState] = useState(false);
  const count = employeeCount(employees);
  const quoteAmount = amountInCents(quote);
  const setupAmount = setup ? amountInCents(setup) : 0;
  const tools = monthlyTools ? amountInCents(monthlyTools) : 0;
  const acceptsQuote = provider === 'adp' || provider === 'paychex' || provider === 'rippling';
  const vendor = { adp: 'ADP', paychex: 'Paychex', onpay: 'OnPay', rippling: 'Rippling', deel: 'Deel' }[provider];
  const error = count === null ? 'Enter a whole employee count from 1 to 1,000,000.'
    : acceptsQuote && ((quote && quoteAmount === null) || setupAmount === null || tools === null)
      ? 'Enter amounts from $0 to $1,000,000 with up to two decimal places.' : '';
  const gustoPlans = count === null ? [] : gustoPayroll.map(plan => cost(`Gusto ${plan.name}`, payrollMonthly(plan, count)));
  const ripplingPlan = gustoPlans[planIndex];
  const onpayMonthly = count === null ? 0 : payrollMonthly(onPayPayroll, count);
  const rows = count === null || error ? [] : provider === 'rippling'
    ? [cost('Gusto payroll plus existing tools', ripplingPlan.monthly + (tools ?? 0))]
    : provider === 'onpay'
      ? [...gustoPlans.slice(multiState ? 1 : 0, 2), cost('OnPay Payroll Essentials', onpayMonthly),
        ...onPayExtensions.map(extension => cost(`OnPay + ${extension.name}`, onpayMonthly + payrollMonthly(extension, count)))]
      : [...gustoPlans,
        ...provider === 'paychex' ? [cost('Paychex advertised starting estimate', payrollMonthly(paychexStarting, count))] : [],
        ...provider === 'deel' ? [cost('Deel HR + US Payroll Core', payrollMonthly(deelCore, count))] : []];
  if (rows.length && acceptsQuote && quoteAmount !== null) rows.push(cost(`${vendor} entered quote`, quoteAmount, setupAmount ?? 0));
  const comparison = provider === 'rippling' && rows.length && quoteAmount !== null ? rows[0].annual - rows[1].annual : null;

  return <CalculatorLayout>
    <div className="finance-input-panel">
      <div className="finance-fields">
        <CalculatorNumberField label="Employees" value={employees} onChange={setEmployees} min={1} max={1_000_000} step="1" />
        {provider === 'rippling' && <>
          <label className="finance-field">Gusto subscription
            <select value={planIndex} onChange={event => setPlanIndex(Number(event.target.value))}>
              {gustoPayroll.map((plan, index) => <option value={index} key={plan.name}>{plan.name}</option>)}
            </select>
          </label>
          <CalculatorNumberField label="Other software per month (optional)" value={monthlyTools} onChange={setMonthlyTools} prefix="$" step=".01" />
        </>}
        {acceptsQuote && <>
          <CalculatorNumberField label={`${vendor} monthly quote (optional)`} value={quote} onChange={setQuote} prefix="$" step=".01" />
          <CalculatorNumberField label="One-time fees (optional)" value={setup} onChange={setSetup} prefix="$" step=".01" />
        </>}
      </div>
      {provider === 'onpay' && <label><input type="checkbox" checked={multiState} onChange={event => setMultiState(event.target.checked)} /> Multi-state payroll required</label>}
      <button type="button" className="finance-utility-button" onClick={() => {
        setEmployees(provider === 'rippling' ? '25' : '10'); setQuote(''); setSetup(''); setMonthlyTools(''); setPlanIndex(1); setMultiState(false);
      }}>Reset</button>
    </div>
    <div className="finance-results-panel" aria-live="polite">
      {error ? <p>{error}</p> : <>
        {provider === 'rippling' && <p>Gusto payroll alone: <strong>{price(ripplingPlan.monthly)} per month</strong>.</p>}
        {provider === 'onpay' && multiState && <p>Gusto Simple does not cover this multi-state requirement.</p>}
        {provider === 'deel' && <p>Compare what each U.S. subscription includes for your business.</p>}
        {acceptsQuote && quoteAmount === null && <p>Enter your {vendor} quote to compare your first-year cost.</p>}
        {provider === 'paychex' && <p>Paychex’s published starting estimate and your entered quote appear separately.</p>}
        <CostResults rows={rows} caption="U.S. payroll cost estimates" annualLabel={acceptsQuote && quoteAmount !== null ? 'First-year cost' : undefined} />
        {provider === 'onpay' && <p>Gusto Plus minus OnPay Payroll Essentials: <strong>{price(gustoPlans[1].annual - firstYear(onpayMonthly))} per year</strong>.</p>}
        {comparison !== null && <p>First-year difference (current tools minus the entered quote): <strong>{price(comparison)}</strong>.</p>}
        <p>Subscription estimates exclude optional services, benefits premiums and discounts. Enter a quote covering the same services.</p>
      </>}
    </div>
  </CalculatorLayout>;
}

function ContractorPayroll() {
  const [contractors, setContractors] = useState('5');
  const [pay, setPay] = useState('1000');
  const [transactions, setTransactions] = useState('5');
  const [methodId, setMethodId] = useState<string>('local');
  const [otherFees, setOtherFees] = useState('');
  const count = employeeCount(contractors);
  const payment = amountInCents(pay);
  const transactionCount = employeeCount(transactions);
  const charges = otherFees ? amountInCents(otherFees) : 0;
  const method = contractorMethods.find(option => option.id === methodId) ?? contractorMethods[0];
  const valid = count !== null && payment !== null && transactionCount !== null && charges !== null;
  const salary = valid ? count * payment : 0;
  const [low, high] = contractorFees(salary, transactionCount ?? 0, method);
  const deel = (count ?? 0) * deelContractor;
  const range = (start: number, end: number) => start === end ? price(start) : `${price(start)}–${price(end)}`;

  return <CalculatorLayout>
    <div className="finance-input-panel">
      <div className="finance-fields">
        <CalculatorNumberField label="Contractors" value={contractors} onChange={setContractors} min={1} max={1_000_000} step="1" />
        <CalculatorNumberField label="Monthly pay per contractor" value={pay} onChange={setPay} prefix="$" step=".01" />
        <CalculatorNumberField label="Monthly payment transactions" value={transactions} onChange={setTransactions} min={1} max={1_000_000} step="1" />
        <label className="finance-field">Gusto payment method
          <select value={methodId} onChange={event => setMethodId(event.target.value)}>
            {contractorMethods.map(option => <option value={option.id} key={option.id}>{option.label}</option>)}
          </select>
        </label>
        <CalculatorNumberField label="Additional Deel transaction fees per month (optional)" value={otherFees} onChange={setOtherFees} prefix="$" step=".01" />
      </div>
      <button type="button" className="finance-utility-button" onClick={() => {
        setContractors('5'); setPay('1000'); setTransactions('5'); setMethodId('local'); setOtherFees('');
      }}>Reset</button>
    </div>
    <div className="finance-results-panel" aria-live="polite">
      {!valid ? <p>Enter whole counts from 1 to 1,000,000 and amounts from $0 to $1,000,000 with up to two decimals.</p> : <>
        <p>Monthly contractor compensation: <strong>{price(salary)}</strong>.</p>
        <p>Gusto estimated transfer fees: <strong>{range(low, high)}</strong>. Compensation with modeled fees: {range(salary + low, salary + high)}.</p>
        <p>Deel contractor management starts at <strong>{price(deel)}</strong> per month. Compensation with modeled fees: {price(salary + deel + charges)}.</p>
        <CostResults caption="Contractor service charges, excluding compensation" rows={[
          cost('Gusto estimated fee, low', low),
          ...high === low ? [] : [cost('Gusto estimated fee, high', high)],
          cost('Deel starting service fees with entered charges', deel + charges),
        ]} />
        <p>Payment options depend on country and currency. Minimums, caps, foreign exchange, any underlying Gusto subscription and unentered Deel fees can change these totals.</p>
      </>}
    </div>
  </CalculatorLayout>;
}

function InternationalEmployment() {
  const [employees, setEmployees] = useState('3');
  const [salary, setSalary] = useState('3000');
  const [taxes, setTaxes] = useState('');
  const [benefits, setBenefits] = useState('');
  const count = employeeCount(employees);
  const wage = amountInCents(salary);
  const employerTaxes = taxes ? amountInCents(taxes) : 0;
  const otherExpenses = benefits ? amountInCents(benefits) : 0;
  const complete = taxes !== '' && benefits !== '';
  const valid = count !== null && wage !== null && employerTaxes !== null && otherExpenses !== null;
  const payroll = valid ? count * wage : 0;
  const fees = (count ?? 0) * deelEor;

  return <CalculatorLayout>
    <div className="finance-input-panel">
      <div className="finance-fields">
        <CalculatorNumberField label="EOR employees" value={employees} onChange={setEmployees} min={1} max={1_000_000} step="1" />
        <CalculatorNumberField label="Gross monthly salary per employee" value={salary} onChange={setSalary} prefix="$" step=".01" />
        <CalculatorNumberField label="Monthly employer taxes and contributions for all employees (optional)" value={taxes} onChange={setTaxes} prefix="$" step=".01" />
        <CalculatorNumberField label="Monthly benefits and other employment costs for all employees (optional)" value={benefits} onChange={setBenefits} prefix="$" step=".01" />
      </div>
      <button type="button" className="finance-utility-button" onClick={() => {
        setEmployees('3'); setSalary('3000'); setTaxes(''); setBenefits('');
      }}>Reset</button>
    </div>
    <div className="finance-results-panel" aria-live="polite">
      {!valid ? <p>Enter a whole count from 1 to 1,000,000 and amounts from $0 to $1,000,000 with up to two decimals.</p> : <>
        <p>{complete ? 'Modeled monthly employment estimate' : 'Incomplete monthly estimate'}: <strong>{price(payroll + fees + employerTaxes + otherExpenses)}</strong>.</p>
        <CostResults caption="International employment cost breakdown" rows={[
          cost('Gross salaries', payroll), cost('Deel starting EOR service fees', fees),
          ...taxes ? [cost('Entered employer taxes and contributions', employerTaxes)] : [],
          ...benefits ? [cost('Entered benefits and other expenses', otherExpenses)] : [],
        ]} />
        <p>EOR costs depend on the country, employment terms and statutory charges. Gusto refers new customers seeking EOR services to Remote.</p>
      </>}
    </div>
  </CalculatorLayout>;
}

export function PayrollComparisonCalculator({ provider }: { provider: PayrollProvider }) {
  const [mode, setMode] = useState<Mode>('domestic');
  return <section id="payroll-cost" aria-labelledby="payroll-cost-title">
    <h2 id="payroll-cost-title">{provider === 'rippling' ? 'Payroll and software cost calculator' : 'Payroll cost calculator'}</h2>
    <div className={styles.tool}>
      {provider === 'deel' && <label className="finance-field">Service to estimate
        <select value={mode} onChange={event => setMode(event.target.value as Mode)}>
          <option value="domestic">U.S. payroll</option>
          <option value="contractors">International contractor payments</option>
          <option value="employment">International employment</option>
        </select>
      </label>}
      {mode === 'contractors' ? <ContractorPayroll /> : mode === 'employment' ? <InternationalEmployment /> : <DomesticPayroll provider={provider} />}
    </div>
  </section>;
}
