'use client';

import { useState } from 'react';
import { CalculatorLayout, CalculatorNumberField, PaymentSummary } from '@/components/calculators/CalculatorDesign';
import { calculateHouseholdBudget, calculateRetirementBudget, expenseFields, householdExpenseFields, incomeFields, maxMonthlyAmount, redistributeBudgetAmount, type BudgetField, type HousingStatus } from '@/lib/retirement-budget';
import type { BudgetScenario } from '@/lib/retirement-guide-types';
import { useRetirementBudgetPreset } from './RetirementBudgetPresets';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const incomeKeys = incomeFields.map(([key]) => key);
type FormField = BudgetField | 'monthlyIncome' | 'childcare' | 'debtPayments';
const livingKeys = ['otherExpenses', 'utilities', 'groceries', 'transportation', 'entertainment'] as const;

function scenarioFields(scenario?: BudgetScenario, household = false) {
  const socialSecurity = scenario?.monthlyIncome ?? 3300;
  const answers: Record<FormField, string> = {
    monthlyIncome: String(scenario?.monthlyIncome ?? 0), childcare: '0', debtPayments: '0',
    socialSecurity: String(Math.max(0, socialSecurity - 1500)), pension: '600', withdrawals: '900', otherIncome: '0',
    housing: '', propertyTax: '', insurance: '', hoa: '', healthcare: '', utilities: '',
    groceries: '', transportation: '', entertainment: '', otherExpenses: '',
  };
  if (socialSecurity < 1500) {
    answers.socialSecurity = String(socialSecurity);
    answers.pension = '0';
    answers.withdrawals = '0';
  }
  for (const [key] of expenseFields) answers[key] = scenario ? String(scenario.expenses[key]) : '';
  if (household && scenario) {
    const expenses = scenario.expenses as Partial<Record<FormField, number>>;
    answers.childcare = String(expenses.childcare ?? 0);
    answers.debtPayments = String(expenses.debtPayments ?? 0);
  }
  return answers;
}

export function RetirementBudgetCalculator({ scenarios, household = false }: { scenarios: BudgetScenario[]; household?: boolean }) {
  const { preset } = useRetirementBudgetPreset();
  const initial = scenarios.find(scenario => scenario.id === preset?.id) ?? scenarios[0];
  return <BudgetForm key={preset?.revision ?? 0} scenarios={scenarios} initial={initial} household={household} />;
}

