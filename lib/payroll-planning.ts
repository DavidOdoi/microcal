export function switchingEstimate(current: number, alternative: number, migration: number, remaining: number) {
  const monthlySavings = current - alternative;
  const switchingExpense = migration + remaining;
  const annualSavings = monthlySavings * 12;
  return { monthlySavings, annualSavings, switchingExpense, netFirstYear: annualSavings - switchingExpense,
    breakEvenMonths: monthlySavings > 0 ? switchingExpense / monthlySavings : null };
}

export function entityEstimate(workers: number, eorRate: number, entityMonthly: number, setup: number, other: number) {
  return { eor: workers * eorRate * 12, entity: (entityMonthly + other) * 12 + setup };
}

export function runwayEstimate(cash: number, existing: number, payroll: number, employment: number) {
  const expenses = existing + payroll + employment;
  return { expenses, months: expenses > 0 ? cash / expenses : null };
}
