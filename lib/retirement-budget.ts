export const incomeFields = [
  ['socialSecurity', 'Social Security'], ['pension', 'Pension'],
  ['withdrawals', 'Retirement account withdrawals'], ['otherIncome', 'Other income'],
] as const;

export const expenseFields = [
  ['housing', 'Rent or mortgage'], ['propertyTax', 'Property taxes'], ['insurance', 'Home or renters insurance'],
  ['hoa', 'HOA fees'], ['healthcare', 'Healthcare'], ['utilities', 'Utilities'],
  ['groceries', 'Groceries'], ['transportation', 'Transportation'], ['entertainment', 'Entertainment'],
  ['otherExpenses', 'Other expenses'],
] as const;

type IncomeKey = typeof incomeFields[number][0];
type ExpenseKey = typeof expenseFields[number][0];
export type BudgetField = IncomeKey | ExpenseKey;
export type HousingStatus = 'renting' | 'mortgage' | 'mortgage-free';
export type BudgetExpenses = Record<ExpenseKey, number>;
export type RetirementBudget = Record<BudgetField, number> & { housingStatus: HousingStatus; includesEscrow?: boolean };

export const maxMonthlyAmount = 1_000_000;

export function calculateRetirementBudget(budget: RetirementBudget) {
  function cents(key: BudgetField) {
    const amount = budget[key];
    if (!Number.isFinite(amount) || amount < 0 || amount > maxMonthlyAmount) {
      throw new RangeError('Enter monthly amounts between $0 and $1,000,000.');
    }
    return Math.round(amount * 100);
  }

  const income = incomeFields.reduce((total, [key]) => total + cents(key), 0);
  const breakdown = expenseFields.map(([key, label]) => {
    const coveredByEscrow = budget.housingStatus === 'mortgage' && budget.includesEscrow && (key === 'propertyTax' || key === 'insurance');
    const hasNoMortgagePayment = key === 'housing' && budget.housingStatus === 'mortgage-free';
    const amount = coveredByEscrow || hasNoMortgagePayment ? 0 : cents(key);
    return { label, amount };
  });
  const expenses = breakdown.reduce((total, row) => total + row.amount, 0);
  const balance = income - expenses;
  return {
    monthlyIncome: income / 100,
    monthlyExpenses: expenses / 100,
    monthlyBalance: balance / 100,
    annualExpenses: expenses * 12 / 100,
    annualBalance: balance * 12 / 100,
    breakdown: breakdown.map(({ label, amount }) => ({ label, amount: amount / 100 })),
  };
}

export function redistributeBudgetAmount<T extends string>(amount: string, keys: readonly T[], values: Record<T, string>) {
  const entered = Number(amount);
  const weights = keys.map(key => Math.max(0, Number(values[key]) || 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);

  if (!Number.isFinite(entered) || entered < 0 || entered > maxMonthlyAmount || !Number.isFinite(total) || total === 0) {
    return Object.fromEntries(keys.map((key, index) => [key, index === 0 ? amount : '0'])) as Record<T, string>;
  }

  const cents = Math.round(entered * 100);
  let portion = 0;
  let cumulativeWeight = 0;
  return Object.fromEntries(keys.map((key, index) => {
    cumulativeWeight += weights[index];
    const throughCurrent = Math.round(cents * cumulativeWeight / total);
    const value = String((throughCurrent - portion) / 100);
    portion = throughCurrent;
    return [key, value];
  })) as Record<T, string>;
}
