'use client';

import { useState } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { price } from '@/lib/commercial-comparison';
import { employmentExpenses, workforceEstimate, workforceRates, workforceSources, type WorkforceOpponent, type WorkforceRate, type WorkforceService } from '@/lib/international-workforce';
import { amountInCents, employeeCount, gustoPayroll, payrollMonthly } from '@/lib/payroll-comparison';
import { ComparisonCostBars } from './ComparisonCostBars';
import styles from './FinancialComparison.module.css';
import chartStyles from './CommercialComparison.module.css';

type Mode = WorkforceService | 'domestic';
type Variant = WorkforceOpponent | 'alternatives' | 'review';
const serviceNames: Record<Mode, string> = {
  eor: 'Employer of Record',
  contractors: 'Standard contractor management',
  cor: 'Contractor of Record',
  payroll: 'Global payroll',
  domestic: 'Domestic US payroll',
};

function initialInputs(mode: Mode, opponent: Variant) {
  return {
    workers: mode === 'payroll' ? (opponent === 'oyster' ? '50' : '100') : opponent === 'review' && mode === 'eor' ? '3' : mode === 'contractors' ? (opponent === 'oyster' ? '50' : '25') : '10',
    entities: opponent === 'oyster' ? '2' : '1',
    compensation: mode === 'eor' ? '3000' : '1000',
    contribution: '', benefits: '', additions: '', fx: '', implementation: '', quote: '',
    plan: opponent === 'multiplier' ? 'core-monthly' : 'all',
    oysterUsd: true, processing: false,
  };
}

function contractDescription(rate: WorkforceRate) {
  if (rate.status === 'quote') return 'Entered quote';
  if (rate.contract === 'annual') return 'Annual contract, monthly equivalent';
  const pricing = rate.status === 'starting' ? 'Starting rate' : 'Published rate';
  return rate.contract === 'monthly' ? `${pricing}, monthly contract` : `${pricing}, confirm billing terms`;
}

