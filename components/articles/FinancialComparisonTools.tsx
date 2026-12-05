'use client';

import { useState, type ReactNode } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import { comparisonDollars, type BusinessCostInputs, type ComparisonEstimator, type GoldBilling, type ProviderPair, type RetirementMatchInputs, type TradingContractInputs } from '@/lib/financial-comparison';
import { annualSubscriptionCost, evaluateComparisonEstimate, businessSoftwareCost, compareRetirementMatch, compareTradingContracts, compareMembership, comparisonInvestmentFees, projectComparisonSavings, validComparisonValue } from '@/lib/financial-comparison-calculations';
import styles from './FinancialComparison.module.css';

type Assumptions = Record<string, string>;
type Rate = { name: string; apy: number; alternateApy?: number };
type Membership = { name: string; provider: 0 | 1; apy: number | null; cap: number; fee: number };
const usd = (value: number) => comparisonDollars.format(value);

function useAssumptions(initial: Assumptions) {
  const [inputs, setInputs] = useState(initial);
  const [values, setValues] = useState(initial);
  function field(name: string, label: string, options: { prefix?: string; unit?: string; min?: number; max?: number; step?: string } = {}) {
    return <CalculatorNumberField key={name} label={label} value={inputs[name]} step=".01" {...options}
      onChange={value => setInputs(previous => ({ ...previous, [name]: value }))} />;
  }
  return { inputs, field, value: (key: string) => values[key], number: (key: string) => values[key].trim() === '' ? NaN : Number(values[key]),
    pending: inputs !== values, calculate: () => setValues(inputs),
    set: (changes: Assumptions) => setInputs(previous => ({ ...previous, ...changes })),
    reset: () => { setInputs(initial); setValues(initial); },
  };
}

function Tool({ title, assumptions, fields, children }: {
  title: string; assumptions: ReturnType<typeof useAssumptions>; fields: ReactNode; children: ReactNode;
}) {
  return <div className={styles.tool}>
    <h3>{title}</h3>
    <CalculatorLayout>
      <form className="finance-input-panel" noValidate onSubmit={event => { event.preventDefault(); assumptions.calculate(); }}>
        {fields}
        <div className="calculator-form-actions">
          <button type="submit" className="primary-button">Calculate comparison</button>
          <button type="button" className="calculator-reset" onClick={assumptions.reset}>Reset</button>
        </div>
      </form>
      <div className="finance-results-panel">
        {assumptions.pending && <p className="calculator-status" role="status">Inputs changed. Calculate to update results.</p>}
        {children}
      </div>
    </CalculatorLayout>
  </div>;
}

