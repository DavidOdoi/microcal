import { federalOrdinaryTax, standardDeductions, type FilingStatus, type TaxYear } from './federal-tax.ts';
export type FederalIncomeTaxInput = { year: TaxYear; status: FilingStatus; income: number; adjustments: number; deductionMode: 'standard' | 'itemized'; itemized: number; nonrefundableCredits: number; refundableCredits: number; withholding: number; ageBlindnessConditions?: number; qualifyingSurvivingSpouse?: boolean; enhancedSeniorDeduction?: number };
const ageBlindnessDeduction = {
  2025: { unmarried: 2000, other: 1600 },
  2026: { unmarried: 2050, other: 1650 },
  2027: { unmarried: 2100, other: 1700 },
};
export function validateFederalIncomeTax(v: FederalIncomeTaxInput): string[] {
  const errors: string[] = [];
  for (const key of ['income', 'adjustments', 'itemized', 'nonrefundableCredits', 'refundableCredits', 'withholding'] as const) if (!Number.isFinite(v[key]) || v[key] < 0 || v[key] > 1e9) errors.push(`${key} must be between zero and one billion.`);
  if (v.adjustments > v.income) errors.push('Income adjustments cannot exceed entered income in this simplified estimate.');
  if (!Object.hasOwn(standardDeductions, v.year) || !['single', 'joint', 'separate', 'head'].includes(v.status)) errors.push('Choose a supported tax year and filing status.');
  if (!['standard', 'itemized'].includes(v.deductionMode)) errors.push('Choose standard or itemized deductions.');
  const conditions = v.ageBlindnessConditions ?? 0;
  if (!Number.isInteger(conditions) || conditions < 0 || conditions > (v.status === 'joint' && !v.qualifyingSurvivingSpouse ? 4 : 2)) errors.push('Enter a valid number of eligible age or blindness conditions.');
  const senior = v.enhancedSeniorDeduction ?? 0;
  const seniorLimit = v.status === 'separate' ? 0 : v.status === 'joint' && !v.qualifyingSurvivingSpouse ? 12000 : 6000;
  if (!Number.isFinite(senior) || senior < 0 || senior > seniorLimit) errors.push('Enter an eligible enhanced senior deduction within the filing-status limit.');
  return errors;
}
export function calculateFederalIncomeTax(v: FederalIncomeTaxInput) {
  const errors = validateFederalIncomeTax(v); if (errors.length) throw new RangeError(errors.join(' '));
  const agi = v.income - v.adjustments;
  const unmarried = v.status === 'single' || v.status === 'head';
  const additionalStandardDeduction = (v.ageBlindnessConditions ?? 0) * ageBlindnessDeduction[v.year][unmarried ? 'unmarried' : 'other'];
  const deduction = v.deductionMode === 'standard' ? standardDeductions[v.year][v.status] + additionalStandardDeduction : v.itemized;
  const taxableIncome = Math.max(0, agi - deduction - (v.enhancedSeniorDeduction ?? 0));
  const ordinary = federalOrdinaryTax(taxableIncome, v.year, v.status);
  const nonrefundableApplied = Math.min(v.nonrefundableCredits, ordinary.tax);
  const tax = ordinary.tax - nonrefundableApplied;
  const refundOrBalance = v.withholding + v.refundableCredits - tax;
  return { agi, deduction, taxableIncome, taxBeforeCredits: ordinary.tax, nonrefundableApplied, tax, refundableCredits: v.refundableCredits, refundOrBalance, effectiveRate: v.income > 0 ? tax / v.income * 100 : 0, marginalRate: ordinary.marginalRate * 100, rows: ordinary.rows };
}