function ServiceInputs({ mode, opponent }: { mode: Mode; opponent: Variant }) {
  const [input, setInput] = useState(() => initialInputs(mode, opponent));
  const field = (key: 'workers' | 'entities' | 'compensation' | 'contribution' | 'benefits' | 'additions' | 'fx' | 'implementation' | 'quote', label: string, kind: 'money' | 'count' | 'percent' = 'money') => (
    <CalculatorNumberField label={label} value={input[key]} onChange={value => setInput(previous => ({ ...previous, [key]: value }))}
      min={kind === 'count' ? 1 : 0} max={kind === 'percent' ? 100 : 1_000_000} step={kind === 'count' ? '1' : '.01'} prefix={kind === 'money' ? '$' : undefined} unit={kind === 'percent' ? '%' : undefined} />
  );
  const domestic = mode === 'domestic';
  const eor = mode === 'eor';
  const payroll = mode === 'payroll';
  const contractor = !eor && !payroll && !domestic;
  const oysterPayroll = payroll && (opponent === 'oyster' || opponent === 'alternatives');
  const workers = employeeCount(input.workers);
  const entities = payroll ? employeeCount(input.entities) : 1;
  const omittedEmployment = eor && [input.contribution, input.benefits, input.additions, input.implementation].some(value => !value);
  const percent = input.contribution ? amountInCents(input.contribution) : 0;
  const compensation = payroll || domestic ? 0 : amountInCents(input.compensation);
  const benefits = input.benefits ? amountInCents(input.benefits) : 0;
  const additions = input.additions ? amountInCents(input.additions) : 0;
  const fx = input.fx ? amountInCents(input.fx) : 0;
  const implementation = input.implementation ? amountInCents(input.implementation) : 0;
  const quote = input.quote ? amountInCents(input.quote) : 0;
  const valid = workers !== null && entities !== null && compensation !== null && percent !== null && percent <= 10_000 &&
    benefits !== null && additions !== null && fx !== null && implementation !== null && quote !== null;
  const expenses = valid && eor ? employmentExpenses(workers, compensation, percent / 100, benefits) : undefined;
  const compensationTotal = valid && contractor ? workers * compensation : 0;
  const common = expenses ? expenses.salaries + expenses.contributions + expenses.benefits : compensationTotal;
  const alternatives = domestic || opponent === 'review' ? [] : opponent === 'alternatives'
    ? (['remote', 'oyster', 'multiplier'] as const).flatMap(id => workforceRates[id][mode]).filter(rate => rate.status !== 'quote')
    : workforceRates[opponent][mode];
  const applicable = eor && input.plan !== 'all' ? alternatives.filter(rate => rate.id === input.plan) : alternatives;
  const gustoDomestic: WorkforceRate[] = valid && domestic && opponent === 'alternatives' ? gustoPayroll.map(plan => ({
    ...workforceRates.deel.usCore, id: `gusto-${plan.name}`, label: `Gusto ${plan.name}`,
    cents: null, source: 'gustoPricing',
  })) : [];
  const rates = [...(domestic ? [workforceRates.deel.usCore, ...gustoDomestic] : workforceRates.deel[mode]), ...applicable];
  const costs = valid ? rates.flatMap(rate => {
    const estimate = workforceEstimate({
      rate, workers: rate.source === 'gustoPricing' ? 1 : workers, entities, oysterUsd: input.oysterUsd, oysterPayments: input.processing, expenses: common,
      additions: additions + fx, implementation, quote: rate.source === 'gustoPricing'
        ? payrollMonthly(gustoPayroll.find(plan => rate.id === `gusto-${plan.name}`)!, workers)
        : input.quote ? quote : undefined,
    });
    return estimate ? [{ rate, estimate }] : [];
  }) : [];
  const max = Math.max(1, ...costs.map(({ estimate }) => estimate.annualSubscription));
  const difference = costs.length === 2 ? costs[0].estimate.annualSubscription - costs[1].estimate.annualSubscription : null;

  return <CalculatorLayout>
    <div className="finance-input-panel">
      <div className="finance-fields">
        {field('workers', contractor ? 'Billable contractors' : 'Employees', 'count')}
        {payroll && field('entities', 'Employing entities', 'count')}
        {!payroll && !domestic && field('compensation', eor ? 'Gross monthly salary per employee' : 'Monthly compensation per contractor')}
        {eor && alternatives.length > 1 && opponent !== 'alternatives' && <label className="finance-field">Compare Deel with
          <select value={input.plan} onChange={event => setInput(previous => ({ ...previous, plan: event.target.value }))}>
            <option value="all">{opponent === 'multiplier' ? 'All published Multiplier EOR plans' : 'Both Remote contract options'}</option>
            {alternatives.map(rate => <option key={rate.id} value={rate.id}>{rate.label}</option>)}
          </select>
        </label>}
        {eor && input.plan === 'enterprise' && field('quote', 'Enterprise monthly quote per employee (optional)')}
        {eor && field('contribution', 'Employer contribution (optional)', 'percent')}
        {eor && field('benefits', 'Monthly benefits per employee (optional)')}
        {field('additions', contractor ? 'Monthly transaction charges (optional)' : payroll ? 'Additional monthly processing and provider charges (optional)' : 'Additional monthly provider charges (optional)')}
        {contractor ? field('fx', 'Monthly foreign exchange costs (optional)') : field('implementation', 'Additional one-time implementation (optional)')}
      </div>
      {oysterPayroll && <>
        <label className="finance-field">Oyster billing schedule
          <select value={input.oysterUsd ? 'usd' : 'other'} onChange={event => setInput(previous => ({ ...previous, oysterUsd: event.target.value === 'usd' }))}>
            <option value="usd">USD payroll schedule</option>
            <option value="other">Other billing schedule</option>
          </select>
        </label>
        {input.oysterUsd && <label><input type="checkbox" checked={input.processing} onChange={event => setInput(previous => ({ ...previous, processing: event.target.checked }))} /> Include Oyster’s optional USD payment processing</label>}
      </>}
      <button type="button" className="finance-utility-button" onClick={() => setInput(initialInputs(mode, opponent))}>Reset</button>
    </div>
    <div className="finance-results-panel" aria-live="polite">
      {!valid ? <p>Enter positive whole counts, amounts from $0 to $1,000,000, and a contribution rate from 0% to 100%.</p> : <>
        {expenses && <p>Monthly gross salaries: <strong>{price(expenses.salaries)}</strong>. Entered employer contributions: {price(expenses.contributions)}. Entered benefits: {price(expenses.benefits)}.</p>}
        {contractor && <p>Total monthly contractor compensation: <strong>{price(compensationTotal)}</strong>. Unentered transaction and exchange-rate costs are excluded.</p>}
        {omittedEmployment && <p>Incomplete employment estimate. Unentered contributions, benefits, provider charges or setup costs are excluded.</p>}
        {eor && !omittedEmployment && <p>Hypothetical estimate based on your employment assumptions. Confirm country-specific obligations and fees.</p>}
        {payroll && <p>Unquoted charges are outstanding. The Deel figure models its published per-worker rate and any amounts you enter.</p>}
        {oysterPayroll && !input.oysterUsd && <p>Request an Oyster quote for the selected billing schedule. The USD formula only applies to USD-billed entities.</p>}
        {(opponent === 'multiplier' || opponent === 'alternatives') && <p>Multiplier’s mandatory compliance add-ons, country adjustments and applicable setup charges may change these estimates.</p>}
        {mode === 'cor' && <p><a href={workforceSources.deelContractors}>Deel advertises from $325 per hire</a>. Its recurring billing interval is unconfirmed, so this calculator excludes Deel from recurring Contractor of Record estimates.</p>}
        {domestic && <p>Compare what each domestic payroll plan includes. Gusto Simple is intended for single-state teams.</p>}
        {eor && input.plan === 'enterprise' && !input.quote && <p>Enter a Multiplier Enterprise quote to include it in the comparison.</p>}
        <div className={`${styles.costTable} ${styles.workforceCosts}`} role="region" aria-label="Workforce cost estimates" tabIndex={0}>
          <table className={styles.table}>
            <caption>Workforce cost estimates (USD)</caption>
            <thead><tr><th scope="col">Plan and contract</th><th scope="col">Monthly service fees</th><th scope="col">Monthly modeled total</th><th scope="col">One-time fees</th><th scope="col">First-year modeled total</th></tr></thead>
            <tbody>{costs.map(({ rate, estimate }) => <tr key={rate.id}>
              <th scope="row"><a href={workforceSources[rate.source]}>{rate.label}</a><br />{contractDescription(rate)}</th>
              <td>{price(estimate.service)}
                {rate.id === 'oyster-payroll' && <><br />{price(estimate.workerFee)} workers + {price(estimate.entityFee)} entities
                  {estimate.paymentFee > 0 && <> + {price(estimate.paymentFee)} payments</>}</>}
              </td>
              <td>{price(estimate.monthly)}</td><td>{price(estimate.setup)}</td><td>{price(estimate.firstYear)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <figure className={chartStyles.costChart}>
          <figcaption>12 months of modeled service fees</figcaption>
          <ComparisonCostBars maximum={max} rows={costs.map(({ rate, estimate }, position) => ({ label: rate.label, total: estimate.annualSubscription, position: position % 3 }))} />
        </figure>
        {contractor && difference !== null && <p>Annualized service-fee difference (Deel minus the other plan): <strong>{price(difference)}</strong>, before additional charges.</p>}
        {eor && opponent === 'multiplier' && workers !== null && <p>Multiplier Growth costs {price(((workforceRates.multiplier.eor[2].cents ?? 0) - (workforceRates.multiplier.eor[0].cents ?? 0)) * workers)} more per month than Core under the same contract length.</p>}
        <p>A monthly equivalent on an annual contract does not indicate monthly billing or cancellation rights. Confirm payment schedules and eligibility with the provider.</p>
      </>}
    </div>
  </CalculatorLayout>;
}

export function InternationalWorkforceCalculator({ opponent }: { opponent: Variant }) {
  const [mode, setMode] = useState<Mode>(opponent === 'oyster' ? 'payroll' : 'eor');
  const services: Mode[] = opponent === 'alternatives' || opponent === 'review'
    ? ['eor', 'contractors', 'payroll', 'domestic']
    : (['eor', 'contractors', 'cor', 'payroll'] as const).filter(service => workforceRates[opponent][service].length > 0);
  return <section id="workforce-cost" aria-labelledby="workforce-cost-title">
    <h2 id="workforce-cost-title">International workforce cost calculator</h2>
    <div className={styles.tool}>
      <label className="finance-field">Service to estimate
        <select value={mode} onChange={event => setMode(event.target.value as Mode)}>
          {services.map(service => <option key={service} value={service}>{serviceNames[service]}</option>)}
        </select>
      </label>
      <ServiceInputs key={mode} mode={mode} opponent={opponent} />
    </div>
  </section>;
}
