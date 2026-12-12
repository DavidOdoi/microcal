import { workforceRates } from './international-workforce.ts';

export type PayrollProvider = 'adp' | 'paychex' | 'onpay' | 'rippling' | 'deel';
export type PayrollRate = { base: number; perEmployee: number };

export const gustoPayroll = [
  { name: 'Simple', base: 4900, perEmployee: 600 },
  { name: 'Plus', base: 8000, perEmployee: 1200 },
  { name: 'Premium', base: 18000, perEmployee: 2200 },
] as const;

export const paychexStarting = { base: 6500, perEmployee: 800 };
export const onPayPayroll = { base: 4900, perEmployee: 600 };
export const onPayExtensions = [
  { name: 'Time tracking', base: 1500, perEmployee: 400 },
  { name: 'HR', base: 1500, perEmployee: 200 },
  { name: 'HR and time tracking bundle', base: 2100, perEmployee: 400 },
] as const;
export const deelCore = { base: 0, perEmployee: workforceRates.deel.usCore.cents ?? 0 };
export const squarePayroll = { base: 3500, perEmployee: 600 };
export const squareContractors = { base: 0, perEmployee: 600 };
export const deelContractor = workforceRates.deel.contractors[0].cents ?? 0;
export const deelEor = workforceRates.deel.eor[0].cents ?? 0;

export const contractorMethods = [
  { id: 'local', label: 'Eligible local-currency bank transfer', low: 150, high: 200, fixed: 0 },
  { id: 'us', label: 'US bank account', low: 0, high: 0, fixed: 500 },
  { id: 'international-usd', label: 'Eligible international USD transfer', low: 75, high: 150, fixed: 0 },
  { id: 'wallet', label: 'Eligible digital wallet', low: 150, high: 150, fixed: 0 },
] as const;

export function payrollMonthly(rate: PayrollRate, employees: number) {
  return rate.base + rate.perEmployee * employees;
}

export function employeeCount(input: string) {
  if (!/^\d+$/.test(input)) return null;
  const value = Number(input);
  return value >= 1 && value <= 1_000_000 ? value : null;
}

export function amountInCents(input: string) {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(input)) return null;
  const cents = Math.round(Number(input) * 100);
  return cents <= 100_000_000 ? cents : null;
}

export function firstYear(monthly: number, setup = 0) {
  return monthly * 12 + setup;
}

export function contractorFees(compensation: number, transactions: number, method: typeof contractorMethods[number]) {
  const fixed = transactions * method.fixed;
  return [Math.round(compensation * method.low / 10_000) + fixed, Math.round(compensation * method.high / 10_000) + fixed] as const;
}
