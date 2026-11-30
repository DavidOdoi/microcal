'use client';

import { useState } from 'react';
import { CalculatorLayout, CalculatorNumberField, PaymentSummary } from '@/components/calculators/CalculatorDesign';
import { calculateRetirementBudget, expenseFields, incomeFields, maxMonthlyAmount, type BudgetField, type HousingStatus } from '@/lib/retirement-budget';
import type { BudgetScenario } from '@/lib/retirement-guide-types';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function scenarioFields(scenario?: BudgetScenario) {
  const answers: Record<BudgetField, string> = {
    socialSecurity: '1800', pension: '600', withdrawals: '900', otherIncome: '0',
    housing: '', propertyTax: '', insurance: '', hoa: '', healthcare: '', utilities: '',
    groceries: '', transportation: '', entertainment: '', otherExpenses: '',
  };
  for (const [key] of expenseFields) {
    answers[key] = scenario ? String(scenario.expenses[key]) : '';
  }
  return answers;
}

export function RetirementBudgetCalculator({ scenarios }: { scenarios: BudgetScenario[] }) {
  const initial = scenarios[0];
  const [values, setValues] = useState(() => scenarioFields(initial));
  const [housingStatus, setHousingStatus] = useState<HousingStatus>(initial?.housingStatus ?? 'renting');
  const [preset, setPreset] = useState(initial?.id ?? '');
  const [result, setResult] = useState<ReturnType<typeof calculateRetirementBudget> | null>(null);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState('');

  function load(scenario?: BudgetScenario) {
    setValues(scenarioFields(scenario));
    setHousingStatus(scenario?.housingStatus ?? 'renting');
    setPreset(scenario?.id ?? '');
    setResult(null);
    setStale(false);
    setError('');
  }

  function field(key: BudgetField, label: string) {
    return <CalculatorNumberField key={key} label={label} value={values[key]} prefix="$" step=".01" max={maxMonthlyAmount} onChange={value => {
      setValues(previous => ({ ...previous, [key]: value }));
      setStale(true);
    }} />;
  }

  return <CalculatorLayout className="retirement-calculator">
    <form className="finance-input-panel" noValidate onSubmit={event => {
      event.preventDefault();
      const amounts = Object.fromEntries([...incomeFields, ...expenseFields].map(([key]) => [key, Number(values[key])])) as Record<BudgetField, number>;
      try {
        setResult(calculateRetirementBudget({ ...amounts, housingStatus }));
        setStale(false);
        setError('');
      } catch (failure) {
        if (!(failure instanceof RangeError)) throw failure;
        setError(failure.message);
        setResult(null);
      }
    }}>
      <label className="finance-field">Illustrative budget<select value={preset} onChange={event => load(scenarios.find(scenario => scenario.id === event.target.value))}>
        <option value="">Clear example expenses</option>
        {scenarios.map(scenario => <option key={scenario.id} value={scenario.id}>{scenario.label}</option>)}
      </select></label>
      <fieldset className="retirement-budget-fields"><legend>Monthly income</legend>
        <p className="retirement-caption">Enter spendable amounts after tax or withholding.</p>
        <div className="finance-fields">{incomeFields.map(([key, label]) => field(key, label))}</div>
      </fieldset>
      <fieldset className="retirement-budget-fields"><legend>Monthly expenses</legend>
        <label className="finance-field">Housing status<select value={housingStatus} onChange={event => {
          setHousingStatus(event.target.value as HousingStatus);
          setStale(true);
        }}>
          <option value="renting">Renting</option><option value="mortgage">Mortgage</option><option value="mortgage-free">Mortgage-free</option>
        </select></label>
        <div className="finance-fields">{expenseFields.map(([key, label]) => {
          if (key === 'housing' && housingStatus === 'mortgage-free') return null;
          return field(key, key === 'housing' ? housingStatus === 'renting' ? 'Monthly rent' : 'Monthly mortgage payment' : label);
        })}</div>
        <p className="retirement-caption">If your mortgage payment includes escrow, enter property taxes and insurance as $0 unless you also pay them separately. Divide irregular annual expenses by 12.</p>
      </fieldset>
      <div className="calculator-form-actions">
        <button className="calculator-calculate" type="submit">Calculate budget</button>
        <button className="calculator-reset" type="button" onClick={() => load(initial)}>Reset</button>
      </div>
      {error && <p className="calculator-status error" role="alert">{error}</p>}
    </form>
    <section className="finance-results-panel" aria-label="Budget results" aria-live="polite">
      <h3>Your retirement budget</h3>
      {!result ? <p>Calculate your budget to see how much you have left after expenses.</p> : <>
        <PaymentSummary label={result.monthlyBalance < 0 ? 'Estimated shortfall' : 'Estimated surplus'} amount={currency.format(Math.abs(result.monthlyBalance))} period="Per month" />
        <dl className="finance-breakdown">
          {[
            ['Monthly income', result.monthlyIncome], ['Monthly expenses', result.monthlyExpenses],
            ['Annual expenses', result.annualExpenses], [result.annualBalance < 0 ? 'Annual shortfall' : 'Annual surplus', Math.abs(result.annualBalance)],
          ].map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{currency.format(Number(amount))}</dd></div>)}
        </dl>
        {stale && <p className="calculator-status">Inputs changed. Select Calculate budget to update your results.</p>}
        <h4>Monthly expense breakdown</h4>
        {result.monthlyExpenses === 0 ? <p>No monthly expenses entered.</p> : <ul className="retirement-expense-chart">
          {result.breakdown.filter(row => row.amount > 0).map(({ label, amount }) => <li key={label}>
            <div><span>{label}</span><strong>{currency.format(amount)}</strong></div>
            <span className="retirement-expense-track" aria-hidden="true"><span style={{ width: `${amount / result.monthlyExpenses * 100}%` }} /></span>
          </li>)}
        </ul>}
      </>}
      <p className="retirement-caption">This estimates cash flow from your inputs. It does not project how long savings will last.</p>
    </section>
  </CalculatorLayout>;
}