function ResultRows({ rows }: { rows: Array<[string, string]> }) {
  return <dl className="finance-breakdown">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function Invalid() {
  return <p role="status">Enter valid amounts and percentages. Rates must be between 0% and 100%, and duration must be a whole number from 1 to 50 years.</p>;
}

export function SavingsComparisonCalculator({ providers, membership }: { providers: ProviderPair<Rate>; membership?: Membership }) {
  const [a, b] = providers;
  const assumptions = useAssumptions({
    principal: '25000', years: '1', contribution: '0', apyA: String(a.apy), apyB: String(b.apy), feeA: '0', feeB: '0', eligibilityA: 'standard', eligibilityB: 'standard', mode: '0',
    tierApy: membership?.apy?.toString() ?? '', cap: String(membership?.cap ?? 0), membershipFee: String(membership?.fee ?? 0),
  });
  const num = assumptions.number;
  const advanced = assumptions.inputs.mode === '1';
  const base = { principal: num('principal'), years: num('years'), contribution: num('contribution') };
  const tierEnabled = membership && assumptions.number('mode') === 1;
  const results = providers.map((_, index) => {
    const side = index === 0 ? 'A' : 'B';
    const tier = tierEnabled && membership.provider === index ? { apy: num('tierApy'), cap: num('cap') } : undefined;
    const monthlyFee = num(`fee${side}`);
    const membershipFee = tier ? num('membershipFee') : 0;
    if (!validComparisonValue(monthlyFee) || !validComparisonValue(membershipFee)) return null;
    return projectComparisonSavings({ ...base, apy: num(`apy${side}`), monthlyFee: monthlyFee + membershipFee, tier });
  });
  const [left, right] = results;
  const difference = left && right ? right.net - left.net : 0;
  const max = left && right ? Math.max(left.balance, right.balance, 1) : 1;
  const { field } = assumptions;
  const amount = { prefix: '$' };
  const percent = { unit: '%', max: 100 };
  return <Tool title="How much could your savings earn?" assumptions={assumptions} fields={<>
    <div className="finance-fields">
      {field('principal', 'Starting balance', amount)}
      {field('years', 'Duration in years', { step: '1', max: 50 })}
      {field('contribution', 'Monthly contribution', amount)}
      {providers.map(({ name, apy, alternateApy }, index) => {
        if (alternateApy === undefined) return null;
        const side = index === 0 ? 'A' : 'B';
        const key = `eligibility${side}`;
        return <label className="finance-field" key={name}>{name} savings rate eligibility
          <select value={assumptions.inputs[key]} onChange={event => assumptions.set({ [key]: event.target.value, [`apy${side}`]: String(event.target.value === 'standard' ? apy : alternateApy) })}>
            <option value="standard">Qualifying rate</option><option value="alternate">Without qualifying activity</option>
          </select>
        </label>;
      })}
      {field('apyA', `${a.name} APY`, percent)}{field('apyB', `${b.name} APY`, percent)}
      {field('feeA', `${a.name} other monthly fees`, amount)}{field('feeB', `${b.name} other monthly fees`, amount)}
    </div>
    {membership && <>
      <label className="finance-field">Rate model<select value={advanced ? 'tier' : 'standard'} onChange={event => assumptions.set({ mode: event.target.value === 'tier' ? '1' : '0' })}>
        <option value="standard">Standard rates</option><option value="tier">{membership.name} paid rate tier</option>
      </select></label>
      {advanced && <div className="finance-fields">
        {field('tierApy', 'Enhanced APY', percent)}{field('cap', 'Enhanced balance cap', amount)}{field('membershipFee', 'Monthly membership fee', amount)}
      </div>}
    </>}
    <p className={styles.note}>{advanced && membership?.apy === null && 'Enter the enhanced APY shown in your account terms. ' }APYs are held constant. Contributions arrive at month-end. Fees are paid separately from the savings balance. Taxes and temporary promotions are excluded.</p>
  </>}>
    {left && right ? <>
      <p className={styles.resultHeadline} role="status">{Math.abs(difference) < .005 ? 'Same modeled net benefit' : `${difference > 0 ? b.name : a.name} leads by ${usd(Math.abs(difference))}`}</p>
      <div className={styles.resultPair}>{providers.map((provider, index) => {
        const result = index === 0 ? left : right;
        return <div key={provider.name}><h4>{provider.name}</h4><ResultRows rows={[
          ['Interest earned', usd(result.interest)], ['Ending balance', usd(result.balance)],
          ['Total modeled fees', usd(result.fees)], ['Net benefit after fees', usd(result.net)],
        ]} /></div>;
      })}</div>
      <h4>Year-by-year balance</h4>
      <div className={styles.chartKey} aria-hidden="true"><span>{a.name}</span><span>{b.name}</span></div>
      <div className={styles.growthChart} aria-hidden="true">
        {left.growth.slice(1).map(({ year, balance }, index) => <div className={styles.growthRow} key={year}>
          <span>Yr {year}</span><div><i style={{ width: `${balance / max * 100}%` }} /><i style={{ width: `${right.growth[index + 1].balance / max * 100}%` }} /></div>
        </div>)}
      </div>
      <details className={styles.dataTable}><summary>View yearly balance table</summary>
        <table className={styles.table}>
          <caption>Projected account balances before external fees</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">{a.name}</th><th scope="col">{b.name}</th></tr></thead>
          <tbody>{left.growth.map(({ year, balance }, index) => <tr key={year}><th scope="row">{year}</th><td>{usd(balance)}</td><td>{usd(right.growth[index].balance)}</td></tr>)}</tbody>
        </table>
      </details>
    </> : <Invalid />}
  </Tool>;
}

export function MembershipBreakEvenCalculator({ providers, membership }: { providers: ProviderPair<Rate>; membership: Membership }) {
  const base = providers[membership.provider];
  const other = providers[1 - membership.provider];
  const assumptions = useAssumptions({ balance: '20000', base: String(base.apy), other: String(other.apy), apy: membership.apy?.toString() ?? '', cap: String(membership.cap), fee: String(membership.fee) });
  const { field, number: num } = assumptions;
  const result = compareMembership(num('balance'), num('base'), num('other'), { apy: num('apy'), cap: num('cap') }, num('fee'));
  const breakEven = (value: number | null) => value === null ? 'No break-even at these rates' : usd(value);
  return <Tool title={`${membership.name} savings break-even`} assumptions={assumptions} fields={<>
    <div className="finance-fields">
      {field('balance', 'Starting balance', { prefix: '$' })}{field('fee', 'Monthly subscription', { prefix: '$' })}
      {field('apy', 'Enhanced APY', { unit: '%', max: 100 })}{field('cap', 'Enhanced balance cap', { prefix: '$' })}
      {field('base', `${base.name} ordinary APY`, { unit: '%', max: 100 })}{field('other', `${other.name} ordinary APY`, { unit: '%', max: 100 })}
    </div>
    <p className={styles.note}>This one-year estimate applies each rate to the starting balance. It excludes balance changes, taxes and other membership benefits. A break-even figure is the first starting balance where the paid option matches the alternative.</p>
  </>}>
    {result ? <><p className={styles.resultHeadline} role="status">{usd(result.net)} net annual interest</p><ResultRows rows={[
      ['Gross interest', usd(result.gross)], ['Annual membership fee', usd(result.fee)], [`${base.name} ordinary interest`, usd(result.base)],
      [`${other.name} ordinary interest`, usd(result.other)], [`Break-even vs. ${base.name}`, breakEven(result.baseBreakEven)], [`Break-even vs. ${other.name}`, breakEven(result.otherBreakEven)],
    ]} /></> : assumptions.value('apy') === '' ? <p role="status">Enter the enhanced APY from your account terms to calculate the break-even balance.</p> : <Invalid />}
  </Tool>;
}

export function InvestmentFeeComparison({ providers }: { providers: ProviderPair<{ name: string; fee: number }> }) {
  const assumptions = useAssumptions({ balance: '10000', years: '1', feeA: String(providers[0].fee), feeB: String(providers[1].fee), fundA: '0', fundB: '0' });
  const { field, number: num } = assumptions;
  const [a, b] = ['A', 'B'].map(side => comparisonInvestmentFees(num('balance'), num(`fee${side}`), num(`fund${side}`), num('years')));
  return <Tool title="Compare automated investment costs" assumptions={assumptions} fields={<>
    <div className="finance-fields">
      {field('balance', 'Average annual investment balance', { prefix: '$' })}{field('years', 'Duration in years', { step: '1', max: 50 })}
      {providers.map(({ name }, index) => {
        const side = index === 0 ? 'A' : 'B';
        return [field(`fee${side}`, `${name} annual advisory fee`, { unit: '%', max: 100 }), field(`fund${side}`, `${name} fund expense ratio`, { unit: '%', max: 100 })];
      })}
    </div>
    <p className={styles.note}>The estimate holds your balance constant. Enter fund expenses if you know them. Trading charges and taxes are excluded.</p>
  </>}>
    {a && b ? <><p className={styles.resultHeadline} role="status">{usd(Math.abs(a.annualCost - b.annualCost))} difference per year</p>
      <div className={styles.resultPair}>{providers.map((provider, index) => {
        const result = index === 0 ? a : b;
        return <div key={provider.name}><h4>{provider.name}</h4><ResultRows rows={[
          ['Annual advisory fee', usd(result.advisoryCost)], ['Annual fund expenses', usd(result.fundCost)], ['Annual total', usd(result.annualCost)], ['Cost over selected duration', usd(result.totalCost)],
        ]} /></div>;
      })}</div></> : <Invalid />}
  </Tool>;
}

function BillingSelect({ assumptions, billing }: { assumptions: ReturnType<typeof useAssumptions>; billing: GoldBilling }) {
  return <label className="finance-field">Gold billing
    <select value={assumptions.inputs.billing} onChange={event => assumptions.set({ billing: event.target.value })}>
      <option value="annual">Annual ({usd(billing.annualCents / 100)}/year)</option>
      <option value="monthly">Monthly ({usd(billing.monthlyCents / 100)}/month)</option>
    </select>
  </label>;
}

function centsInput(value: number) {
  const cents = Math.round(value * 100);
  return Math.abs(value * 100 - cents) < 0.000001 ? cents : NaN;
}

const showCents = (amount: number) => usd(amount / 100);

function CurrencyBars({ rows, label }: { rows: [string, number][]; label: string }) {
  const max = Math.max(1, ...rows.map(([, amount]) => amount));
  return <ul className={styles.currencyBars} aria-label={label}>{rows.map(([name, amount]) =>
    <li key={name}><span>{name}</span><strong>{showCents(amount)}</strong>
      <span className={styles.barTrack} aria-hidden="true"><i style={{ width: `${amount / max * 100}%` }} /></span>
    </li>,
  )}</ul>;
}

export function TradingContractFeeComparison({ config }: { config: TradingContractInputs }) {
  const assumptions = useAssumptions({ contracts: '500', billing: 'annual', other: '0' });
  const { field, number: num, value } = assumptions;
  const plan = value('billing') === 'monthly' ? 'monthly' : 'annual';
  const [first, standard] = config.providers;
  const result = compareTradingContracts(num('contracts'), config.standardFeesCents, config.goldFeeCents,
    annualSubscriptionCost(config.billing, plan), centsInput(num('other')));
  return <Tool title="Annual index options fee comparison" assumptions={assumptions} fields={<>
    {field('contracts', 'Annual executed retail index option contracts', { max: 10_000_000, step: '1' })}
    <BillingSelect assumptions={assumptions} billing={config.billing} />
    <details className={styles.dataTable}><summary>Optional costs</summary>
      {field('other', 'Your additional annual cost estimate', { prefix: '$' })}
      <p className={styles.note}>Shown separately. This amount does not affect the fee comparison or break-even estimate.</p>
    </details>
    <p className={styles.note}>Count executions, so buying and later selling one contract generally counts as two. Use your existing or hypothetical volume. Broker charges exclude exchange and regulatory fees, spreads, execution costs, taxes and investment losses.</p>
  </>}>
    {result ? <>
      <p className={styles.resultHeadline} role="status">{result.savings >= 0
        ? `Gold costs ${showCents(result.savings)} less than ${standard} standard`
        : `Gold costs ${showCents(-result.savings)} more than ${standard} standard`}</p>
      <CurrencyBars label="Estimated broker contract charges plus membership" rows={[
        [`${first} standard`, result.firstCost], [`${standard} standard`, result.standardCost], [`${standard} Gold`, result.goldCost],
      ]} />
      <ResultRows rows={[
        ['Annual membership included for Gold', showCents(result.membershipCents)],
        ['Break-even executions', result.breakEven === null ? 'Unavailable at these prices' : result.breakEven.toLocaleString('en-US')],
        ['Additional costs entered separately', showCents(result.extraCents)],
      ]} />
      <p className={styles.note}>This compares fees at the volume you entered. Options involve substantial risk.</p>
    </> : <p role="status">Enter a whole number of contracts from 0 to 10,000,000 and an additional cost from $0 to $1,000,000, with up to two decimal places.</p>}
  </Tool>;
}

export function RetirementMatchComparison({ config }: { config: RetirementMatchInputs }) {
  const assumptions = useAssumptions({ contribution: '5000', billing: 'annual', year: String(config.taxYear) });
  const { field, number: num, value } = assumptions;
  const plan = value('billing') === 'monthly' ? 'monthly' : 'annual';
  const year = num('year');
  const result = Number.isInteger(year) && year >= 2000 && year <= 2100 && compareRetirementMatch(
    centsInput(num('contribution')), config.standardBasisPoints, config.goldBasisPoints, annualSubscriptionCost(config.billing, plan));
  return <Tool title="Does the enhanced IRA match offset Gold membership?" assumptions={assumptions} fields={<>
    {field('contribution', 'Eligible annual IRA contribution', { prefix: '$' })}
    {field('year', 'Tax year', { max: 2100, step: '1' })}
    <BillingSelect assumptions={assumptions} billing={config.billing} />
    <p className={styles.note}>The tax year identifies the illustration. Verify your eligibility and annual contribution limit under current <a href={config.irsUrl}>IRS rules</a>. The tool does not apply unverified contribution limits or determine eligibility.</p>
  </>}>
    {result ? <>
      <p className={styles.resultHeadline} role="status">{showCents(result.additionalNet)} additional net benefit vs. standard</p>
      <CurrencyBars label="Illustrative gross IRA matches" rows={[
        [`${config.provider} standard`, result.standardMatch], [`${config.provider} Gold`, result.goldMatch],
      ]} />
      <ResultRows rows={[
        ['Tax year', String(year)], ['Annual membership paid separately', showCents(result.membershipCents)],
        ['Gold match after membership cost', showCents(result.goldNet)],
        ['Eligible contributions to break even', result.breakEven === null ? 'Unavailable at these rates' : showCents(result.breakEven)],
      ]} />
      <p className={styles.note}>The supplied terms require holding Gold for at least one year after the first enhanced match and retaining qualifying funds for at least five years to avoid potential match removal fees. Managed IRA contributions are excluded from the supplied match terms.</p>
    </> : <p role="status">Enter a nonnegative contribution up to $1,000,000, with up to two decimal places, and a whole-number tax year from 2000 to 2100.</p>}
  </Tool>;
}

function SelectField({ label, name, assumptions, options }: {
  label: string; name: string; assumptions: ReturnType<typeof useAssumptions>; options: { id: string; label: string }[];
}) {
  return <label className="finance-field">{label}
    <select value={assumptions.inputs[name]} onChange={event => assumptions.set({ [name]: event.target.value })}>
      {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
    </select>
  </label>;
}

const transactionDefaults = (index: number, first = false) => ({
  [`amount${index}`]: first ? '2500' : '0',
  [`count${index}`]: first ? '24' : '0',
  [`method0-${index}`]: 'ach',
  [`method1-${index}`]: 'ach',
});

export function BusinessSoftwareCostComparison({ providers }: { providers: BusinessCostInputs }) {
  const assumptions = useAssumptions({
    groups: '1', mode: 'simple', billing: 'annual', ...transactionDefaults(0, true),
    plan0: providers[0].defaultPlan, plan1: providers[1].defaultPlan, extra0: '0', extra1: '0', discount0: '0', discount1: '0',
  });
  const { field, inputs, value, number: num } = assumptions;
  const advanced = inputs.mode === 'advanced';
  const count = advanced ? Number(inputs.groups) : 1;
  const billing = value('billing') === 'monthly' ? 'monthly' : 'annual';
  const modeledGroups = value('mode') === 'advanced' ? num('groups') : 1;
  const results = providers.map((provider, side) => businessSoftwareCost({
    plan: provider.plans.find(plan => plan.id === value(`plan${side}`)), billing,
    groups: Array.from({ length: modeledGroups }, (_, index) => ({
      amountCents: centsInput(num(`amount${index}`)), count: num(`count${index}`),
      method: provider.methods.find(method => method.id === value(`method${side}-${index}`)),
    })),
    additionalCents: centsInput(num(`extra${side}`)), firstYearDiscountCents: centsInput(num(`discount${side}`)),
  }));
  const [first, second] = results;
  return <Tool title="Compare annual software and payment costs" assumptions={assumptions} fields={<>
    <div className="finance-fields">
      {providers.map((provider, index) => <SelectField key={provider.name} label={`${provider.name} plan`} name={`plan${index}`} assumptions={assumptions}
        options={provider.plans.map(plan => ({ id: plan.id, label: plan.name }))} />)}
      <SelectField label="Subscription billing" name="billing" assumptions={assumptions} options={[{ id: 'annual', label: 'Annual' }, { id: 'monthly', label: 'Monthly' }]} />
      <SelectField label="Payment model" name="mode" assumptions={assumptions} options={[{ id: 'simple', label: 'One typical payment' }, { id: 'advanced', label: 'Grouped payments' }]} />
    </div>
    {Array.from({ length: count }, (_, index) => <fieldset className={styles.paymentGroup} key={index}>
      <legend>{advanced ? `Payment group ${index + 1}` : 'Typical payment'}</legend>
      <div className="finance-fields">
        {field(`amount${index}`, 'Individual payment amount', { prefix: '$' })}
        {field(`count${index}`, 'Number of payments per year', { step: '1', max: 100_000 })}
        {providers.map((provider, side) => <SelectField key={provider.name} label={`${provider.name} payment method`} name={`method${side}-${index}`} assumptions={assumptions} options={provider.methods} />)}
      </div>
    </fieldset>)}
    {advanced && <div className="calculator-form-actions">
      <button type="button" className="calculator-reset" disabled={count >= 10} onClick={() => assumptions.set({ groups: String(count + 1), ...transactionDefaults(count) })}>Add payment group</button>
      {count > 1 && <button type="button" className="calculator-reset" onClick={() => assumptions.set({ groups: String(count - 1) })}>Remove last group</button>}
    </div>}
    <details className={styles.dataTable}><summary>Additional costs and first-year discounts</summary>
      <div className="finance-fields">{providers.map((provider, index) => [
        field(`extra${index}`, `${provider.name} additional annual expenses`, { prefix: '$' }),
        field(`discount${index}`, `${provider.name} first-year subscription discount`, { prefix: '$' }),
      ])}</div>
    </details>
    <p className={styles.note}>This model uses supplied standard US pricing. Check the current checkout and renewal price. It rounds each payment fee to the nearest cent using half-up rounding and applies any cap per payment. Confirm the processor’s actual rounding. Separately selected payment methods can represent different payment scenarios.</p>
  </>}>
    {first && second ? <>
      <p className={styles.resultHeadline} role="status">{first.total === second.total ? 'Same modeled annual cost'
        : `${providers[first.total < second.total ? 0 : 1].name} saves ${showCents(Math.abs(first.total - second.total))} in the modeled year`}</p>
      <p className={styles.note}>Modeled revenue from payments: {showCents(first.collected)}</p>
      <div className={`${styles.chartKey} ${styles.costKey}`} aria-hidden="true"><span>Subscription</span><span>Processing</span><span>Additional costs</span></div>
      <ul className={styles.currencyBars} aria-label="Stacked cost chart">
        {[first, second].map((result, index) => {
          const max = Math.max(first.total, second.total, 1);
          return <li key={providers[index].name}><span>{providers[index].name}</span><strong>{showCents(result.total)}</strong>
            <span className={`${styles.barTrack} ${styles.stackedBar}`} aria-hidden="true">
              {[result.subscription, result.processing, result.additionalCents].map((amount, slot) => <i key={slot} style={{ width: `${amount / max * 100}%` }} />)}
            </span>
          </li>;
        })}
      </ul>
      <div className={styles.costTable} role="region" tabIndex={0} aria-label="Annual software cost breakdown">
        <table className={styles.table}>
          <caption>Modeled annual costs by provider</caption>
          <thead><tr><th scope="col">Cost</th>{providers.map(provider => <th key={provider.name} scope="col">{provider.name}</th>)}</tr></thead>
          <tbody>{([
            ['Subscription', first.subscription, second.subscription],
            ['Processing', first.processing, second.processing],
            ['Additional costs', first.additionalCents, second.additionalCents],
            ['Combined cost', first.total, second.total],
            ['Renewal subscription', first.renewalSubscription, second.renewalSubscription],
            ['Total at renewal', first.renewalTotal, second.renewalTotal],
          ] as const).map(([label, a, b]) => <tr key={label}><th scope="row">{label}</th><td>{showCents(a)}</td><td>{showCents(b)}</td></tr>)}
          {first.effectiveRate !== null && second.effectiveRate !== null && <tr><th scope="row">Cost as % of collections</th><td>{first.effectiveRate.toFixed(2)}%</td><td>{second.effectiveRate.toFixed(2)}%</td></tr>}
          </tbody>
        </table>
      </div>
    </> : <p role="status">Check that all amounts are nonnegative with up to two decimal places, counts are whole numbers up to 100,000, and discounts do not exceed the annual subscription.</p>}
  </Tool>;
}

export function ScenarioComparisonCalculator({ config }: { config: ComparisonEstimator }) {
  const assumptions = useAssumptions(Object.fromEntries(config.fields.map(field => [field.id, field.initial?.toString() ?? ''])));
  const values = Object.fromEntries(config.fields.map(({ id, unit, max, min = 0 }) => {
    const value = assumptions.number(id);
    const limit = max ?? (unit === 'percent' ? 100 : unit === 'count' ? 100_000 : 100_000_000);
    return [id, validComparisonValue(value, limit) && value >= min && (unit !== 'count' || Number.isInteger(value)) ? value : NaN];
  }));
  const invalid = config.fields.some(field => assumptions.value(field.id) !== '' && !Number.isFinite(values[field.id]));
  const warnings = (config.checks ?? []).filter(check => {
    const limit = typeof check.limit === 'number' ? check.limit : values[check.limit];
    return (!check.when || values[check.when.field] === check.when.equals) && values[check.required] > limit;
  });
  const format = (amount: number, unit: string | undefined) => unit === 'percent' ? `${amount.toFixed(2)}%` : unit === 'months' ? `${amount.toFixed(1)} months` : unit === 'count' ? amount.toLocaleString('en-US') : usd(amount);
  return <Tool title={config.title} assumptions={assumptions} fields={<>
    <div className="finance-fields">
      {config.fields.map(({ id, label, unit, min, max, presets }) => <div key={id}>
        {presets && <label className="finance-field">{label} preset
          <select value={presets.some(preset => String(preset.value) === assumptions.inputs[id]) ? assumptions.inputs[id] : ''}
            onChange={event => assumptions.set({ [id]: event.target.value })}>
            <option value="">Enter your own amount</option>
            {presets.map(preset => <option key={preset.label} value={preset.value}>{preset.label}</option>)}
          </select>
        </label>}
        {assumptions.field(id, label, {
          ...(unit === 'usd' && { prefix: '$' }), ...(unit === 'percent' && { unit: '%' }), ...(unit === 'count' && { step: '1' }), min, max,
        })}
      </div>)}
    </div>
    <p className={styles.note}>{config.note}</p>
  </>}>
    <h4>Modeled results</h4>
    <div aria-live="polite">
      {warnings.length > 0 && <ul>{warnings.map(({ message }) => <li key={message}>{message}</li>)}</ul>}
      {invalid ? <p>Check the allowed amounts. Enter whole numbers for counts.</p> : <ResultRows rows={config.outputs.map(output => {
        const amount = evaluateComparisonEstimate(output.expression, values);
        return [output.label, amount === null ? 'Amount or quote required, or result does not apply' : format(amount, output.unit)];
      })} />}
    </div>
  </Tool>;
}
