import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTexasIncomeTax, type TexasIncomeTaxInput } from './texas-income-tax-calculations.ts';

const employee = (wages: number) => ({ wages, traditional: 0, roth: 0, cafeteria: 0 });
function estimate(wages: number, overrides: Partial<TexasIncomeTaxInput> = {}) {
  const result = calculateTexasIncomeTax({
    year: 2026, status: 'single', periods: 12, employee: employee(wages),
    deduction: 'standard', itemized: 0, adjustments: 0, credits: 0, ...overrides,
  }, 0, true);
  assert.equal(result.stateTax, 0);
  assert.equal(result.localTax, 0);
  return result;
}

test('Tennessee salary fixtures match federal liability, FICA and annual income after taxes', () => {
  for (const [year, wages, federalTax, fica, net] of [
    [2026, 30000, 142000, 229500, 2628500],
    [2026, 50000, 382000, 382500, 4235500],
    [2026, 75000, 767000, 573750, 6159250],
    [2026, 100000, 1317000, 765000, 7918000],
    [2026, 150000, 2473400, 1147500, 11379100],
    [2026, 200000, 3673400, 1433900, 14892700],
    [2026, 250000, 5130400, 1551400, 18318200],
    [2027, 75000, 738950, 573750, 6187300],
    [2027, 250000, 5038100, 1599760, 18362140],
    [2027, 0, 0, 0, 0],
  ]) {
    const result = estimate(wages, { year });
    assert.equal(result.federalTax, federalTax);
    assert.equal(result.socialSecurity + result.medicare + result.additionalMedicare, fica);
    assert.equal(result.afterTax, net);
  }
  const single = estimate(75000);
  assert.deepEqual([single.federal.taxableIncome, single.socialSecurity, single.medicare, single.totalTax], [58900, 465000, 108750, 1340750]);
  assert.equal(single.effectiveRate.toFixed(2), '17.88');
});

test('Tennessee joint filers apply Social Security ceilings independently', () => {
  const joint = (wages: number) => estimate(wages, { status: 'joint', spouse: employee(wages) });
  const regular = joint(75000);
  assert.deepEqual([regular.federal.taxableIncome, regular.federalTax, regular.socialSecurity, regular.medicare, regular.afterTax],
    [117800, 1534000, 930000, 217500, 12318500]);
  const higher = joint(150000);
  assert.deepEqual([higher.federal.taxableIncome, higher.federalTax, higher.socialSecurity, higher.medicare, higher.additionalMedicare, higher.afterTax],
    [267800, 4946800, 1860000, 435000, 45000, 22713200]);
  assert.equal(joint(210000).socialSecurity, 2287800);
});

test('Tennessee payroll checks each year’s wage ceiling and filing-status Medicare threshold', () => {
  for (const [year, ceiling, maxTax] of [[2026, 184500, 1143900], [2027, 192300, 1192260]]) {
    assert.equal(estimate(ceiling - 1, { year }).socialSecurity, maxTax - 6);
    assert.equal(estimate(ceiling, { year }).socialSecurity, maxTax);
    assert.equal(estimate(ceiling + 1, { year }).socialSecurity, maxTax);
    for (const [status, threshold, qualifyingSurvivingSpouse] of [
      ['single', 200000, false], ['joint', 250000, false], ['separate', 125000, false],
      ['head', 200000, false], ['joint', 200000, true],
    ] as const) {
      const options = { year, status, qualifyingSurvivingSpouse };
      assert.equal(estimate(threshold - 1, options).additionalMedicare, 0);
      assert.equal(estimate(threshold, options).additionalMedicare, 0);
      assert.equal(estimate(threshold + 1, options).additionalMedicare, 1);
    }
  }
});

test('Tennessee checks both sides of every federal bracket and each standard deduction', () => {
  const schedules = [
    [2026, 'single', false, 16100, [12400, 50400, 105700, 201775, 256225, 640600]],
    [2026, 'joint', false, 32200, [24800, 100800, 211400, 403550, 512450, 768700]],
    [2026, 'separate', false, 16100, [12400, 50400, 105700, 201775, 256225, 384350]],
    [2026, 'head', false, 24150, [17700, 67450, 105700, 201750, 256200, 640600]],
    [2026, 'joint', true, 32200, [24800, 100800, 211400, 403550, 512450, 768700]],
    [2027, 'single', false, 16600, [12800, 52025, 109125, 208325, 264550, 661375]],
    [2027, 'joint', false, 33200, [25600, 104050, 218250, 416650, 529100, 793650]],
    [2027, 'separate', false, 16600, [12800, 52025, 109125, 208325, 264550, 396825]],
    [2027, 'head', false, 24925, [18250, 69650, 109100, 208300, 264550, 661350]],
    [2027, 'joint', true, 33200, [25600, 104050, 218250, 416650, 529100, 793650]],
  ] as const;
  const rates = [10, 12, 22, 24, 32, 35, 37];
  for (const [year, status, qualifyingSurvivingSpouse, deduction, thresholds] of schedules) {
    const options = { year, status, qualifyingSurvivingSpouse };
    assert.equal(estimate(deduction, options).federalTax, 0);
    assert.equal(estimate(deduction + 1, options).federalTax, 10);
    thresholds.forEach((threshold, index) => {
      const wages = threshold + deduction;
      const at = estimate(wages, options);
      assert.equal(at.federalTax - estimate(wages - 1, options).federalTax, rates[index]);
      assert.equal(estimate(wages + 1, options).federalTax - at.federalTax, rates[index + 1]);
    });
  }
});

test('Tennessee deductions, credits, and pay periods preserve the separate wage bases', () => {
  const traditional = estimate(75000, { employee: { ...employee(75000), traditional: 5000 } });
  assert.deepEqual([traditional.federal.agi, traditional.federal.taxableIncome, traditional.federalTax, traditional.afterTax, traditional.cash],
    [70000, 53900, 657000, 6269250, 5769250]);
  const benefits = estimate(75000, { employee: { ...employee(75000), roth: 5000, cafeteria: 3000 } });
  assert.deepEqual([benefits.federalWages, benefits.ficaWages, benefits.deductions], [72000, 72000, 800000]);
  for (const [periods, expected] of [[52, 118447], [26, 236894], [24, 256635], [12, 513271], [1, 6159250]]) {
    assert.equal(estimate(75000, { periods }).periodicAfterTax, expected);
  }
  assert.equal(estimate(75000, { ageBlindnessConditions: 2 }).federal.deduction, 20200);
  assert.equal(estimate(75000, { year: 2027, status: 'joint', ageBlindnessConditions: 4 }).federal.deduction, 40000);
  assert.equal(estimate(75000, { status: 'joint', qualifyingSurvivingSpouse: true, ageBlindnessConditions: 2 }).federal.deduction, 35500);
  assert.equal(estimate(75000, { deduction: 'itemized', itemized: 20000, enhancedSeniorDeduction: 6000 }).federal.taxableIncome, 49000);
  const credits = estimate(75000, { credits: 10000, refundableCredits: 125 });
  assert.equal(credits.federal.nonrefundableApplied, 7670);
  assert.equal(credits.afterTax, 6938750);
  assert.equal(estimate(.30, { employee: { ...employee(.30), traditional: .10, cafeteria: .20 } }).federal.agi, 0);
  assert.equal(estimate(10).medicare, 15);
});
