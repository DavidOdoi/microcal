import assert from 'node:assert/strict';
import test from 'node:test';
import { texasIncomeTaxYear, calculateTexasIncomeTax, type TexasIncomeTaxInput } from './texas-income-tax-calculations.ts';
import { federalOrdinaryTax } from './federal-tax.ts';

const employee = (wages: number) => ({ wages, traditional: 0, roth: 0, cafeteria: 0 });
const input = (wages: number, extra: Partial<TexasIncomeTaxInput> = {}): TexasIncomeTaxInput => ({
  year: texasIncomeTaxYear, status: 'single', periods: 12, employee: employee(wages),
  deduction: 'standard', itemized: 0, adjustments: 0, credits: 0, ...extra,
});

test('Texas 2026 single-filer examples match federal and payroll calculations', () => {
  for (const [wages, federal, fica, net] of [
    [50000, 382000, 382500, 4235500],
    [75000, 767000, 573750, 6159250],
    [100000, 1317000, 765000, 7918000],
    [250000, 5130400, 1551400, 18318200],
  ]) {
    const result = calculateTexasIncomeTax(input(wages));
    assert.equal(result.federalTax, federal);
    assert.equal(result.socialSecurity + result.medicare + result.additionalMedicare, fica);
    assert.equal(result.afterTax, net);
    assert.equal(result.stateTax + result.localTax, 0);
  }
  assert.equal(calculateTexasIncomeTax(input(75000)).periodicCash, 513271);
});

test('joint filers use two Social Security caps and one filing-status Medicare threshold', () => {
  assert.equal(calculateTexasIncomeTax(input(100000, { status: 'joint' })).cash, 8471000);
  const joint = calculateTexasIncomeTax(input(150000, { status: 'joint', spouse: employee(150000) }));
  assert.deepEqual([joint.federalTax, joint.socialSecurity, joint.medicare, joint.additionalMedicare, joint.cash], [4946800, 1860000, 435000, 45000, 22713200]);
  assert.equal(calculateTexasIncomeTax(input(125001, { status: 'separate' })).additionalMedicare, 1);
  assert.equal(calculateTexasIncomeTax(input(200000, { status: 'head' })).additionalMedicare, 0);
  assert.equal(calculateTexasIncomeTax(input(200001, { status: 'head' })).additionalMedicare, 1);
  assert.equal(calculateTexasIncomeTax(input(184501)).socialSecurity, 1143900);
});

test('traditional, Roth, cafeteria and itemized deductions affect the right bases', () => {
  const traditional = calculateTexasIncomeTax(input(75000, { employee: { ...employee(75000), traditional: 5000 } }));
  assert.deepEqual([traditional.federalWages, traditional.ficaWages, traditional.federalTax, traditional.afterTax, traditional.cash], [70000, 75000, 657000, 6269250, 5769250]);
  const roth = calculateTexasIncomeTax(input(75000, { employee: { ...employee(75000), roth: 5000 } }));
  assert.deepEqual([roth.federalWages, roth.ficaWages, roth.federalTax, roth.cash], [75000, 75000, 767000, 5659250]);
  const cafeteria = calculateTexasIncomeTax(input(75000, { employee: { ...employee(75000), cafeteria: 5000 } }));
  assert.deepEqual([cafeteria.federalWages, cafeteria.ficaWages, cafeteria.federalTax, cafeteria.socialSecurity], [70000, 70000, 657000, 434000]);
  const itemized = calculateTexasIncomeTax(input(75000, { deduction: 'itemized', itemized: 20000, credits: 50000, comparisonTax: 1200 }));
  assert.equal(itemized.federal.taxableIncome, 55000);
  assert.equal(itemized.federalTax, 0);
  assert.equal(itemized.cash - itemized.otherStateCash!, 120000);
});

test('supported year, pay frequencies and zero and invalid inputs', () => {
  assert.equal(calculateTexasIncomeTax(input(0)).cash, 0);
  assert.equal(calculateTexasIncomeTax(input(10000)).federalTax, 0);
  assert.equal(calculateTexasIncomeTax(input(75000, { periods: 1 })).periodicCash, 6159250);
  assert.equal(calculateTexasIncomeTax(input(75000, { periods: 26 })).periodicCash, 236894);
  assert.throws(() => calculateTexasIncomeTax(input(75000, { year: 2027 })), /2026/);
  assert.throws(() => calculateTexasIncomeTax(input(-1)), /nonnegative/);
  assert.throws(() => calculateTexasIncomeTax(input(50, { employee: { ...employee(50), roth: 51 } })), /contributions/);
  assert.throws(() => calculateTexasIncomeTax(input(1, { periods: 10 })), /frequency/);
});

test('ordinary bracket boundaries apply the next-dollar rate without a jump in tax', () => {
  for (const status of ['single', 'joint', 'separate', 'head'] as const) {
    const brackets = federalOrdinaryTax(0, 2026, status).rows;
    for (let index = 0; index < brackets.length - 1; index++) {
      const { upper, rate } = brackets[index];
      const at = federalOrdinaryTax(upper, 2026, status);
      assert.ok(Math.abs(at.tax - federalOrdinaryTax(upper - 1, 2026, status).tax - rate) < .000001);
      assert.ok(Math.abs(federalOrdinaryTax(upper + 1, 2026, status).tax - at.tax - brackets[index + 1].rate) < .000001);
    }
  }
});