function BudgetForm({ scenarios, initial, household }: { scenarios: BudgetScenario[]; initial?: BudgetScenario; household: boolean }) {
  const [values, setValues] = useState(() => scenarioFields(initial, household));
  const [housingStatus, setHousingStatus] = useState<HousingStatus>(initial?.housingStatus ?? 'renting');
  const [preset, setPreset] = useState(initial?.id ?? '');
  const [advanced, setAdvanced] = useState(false);
  const [includesEscrow, setEscrow] = useState(false);
  const escrow = housingStatus === 'mortgage' && includesEscrow;
  const livingExpenseKeys: readonly FormField[] = household ? [...livingKeys, 'childcare', 'debtPayments'] : livingKeys;
  const visibleExpenses = household ? householdExpenseFields : expenseFields;
  const housingKeys: BudgetField[] = ['hoa'];
  if (!escrow) housingKeys.unshift('propertyTax', 'insurance');
  if (housingStatus !== 'mortgage-free') housingKeys.unshift('housing');

  function load(scenario?: BudgetScenario) {
    setValues(scenarioFields(scenario, household));
    setHousingStatus(scenario?.housingStatus ?? 'renting');
    setPreset(scenario?.id ?? '');
    setEscrow(false);
  }

  function groupTotal(keys: readonly FormField[]) {
    return keys.reduce((total, key) => total + Math.round(Number(values[key]) * 100), 0) / 100;
  }

  function groupField(label: string, keys: readonly FormField[]) {
    return <CalculatorNumberField label={label} value={String(groupTotal(keys))} prefix="$" step=".01" max={maxMonthlyAmount}
      onChange={value => setValues(previous => ({ ...previous, ...redistributeBudgetAmount(value, keys, previous) }))} />;
  }

  function field(key: FormField, label: string) {
    return <CalculatorNumberField key={key} label={label} value={values[key]} prefix="$" step=".01" max={maxMonthlyAmount}
      onChange={value => setValues(previous => ({ ...previous, [key]: value }))} />;
  }

  const amounts = Object.fromEntries([...incomeFields, ...expenseFields].map(([key]) => [key, Number(values[key])])) as Record<BudgetField, number>;
  let result: (ReturnType<typeof calculateRetirementBudget> & { savingsRate?: number | null }) | null = null;
  let error = '';
  try {
    const housing = { housingStatus, includesEscrow: escrow };
    result = household
      ? calculateHouseholdBudget({ ...amounts, ...housing, monthlyIncome: Number(values.monthlyIncome), childcare: Number(values.childcare), debtPayments: Number(values.debtPayments) })
      : calculateRetirementBudget({ ...amounts, ...housing });
  } catch (failure) {
    if (!(failure instanceof RangeError)) throw failure;
    error = failure.message;
  }

  const balanceLabel = result && result.monthlyBalance < 0 ? 'Estimated shortfall' : 'Estimated surplus';
  const breakdown = advanced ? result?.breakdown : [
    { label: 'Housing', amount: groupTotal(housingKeys) }, { label: 'Healthcare', amount: groupTotal(['healthcare']) },
    { label: 'Other living expenses', amount: groupTotal(livingExpenseKeys) },
  ];

  function downloadBudget() {
    if (!result) return;
    const lines = [
      ['Item', 'Amount (USD)'], ['Monthly income', result.monthlyIncome],
      ['Monthly expenses', result.monthlyExpenses], ['Monthly balance', result.monthlyBalance],
      ['Annual expenses', result.annualExpenses], ['Annual balance', result.annualBalance],
      ...(result.savingsRate != null ? [['Estimated savings rate (%)', result.savingsRate.toFixed(2)]] : []),
      ...result.breakdown.map(row => [row.label, row.amount]),
    ];
    const url = URL.createObjectURL(new Blob([lines.map(row => row.join(',')).join('\n')], { type: 'text/csv' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = household ? 'household-budget.csv' : 'retirement-budget.csv';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <CalculatorLayout className="retirement-calculator">
    <form className="finance-input-panel" onSubmit={event => event.preventDefault()}>
      {result && <div className="retirement-mobile-balance" aria-hidden="true">
        <span>{balanceLabel} per month</span><strong>{currency.format(Math.abs(result.monthlyBalance))}</strong>
      </div>}
      {scenarios.length > 0 && <label className="finance-field">Illustrative budget<select value={preset} onChange={event => load(scenarios.find(scenario => scenario.id === event.target.value))}>
        <option value="">Start with blank expenses</option>
        {scenarios.map(scenario => <option key={scenario.id} value={scenario.id}>{scenario.label}</option>)}
      </select></label>}
      <div className="retirement-budget-modes" role="group" aria-label="Budget detail">
        <button type="button" aria-pressed={!advanced} onClick={() => setAdvanced(false)}>Simple</button>
        <button type="button" aria-pressed={advanced} onClick={() => setAdvanced(true)}>Advanced</button>
      </div>
      {!advanced ? <div className="finance-fields">
        {household ? field('monthlyIncome', 'Monthly after-tax income') : groupField('Monthly after-tax income', incomeKeys)}
        {groupField('Total housing costs', housingKeys)}
        {field('healthcare', 'Healthcare costs')}
        {groupField('Other living expenses', livingExpenseKeys)}
      </div> : <>
        <fieldset className="retirement-budget-fields"><legend>Monthly after-tax income</legend>
          <div className="finance-fields">{household ? field('monthlyIncome', 'Monthly after-tax household income') : incomeFields.map(([key, label]) => field(key, label))}</div>
        </fieldset>
        <fieldset className="retirement-budget-fields"><legend>Monthly expenses</legend>
          <label className="finance-field">Housing status<select value={housingStatus} onChange={event => {
            setHousingStatus(event.target.value as HousingStatus);
            setEscrow(false);
          }}>
            <option value="renting">Renting</option><option value="mortgage">Mortgage</option><option value="mortgage-free">Mortgage-free</option>
          </select></label>
          {housingStatus === 'mortgage' && <label className="retirement-escrow">
            <input type="checkbox" checked={includesEscrow} onChange={event => setEscrow(event.target.checked)} />
            Mortgage payment includes property taxes and homeowners insurance
          </label>}
          <div className="finance-fields">{visibleExpenses.map(([key, label]) => {
            if (key === 'housing' && housingStatus === 'mortgage-free') return null;
            if (escrow && (key === 'propertyTax' || key === 'insurance')) return null;
            return field(key, key === 'housing' ? housingStatus === 'renting' ? 'Monthly rent' : household && !escrow ? 'Monthly mortgage principal and interest' : 'Monthly mortgage payment' : label);
          })}</div>
          <p className="retirement-caption">{household && "Use take-home pay and enter only expenses you still pay out of pocket. "}Divide irregular annual expenses by 12 before entering them.</p>
        </fieldset>
      </>}
      <div className="calculator-form-actions"><button className="calculator-reset" type="button" onClick={() => load(initial)}>Reset</button></div>
      {error && <p className="calculator-status error" role="alert">{error}</p>}
    </form>
    <section className="finance-results-panel" aria-label="Budget results">
      <h3>{household ? 'Your household budget' : 'Your retirement budget'}</h3>
      <div role="status" aria-atomic="true">
        {result ? <PaymentSummary label={balanceLabel} amount={currency.format(Math.abs(result.monthlyBalance))} period="Per month" /> :
          <p>Correct your budget amounts to see your results.</p>}
      </div>
      {result && <>
        <dl className="finance-breakdown">
          {([
            ['Monthly income', result.monthlyIncome], ['Monthly expenses', result.monthlyExpenses],
            ['Annual expenses', result.annualExpenses], [result.annualBalance < 0 ? 'Annual shortfall' : 'Annual surplus', Math.abs(result.annualBalance)],
          ] as const).map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{currency.format(amount)}</dd></div>)}
          {result.savingsRate != null && <div><dt>Estimated savings rate</dt><dd>{result.savingsRate.toFixed(2)}%</dd></div>}
        </dl>
        {result.monthlyExpenses > 0 && <><h4>Monthly expense breakdown</h4>
          <ul className="retirement-expense-chart">
            {breakdown?.filter(row => row.amount > 0).map(({ label, amount }) => <li key={label}>
              <div><span>{label}</span><strong>{currency.format(amount)}</strong></div>
              <span className="retirement-expense-track" aria-hidden="true"><span style={{ width: `${amount / result.monthlyExpenses * 100}%` }} /></span>
            </li>)}
          </ul>
        </>}
        <button className="calculator-reset retirement-download" type="button" onClick={downloadBudget}>Download budget CSV</button>
      </>}
      <p className="retirement-caption">{household ? "Enter your take-home income after withholding. Leave out expenses already deducted from that income or included elsewhere in your budget." : "These editable examples estimate cash flow. A surplus does not show how long your savings will last."}</p>
    </section>
  </CalculatorLayout>;
}
