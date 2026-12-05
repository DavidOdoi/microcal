export const onlineBankingFields = [
  { key: 'maintenance', label: 'Monthly maintenance fee', money: true },
  { key: 'withdrawals', label: 'Monthly out-of-network ATM withdrawals', money: false },
  { key: 'atmFee', label: 'Average ATM operator charge', money: true },
  { key: 'reimbursement', label: 'Monthly ATM reimbursement allowance', money: true },
  { key: 'cashDeposits', label: 'Monthly retail cash deposits', money: false },
  { key: 'depositFee', label: 'Fee per retail cash deposit', money: true },
  { key: 'wires', label: 'Annual outgoing domestic wires', money: false },
  { key: 'wireFee', label: 'Fee per outgoing wire', money: true },
  { key: 'otherFees', label: 'Other annual fees', money: true },
] as const;

export function estimateOnlineBankingCost(inputs: Record<(typeof onlineBankingFields)[number]['key'], number>, unlimited: boolean) {
  const { maintenance, withdrawals, atmFee, reimbursement, cashDeposits, depositFee, wires, wireFee, otherFees } = inputs;
  if (!Object.values(inputs).every(value => Number.isSafeInteger(value) && value >= 0)) return null;

  const yearlyMaintenance = 12 * maintenance;
  const yearlyAtm = unlimited ? 0 : 12 * Math.max(0, withdrawals * atmFee - reimbursement);
  const yearlyDeposits = 12 * cashDeposits * depositFee;
  const yearlyWires = wires * wireFee;
  const annual = yearlyMaintenance + yearlyAtm + yearlyDeposits + yearlyWires + otherFees;

  if (!Number.isSafeInteger(annual)) return null;
  return { annual, maintenance: yearlyMaintenance, atm: yearlyAtm, deposits: yearlyDeposits, wires: yearlyWires, other: otherFees };
}
