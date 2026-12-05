'use client';

import { useState } from 'react';
import { estimateOnlineBankingCost, onlineBankingFields } from '@/lib/online-banking-cost';
import { CostFields, CostResults, inputNumber } from './CheckingAccountCostCalculator';
import styles from './ComparisonArticle.module.css';

const currentDefaults = {
  maintenance: '12', withdrawals: '4', atmFee: '3', reimbursement: '0', cashDeposits: '0', depositFee: '0',
  wires: '0', wireFee: '0', otherFees: '0',
};
const alternativeDefaults = { ...currentDefaults, maintenance: '0' };
type Inputs = typeof currentDefaults;

function estimate(values: Inputs, unlimited: boolean) {
  const number = (key: keyof Inputs, money = true) => inputNumber(values[key], money ? 2 : 0);
  return estimateOnlineBankingCost({
    maintenance: number('maintenance'),
    withdrawals: number('withdrawals', false),
    atmFee: number('atmFee'),
    reimbursement: unlimited ? 0 : number('reimbursement'),
    cashDeposits: number('cashDeposits', false),
    depositFee: number('depositFee'),
    wires: number('wires', false),
    wireFee: number('wireFee'),
    otherFees: number('otherFees'),
  }, unlimited);
}

function AccountInputs({ title, values, unlimited, onChange, onToggle }: {
  title: string;
  values: Inputs;
  unlimited: boolean;
  onChange: (key: string, value: string) => void;
  onToggle: (checked: boolean) => void;
}) {
  const fields = unlimited ? onlineBankingFields.filter(field => field.key !== 'reimbursement') : onlineBankingFields;
  return <CostFields title={title} fields={fields} values={values} onChange={onChange}>
    <label className={styles.atmReimbursement}>
      <input type="checkbox" checked={unlimited} onChange={event => onToggle(event.target.checked)} />
      Unlimited reimbursement for the eligible ATM withdrawals entered
    </label>
  </CostFields>;
}

function expenseRows(label: string, result: ReturnType<typeof estimate>): [string, number][] {
  if (!result) return [];
  return [
    [label, result.annual],
    ['Annual maintenance fees', result.maintenance],
    ['Annual unreimbursed ATM fees', result.atm],
    ['Annual retail cash-deposit fees', result.deposits],
    ['Annual wire-transfer fees', result.wires],
    ['Other annual fees', result.other],
  ];
}

export function OnlineBankingCostCalculator() {
  const [current, setCurrent] = useState(currentDefaults);
  const [alternative, setAlternative] = useState(alternativeDefaults);
  const [currentUnlimited, setCurrentUnlimited] = useState(false);
  const [alternativeUnlimited, setAlternativeUnlimited] = useState(true);
  const currentResult = estimate(current, currentUnlimited);
  const alternativeResult = estimate(alternative, alternativeUnlimited);
  const difference = currentResult && alternativeResult ? currentResult.annual - alternativeResult.annual : null;
  const invalid = 'Enter nonnegative fees in dollars and cents and whole transaction counts.';

  return <div className={styles.checkingCalculator}>
    <div className={`finance-input-panel ${styles.checkingAccounts}`}>
      <AccountInputs title="Current account" values={current} unlimited={currentUnlimited}
        onChange={(key, value) => setCurrent(previous => ({ ...previous, [key]: value }))} onToggle={setCurrentUnlimited} />
      <AccountInputs title="Alternative account" values={alternative} unlimited={alternativeUnlimited}
        onChange={(key, value) => setAlternative(previous => ({ ...previous, [key]: value }))} onToggle={setAlternativeUnlimited} />
      <div className={styles.checkingActions}>
        <button type="button" className="calculator-reset" onClick={() => {
          setCurrent(currentDefaults);
          setAlternative(alternativeDefaults);
          setCurrentUnlimited(false);
          setAlternativeUnlimited(true);
        }}>Reset</button>
      </div>
    </div>
    <div className={`finance-calculator-grid ${styles.onlineBankingResults}`}>
      <CostResults rows={currentResult && expenseRows('Current annual cost', currentResult)} invalidMessage={invalid} />
      <CostResults rows={alternativeResult && expenseRows('Alternative annual cost', alternativeResult)} invalidMessage={invalid} />
    </div>
    {difference !== null && <CostResults rows={[[difference < 0 ? 'Extra annual cost if you switch' : 'Potential annual savings if you switch', Math.abs(difference)]]} />}
    <p>These estimates use your inputs. Apply reimbursements only to eligible ATM withdrawals and include excluded charges under other annual fees. Enter retail cash deposits only when the account supports them.</p>
  </div>;
}
