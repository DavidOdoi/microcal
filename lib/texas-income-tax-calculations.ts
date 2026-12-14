import { calculateFederalIncomeTax, validateFederalIncomeTax, type FederalIncomeTaxInput } from './federal-income-tax-calculations.ts';
import type { FilingStatus } from './federal-tax.ts';
import { calculateFica, payrollWageBases } from './payroll-calculations.ts';

export const texasIncomeTaxYear = 2026;
export const texasPayPeriods = [52, 26, 24, 12, 1] as const;
export const additionalMedicareThresholds = { single: 200000, joint: 250000, separate: 125000, head: 200000 } satisfies Record<FilingStatus, number>;

type Employee = { wages: number; traditional: number; roth: number; cafeteria: number };
export type TexasIncomeTaxInput = {
  year: number; status: FilingStatus; periods: number; employee: Employee; spouse?: Employee; qualifyingSurvivingSpouse?: boolean;
  deduction: 'standard' | 'itemized'; itemized: number; adjustments: number; credits: number; comparisonTax?: number;
  ageBlindnessConditions?: number; enhancedSeniorDeduction?: number; refundableCredits?: number;
};

const cents = (amount: number) => Math.round(Math.round(amount * 1e6) / 1e4);
const valid = (amount: number) => Number.isFinite(amount) && amount >= 0 && amount <= 1e9;

export function validateTexasIncomeTax(input: TexasIncomeTaxInput, otherTaxableIncome = 0, allow2027 = false): string[] {
  if (input.year !== texasIncomeTaxYear && !(allow2027 && input.year === 2027)) {
    return [allow2027 ? 'Choose the 2026 or 2027 tax year.' : 'Choose the available 2026 tax year.'];
  }
  if (!Object.hasOwn(additionalMedicareThresholds, input.status)) return ['Choose a valid filing status.'];
  if (input.qualifyingSurvivingSpouse && (input.status !== 'joint' || input.spouse)) return ['Enter the qualifying surviving spouse’s own wages.'];
  if (!texasPayPeriods.some(period => period === input.periods)) return ['Choose a valid pay frequency.'];
  if (!['standard', 'itemized'].includes(input.deduction)) return ['Choose standard or itemized deductions.'];
  const employees = [input.employee, ...(input.status === 'joint' && input.spouse ? [input.spouse] : [])];
  if (!employees.every(employee => Object.values(employee).every(valid))) return ['Enter nonnegative wages and employee deductions up to $1 billion per person.'];
  if (!employees.every(({ wages, traditional, roth, cafeteria }) => cents(traditional) + cents(roth) + cents(cafeteria) <= cents(wages))) return ['Each employee’s retirement and cafeteria-plan contributions must fit within that employee’s wages.'];
  const income = employees.reduce((total, { wages, traditional, cafeteria }) => total + cents(wages) - cents(traditional) - cents(cafeteria), cents(otherTaxableIncome)) / 100;
  const gross = employees.reduce((total, { wages }) => total + cents(wages), cents(otherTaxableIncome)) / 100;
  if (!valid(otherTaxableIncome) || gross > 1e9) return ['Combined annual wages cannot exceed $1 billion.'];
  if (![input.itemized, input.adjustments, input.credits, input.comparisonTax ?? 0].every(valid) || cents(input.adjustments) > cents(income)) return ['Enter nonnegative deductions and credits. Federal adjustments cannot exceed federal taxable wages.'];
  if ((input.comparisonTax ?? 0) > gross) return ['The other state’s estimated tax cannot exceed gross income in this comparison.'];
  return validateFederalIncomeTax(federalInput(input, income));
}

function federalInput(input: TexasIncomeTaxInput, income: number): FederalIncomeTaxInput {
  return {
    year: input.year === 2027 ? 2027 : texasIncomeTaxYear, status: input.status, income,
    adjustments: cents(input.adjustments) / 100, deductionMode: input.deduction, itemized: cents(input.itemized) / 100,
    nonrefundableCredits: cents(input.credits) / 100, refundableCredits: cents(input.refundableCredits ?? 0) / 100, withholding: 0,
    ageBlindnessConditions: input.ageBlindnessConditions, qualifyingSurvivingSpouse: input.qualifyingSurvivingSpouse,
    enhancedSeniorDeduction: input.enhancedSeniorDeduction,
  };
}

export function calculateTexasIncomeTax(input: TexasIncomeTaxInput, otherTaxableIncome = 0, allow2027 = false) {
  const errors = validateTexasIncomeTax(input, otherTaxableIncome, allow2027);
  if (errors.length) throw new RangeError(errors.join(' '));
  const year = input.year === 2027 ? 2027 : texasIncomeTaxYear;
  const employees = [input.employee, ...(input.status === 'joint' && input.spouse ? [input.spouse] : [])];
  const bases = employees.map(({ wages, traditional, roth, cafeteria }) => payrollWageBases(cents(wages), cents(cafeteria), cents(traditional), cents(roth)));
  const gross = employees.reduce((total, employee) => total + cents(employee.wages), cents(otherTaxableIncome));
  const federalWageCents = bases.reduce((total, item) => total + item.incomeTaxWages, 0);
  const federalWages = federalWageCents / 100;
  const ficaWages = bases.reduce((total, item) => total + item.ficaWages, 0) / 100;
  const federal = calculateFederalIncomeTax(federalInput(input, (federalWageCents + cents(otherTaxableIncome)) / 100));
  const payroll = bases.map(({ ficaWages: currentWages }) => calculateFica({
    currentWages: currentWages / 100, year, ytdSocialSecurityWages: 0, ytdMedicareWages: 0,
  }));
  const federalTax = cents(federal.tax);
  const refundableCredits = cents(federal.refundableCredits);
  const socialSecurity = cents(payroll.reduce((total, item) => total + item.socialSecurity, 0));
  const medicare = cents(payroll.reduce((total, item) => total + item.medicare, 0));
  const medicareThreshold = input.qualifyingSurvivingSpouse ? additionalMedicareThresholds.single : additionalMedicareThresholds[input.status];
  const additionalMedicare = cents(Math.max(0, ficaWages - medicareThreshold) * .009);
  const totalTax = federalTax + socialSecurity + medicare + additionalMedicare - refundableCredits;
  const deductions = bases.reduce((total, item) => total + item.benefitDeductions, 0);
  const afterTax = gross - totalTax;
  const cash = afterTax - deductions;
  return {
    federal, federalWages, ficaWages, gross, federalTax, refundableCredits, socialSecurity, medicare, additionalMedicare, totalTax, deductions,
    stateTax: 0, localTax: 0, afterTax, cash, periodicCash: Math.round(cash / input.periods),
    periodicAfterTax: Math.round(afterTax / input.periods),
    federalRate: gross ? 100 * federalTax / gross : 0, effectiveRate: gross ? 100 * totalTax / gross : 0,
    percentRetained: gross ? 100 * afterTax / gross : 0,
    otherStateCash: input.comparisonTax === undefined ? undefined : cash - cents(input.comparisonTax),
  };
}
