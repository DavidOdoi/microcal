import { mortgagePaymentDate } from './mortgage-extra-calculations.ts';

export const mortgageAmount = (value: number, maximum = 1e12) => Number.isFinite(value) ? Math.min(maximum, Math.max(0, value)) : 0;

export type MortgageInput = {
  homePrice: number; downPayment: number; annualRate: number; years: number;
  annualTax: number; annualInsurance: number; monthlyPmi: number; monthlyHoa: number;
  annualFloodInsurance?: number; annualPmiRate?: number; extraPrincipal?: number; firstPaymentDate?: string;
};

export function fixedMortgagePayment(principal: number, monthlyRate: number, months: number) {
  return monthlyRate === 0 ? principal / months : principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate));
}

export function amortizeMortgage(principal: number, monthlyRate: number, months: number, extraPrincipal: number | ((month: number) => number) = 0, paymentOverride?: number) {
  const payment = paymentOverride ?? fixedMortgagePayment(principal, monthlyRate, months);
  const limit = paymentOverride === undefined ? months : 1200;
  const growth = Math.log1p(monthlyRate);
  let balance = principal;
  let totalInterest = 0;
  const schedule = [];
  for (let month = 1; month <= limit && balance > 0; month++) {
    const extra = typeof extraPrincipal === 'function' ? extraPrincipal(month) : extraPrincipal;
    const openingBalance = balance;
    const interest = openingBalance * monthlyRate;
    const scheduledPrincipal = Math.max(0, Math.min(openingBalance, payment - interest));
    if (paymentOverride === undefined && extraPrincipal === 0) {
      balance = month === months ? 0 : monthlyRate === 0
        ? principal * (1 - month / months)
        : principal * Math.expm1((month - months) * growth) / Math.expm1(-months * growth);
    } else {
      balance = Math.max(0, openingBalance - scheduledPrincipal - extra);
      if (balance <= Math.max(1e-8, principal * Number.EPSILON * 8) || (paymentOverride === undefined && month === months)) balance = 0;
    }
    const principalPaid = openingBalance - balance;
    schedule.push({
      month, openingBalance, payment: principalPaid + interest, interest, principalPaid, balance,
      scheduledPrincipal: Math.min(scheduledPrincipal, principalPaid),
      extraPrincipalPaid: Math.min(extra, Math.max(0, principalPaid - scheduledPrincipal)),
    });
    totalInterest += interest;
  }
  return { payment, schedule, totalInterest, balance };
}

export function calculateMortgage(input: MortgageInput) {
  const homePrice = mortgageAmount(input.homePrice);
  const downPayment = Math.min(homePrice, mortgageAmount(input.downPayment));
  const principal = homePrice - downPayment;
  const months = Math.max(1, Math.round(mortgageAmount(input.years, 50) * 12));
  const rate = mortgageAmount(input.annualRate, 100) / 1200;
  const monthlyTax = mortgageAmount(input.annualTax) / 12;
  const monthlyInsurance = mortgageAmount(input.annualInsurance) / 12;
  const monthlyPmi = principal === 0 ? 0 : input.annualPmiRate === undefined ? mortgageAmount(input.monthlyPmi)
    : principal > homePrice * .8 ? principal * mortgageAmount(input.annualPmiRate, 100) / 1200 : 0;
  const monthlyFloodInsurance = mortgageAmount(input.annualFloodInsurance ?? 0) / 12;
  const monthlyHoa = mortgageAmount(input.monthlyHoa);
  const extraPrincipal = mortgageAmount(input.extraPrincipal ?? 0);
  const { payment: monthlyPrincipalInterest, totalInterest, schedule } = amortizeMortgage(principal, rate, months, extraPrincipal);
  const monthlyTotal = monthlyPrincipalInterest + monthlyTax + monthlyInsurance + monthlyFloodInsurance + monthlyPmi + monthlyHoa;
  const payoffMonths = schedule.length;
  const payoffDate = payoffMonths && input.firstPaymentDate
    ? mortgagePaymentDate(input.firstPaymentDate, payoffMonths - 1) : undefined;
  return { homePrice, downPayment, principal, months, monthlyPrincipalInterest, monthlyTax, monthlyInsurance, monthlyFloodInsurance, monthlyPmi,
    monthlyHoa, monthlyTotal, extraPrincipal, payoffMonths, payoffDate, totalLoanPayments: principal + totalInterest, totalInterest, schedule };
}

export function annualizeMortgageSchedule(schedule: ReturnType<typeof calculateMortgage>['schedule']) {
  const years = [];
  for (let start = 0; start < schedule.length; start += 12) {
    const rows = schedule.slice(start, start + 12);
    years.push({
      year: start / 12 + 1,
      payment: rows.reduce((sum, row) => sum + row.payment, 0),
      interest: rows.reduce((sum, row) => sum + row.interest, 0),
      principalPaid: rows.reduce((sum, row) => sum + row.principalPaid, 0),
      balance: rows[rows.length - 1].balance,
    });
  }
  return years;
}
