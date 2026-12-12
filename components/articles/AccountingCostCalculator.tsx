'use client';

import { useState } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { accountingPlanCost, accountingProviders, capabilities, type AccountingNeeds, type AccountingOpponent, type Capability } from '@/lib/accounting-comparison';
import { price } from '@/lib/commercial-comparison';
import { amountInCents, employeeCount } from '@/lib/payroll-comparison';
import { ComparisonCostBars } from './ComparisonCostBars';
import styles from './FinancialComparison.module.css';
import charts from './CommercialComparison.module.css';

type Inputs = { users: string; clients: string; invoices: string; expenses: string; revenue: string; additions: string; annual: boolean; required: Capability[]; focus: boolean };
const defaults = (opponent: AccountingOpponent): Inputs => ({
  users: opponent === 'quickbooks' ? '1' : '5', clients: '10', invoices: '15', expenses: '5', revenue: '', additions: '',
  annual: false, required: opponent === 'quickbooks' ? ['accounting'] : [], focus: false,
});

export function AccountingCostCalculator({ opponent }: { opponent: AccountingOpponent }) {
  const [input, setInput] = useState(() => defaults(opponent));
  const field = (key: 'users' | 'clients' | 'invoices' | 'expenses' | 'revenue' | 'additions', label: string, count = false) => <CalculatorNumberField
    label={label} value={input[key]} min={key === 'users' ? 1 : 0} max={1_000_000} step={count ? '1' : '.01'}
    prefix={count ? undefined : '$'} onChange={value => setInput(previous => ({ ...previous, [key]: value }))} />;
  const count = (value: string) => value === '0' ? 0 : employeeCount(value);
  const numbers = {
    users: employeeCount(input.users), clients: count(input.clients), invoices: count(input.invoices), expenses: count(input.expenses),
    revenue: input.revenue ? amountInCents(input.revenue) : null, monthlyAddons: input.additions ? amountInCents(input.additions) : 0,
  };
  const valid = numbers.users !== null && numbers.clients !== null && numbers.invoices !== null && numbers.expenses !== null
    && numbers.monthlyAddons !== null && (!input.revenue || numbers.revenue !== null);
  const needs = { ...numbers, annual: input.annual, required: input.required } as AccountingNeeds;
  const groups = (['freshbooks', opponent] as const).map(id => {
    const provider = accountingProviders[id];
    return { provider, plans: provider.plans.map(plan => ({ plan, result: accountingPlanCost(id, plan, needs) })) };
  });
  const focus = opponent === 'quickbooks' ? [input.focus ? 'Premium' : 'Plus', input.focus ? 'Plus' : 'Simple Start'] : ['Plus', opponent === 'xero' ? 'Growing' : 'Professional'];
  const bars = groups.flatMap(({ provider, plans }, position) => {
    const selected = plans.find(({ plan, result }) => plan.name === focus[position] && !result.blocked.length && !result.confirmation.length && result.selected !== null)
      ?? plans.find(({ result }) => !result.blocked.length && !result.confirmation.length && result.selected !== null);
    return selected ? [{ label: `${provider.name} ${selected.plan.name}`, total: selected.result.selected!, position }] : [];
  });
  const difference = bars.length === 2 ? bars[0].total - bars[1].total : null;

  return <section id="accounting-cost" aria-labelledby="accounting-cost-title">
    <h2 id="accounting-cost-title">Accounting software cost calculator</h2>
    <div className={styles.tool}><CalculatorLayout>
      <div className="finance-input-panel">
        <div className="finance-fields">
          {field('users', 'Ordinary business users including owner', true)}
          {field('clients', 'Billable clients including archived clients', true)}
          {field('invoices', 'Average monthly invoices', true)}
          {field('expenses', 'Average monthly supplier bills or expenses', true)}
          {opponent === 'zoho-books' && field('revenue', 'Financial-year revenue (optional)')}
          {field('additions', 'Other monthly add-ons per provider (optional)')}
          <label className="finance-field">Billing comparison
            <select value={input.annual ? 'annual' : 'monthly'} onChange={event => setInput(previous => ({ ...previous, annual: event.target.value === 'annual' }))}>
              <option value="monthly">Monthly billing</option><option value="annual">Published annual billing where available</option>
            </select>
          </label>
        </div>
        <fieldset><legend>Required capabilities</legend>
          {Object.entries(capabilities).map(([id, label]) => <label key={id} className={styles.accountingCapability}>
            <input type="checkbox" checked={input.required.includes(id as Capability)} onChange={event => {
              setInput(previous => ({ ...previous, required: event.target.checked
                ? [...previous.required, id as Capability] : previous.required.filter(value => value !== id) }));
            }} /> {label}
          </label>)}
        </fieldset>
        {opponent === 'quickbooks' && <button type="button" className="finance-utility-button" onClick={() => setInput(previous => ({
          ...previous, focus: true, required: Array.from(new Set([...previous.required, 'projects' as const])),
        }))}>Compare project profitability plans</button>}
        <button type="button" className="finance-utility-button" onClick={() => setInput(defaults(opponent))}>Reset</button>
      </div>
      <div className="finance-results-panel" aria-live="polite">
        {!valid ? <p>Enter a positive whole user count, whole client and transaction counts, and any optional amounts from $0 to $1,000,000.</p> : <>
          {opponent === 'zoho-books' && <p>Annual volume estimate: {needs.invoices * 12} invoices and {needs.expenses * 12} expenses. Seasonality can change actual limits used.</p>}
          {groups.map(({ provider, plans }) => <div key={provider.name}>
            <h3>{provider.name} plans</h3>
            <div className={styles.costTable} role="region" aria-label={`${provider.name} plan eligibility and costs`} tabIndex={0}>
              <table className={styles.table}>
                <caption>Regular subscription rates</caption>
                <thead><tr><th scope="col">Plan</th><th scope="col">Extra seats per month</th><th scope="col">Monthly total</th><th scope="col">12 monthly payments</th><th scope="col">Annual subscription total</th></tr></thead>
                <tbody>{plans.map(({ plan, result }) => <tr key={plan.name}>
                  <th scope="row"><a href={provider.url}>{plan.name}</a></th>
                  {result.blocked.length > 0 ? <td colSpan={4}>{result.blocked.join(' ')}</td> : <>
                    <td>{result.confirmation.length > 0 && <p>{result.confirmation.join(' ')}</p>}{plan.monthly === null ? 'Confirm quote' : price(result.seats)}</td>
                    <td>{result.monthly === null ? 'Request quote' : price(result.monthly)}</td>
                    <td>{result.annualized === null ? 'Request quote' : price(result.annualized)}</td>
                    <td>{result.actualAnnual === null ? 'Confirm terms' : price(result.actualAnnual)}</td>
                  </>}
                </tr>)}</tbody>
              </table>
            </div>
          </div>)}
          {bars.length > 0 && <figure className={charts.costChart}>
            <figcaption>{input.annual ? 'Published annual billing where available, otherwise 12 monthly payments' : '12 monthly payments for eligible plans'}</figcaption>
            <ComparisonCostBars rows={bars} maximum={Math.max(1, ...bars.map(row => row.total))} />
            {difference !== null && <p>Annual cost difference: <strong>{price(Math.abs(difference))}</strong> ({price(Math.round(Math.abs(difference) / 12))} monthly equivalent).</p>}
          </figure>}
          <p>Amounts exclude introductory discounts and unentered optional fees. The FreshBooks added-user charge is modeled over 12 months without a discount. Confirm annual add-on billing and check which features each plan includes.</p>
        </>}
      </div>
    </CalculatorLayout></div>
  </section>;
}
