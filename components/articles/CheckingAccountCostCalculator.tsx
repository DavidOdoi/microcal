'use client';

import { useState, type ReactNode } from 'react';
import { CalculatorLayout, CalculatorNumberField } from '@/components/calculators/CalculatorDesign';
import styles from './ComparisonArticle.module.css';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const amount = (cents: number) => currency.format(cents / 100);

export function inputNumber(raw: string, places: number) {
  const pattern = places ? /^\d*\.?\d{0,2}$/ : /^\d+$/;
  if (!pattern.test(raw) || !/\d/.test(raw)) return NaN;
  const scaled = Math.round(Number(raw) * 10 ** places);
  return Number.isSafeInteger(scaled) ? scaled : NaN;
}

const feeField = { key: 'monthlyFee', label: 'Monthly maintenance fee', money: true } as const;
const waiverField = { key: 'waivedMonths', label: 'Months with a fee waiver', unit: 'of 12', max: 12 } as const;
const costFields = [
  feeField,
  waiverField,
  { key: 'monthlyWithdrawals', label: 'Monthly out-of-network ATM withdrawals' },
  { key: 'atmFee', label: 'Unreimbursed fee per ATM withdrawal', money: true },
] as const;
const savingsFields = [
  feeField,
  waiverField,
  { key: 'monthlyAtm', label: 'Monthly unreimbursed ATM fees', money: true },
  { key: 'annualWires', label: 'Outgoing wires per year' },
  { key: 'wireFee', label: 'Fee per outgoing wire', money: true },
  { key: 'otherFees', label: 'Other annual banking fees', money: true },
] as const;

type Field = { key: string; label: string; money?: boolean; max?: number; unit?: string; step?: string };
type Values = Record<string, string>;

export function CostFields({ title, fields, values, onChange, children }: {
  title: string; fields: readonly Field[]; values: Values; onChange: (key: string, value: string) => void;
  children?: ReactNode;
}) {
  return <fieldset className={`calculator-payment-options finance-fields ${styles.checkingFields}`}>
    <legend>{title}</legend>
    {fields.map(({ key, label, money, max, unit, step }) => (
      <CalculatorNumberField key={key} label={label} value={values[key]} onChange={value => onChange(key, value)}
        prefix={money ? '$' : undefined} step={step ?? (money ? '0.01' : '1')} max={max} unit={unit} />
    ))}
    {children}
  </fieldset>;
}

function expenseEstimate(values: Values, detailed: boolean) {
  const fields: readonly Field[] = detailed ? savingsFields : costFields;
  const inputs = Object.fromEntries(fields.map(field => [field.key, inputNumber(values[field.key], field.money ? 2 : 0)]));
  if (!Object.values(inputs).every(Number.isSafeInteger) || inputs.waivedMonths > 12) return null;

  const maintenance = inputs.monthlyFee * (12 - inputs.waivedMonths);
  const atm = (detailed ? inputs.monthlyAtm : inputs.monthlyWithdrawals * inputs.atmFee) * 12;
  const wires = detailed ? inputs.annualWires * inputs.wireFee : 0;
  const other = detailed ? inputs.otherFees : 0;
  const annual = maintenance + atm + wires + other;
  return Number.isSafeInteger(annual * 5) ? { annual, maintenance, atm, wires, other } : null;
}

export function CostResults({ rows, invalidMessage }: { rows: [string, number][] | null; invalidMessage?: string }) {
  return <div className="finance-results-panel" aria-live="polite">
    {rows ? <dl className={`finance-result-grid ${styles.checkingResults}`}>
      {rows.map(([label, cents], index) => (
        <div key={label} className={`finance-result-metric${index === 0 ? ' primary' : ''}`}>
          <dt>{label}</dt><dd><strong>{amount(cents)}</strong></dd>
        </div>
      ))}
    </dl> : <p>{invalidMessage ?? 'Enter nonnegative fees in dollars and cents, whole transaction counts, and 0 to 12 months with a fee waiver.'}</p>}
  </div>;
}

const costDefaults = { monthlyFee: '15', waivedMonths: '6', monthlyWithdrawals: '2', atmFee: '3' };
const currentDefaults = { monthlyFee: '15', waivedMonths: '0', monthlyAtm: '6', annualWires: '2', wireFee: '30', otherFees: '0' };
const alternativeDefaults = { ...currentDefaults, monthlyFee: '0' };

export function CheckingAccountCostCalculator() {
  const [values, setValues] = useState<Values>(costDefaults);
  const result = expenseEstimate(values, false);

  return <>
    <CalculatorLayout className={styles.checkingCalculator}>
      <div className="finance-input-panel">
        <CostFields title="Monthly banking assumptions" fields={costFields} values={values}
          onChange={(key, value) => setValues(previous => ({ ...previous, [key]: value }))} />
        <div className={styles.checkingActions}>
          <button className="calculator-reset" type="button" onClick={() => setValues(costDefaults)}>Reset</button>
        </div>
      </div>
      <CostResults rows={result && [
        ['Estimated annual banking cost', result.annual],
        ['Annual maintenance fees', result.maintenance],
        ['Annual ATM fees', result.atm],
        ['Average monthly cost', result.annual / 12],
        ['Five-year cost if unchanged', result.annual * 5],
      ]} />
    </CalculatorLayout>
    <p>This estimate uses your ATM fee assumptions and excludes overdrafts, interest, wire transfers, and optional banking services.</p>
  </>;
}

export function CheckingAccountSavingsCalculator() {
  const [current, setCurrent] = useState<Values>(currentDefaults);
  const [alternative, setAlternative] = useState<Values>(alternativeDefaults);
  const currentResult = expenseEstimate(current, true);
  const alternativeResult = expenseEstimate(alternative, true);
  const savings = currentResult && alternativeResult && currentResult.annual - alternativeResult.annual;
  const maintenanceSavings = currentResult && alternativeResult && currentResult.maintenance - alternativeResult.maintenance;

  return <>
    <div className={styles.checkingCalculator}>
      <div className={`finance-input-panel ${styles.checkingAccounts}`}>
        <CostFields title="Current account" fields={savingsFields} values={current}
          onChange={(key, value) => setCurrent(previous => ({ ...previous, [key]: value }))} />
        <CostFields title="Alternative account" fields={savingsFields} values={alternative}
          onChange={(key, value) => setAlternative(previous => ({ ...previous, [key]: value }))} />
        <div className={styles.checkingActions}>
          <button className="calculator-reset" type="button" onClick={() => {
            setCurrent(currentDefaults);
            setAlternative(alternativeDefaults);
          }}>Reset</button>
        </div>
      </div>
      <CostResults rows={currentResult && alternativeResult && savings !== null && maintenanceSavings !== null ? [
        ['Estimated current annual banking cost', currentResult.annual],
        ['Alternative annual banking cost', alternativeResult.annual],
        [savings < 0 ? 'Extra annual cost if you switch' : 'Potential annual savings if you switch', Math.abs(savings)],
        ['Current annual maintenance fees', currentResult.maintenance],
        ['Current annual ATM fees', currentResult.atm],
        ['Current annual wire fees', currentResult.wires],
        ['Current other annual fees', currentResult.other],
        ['Annual maintenance savings', maintenanceSavings],
        ['Five-year maintenance savings', maintenanceSavings * 5],
      ] : null} />
    </div>
    <p>Both sets of inputs are illustrative. Switching accounts may leave you with ATM, wire, or other service charges.</p>
  </>;
}
