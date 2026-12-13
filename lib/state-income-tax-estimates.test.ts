import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateStateIncomeTax, stateIncomeTaxRules, type StateAdjustments, type StateIncomeTaxCode } from './state-income-tax-estimates.ts';
import type { TexasIncomeTaxInput } from './texas-income-tax-calculations.ts';

const worker = (wages: number) => ({ wages, traditional: 0, roth: 0, cafeteria: 0 });
const base: TexasIncomeTaxInput = {
  employee: worker(75000), status: 'single', year: 2026, periods: 12, deduction: 'standard', itemized: 0, adjustments: 0, credits: 0,
};
const defaults: StateAdjustments = {
  dependents: 0, adjustments: 0, addbacks: 0, refundable: 0, localRate: 0,
  employeeOvertime: 0, spouseOvertime: 0, tips: 0, recapture: 0, dividend: 0,
};
const estimate = (code: StateIncomeTaxCode, extra: Partial<StateAdjustments> = {}, input: Partial<TexasIncomeTaxInput> = {}) =>
  estimateStateIncomeTax(code, { ...base, ...input }, { ...defaults, ...extra });

test('all state models have finite results or flag Idaho’s missing threshold', () => {
  for (const code of Object.keys(stateIncomeTaxRules) as StateIncomeTaxCode[]) {
    const result = estimate(code);
    if (code === 'idaho') {
      assert.equal(result.stateTax, null);
      assert.equal(result.cash, null);
    } else {
      assert.ok(result.stateTax !== null && Number.isFinite(result.stateTax), code);
      assert.ok(result.cash !== null && result.cash > 0, code);
    }
    assert.equal(result.federalTax, 767000, code);
  }
});

test('employee Alaska unemployment and a taxable dividend affect separate wage bases', () => {
  const result = estimate('alaska', { dividend: 1000 });
  assert.equal(result.stateTax, 0);
  assert.equal(result.statePayroll, 27100);
  assert.equal(result.socialSecurity, 465000);
  assert.equal(result.federalTax, 789000);
  assert.equal(result.cash, 6210150);
});

test('Idaho computes state tax only after the user enters an official threshold', () => {
  assert.equal(estimate('idaho', { threshold: 4811 }).stateTax, 286672);
});

test('Minnesota phases out exemptions and applies employee Paid Leave per worker', () => {
  const result = estimate('minnesota');
  assert.equal(result.stateTax, 357661);
  assert.equal(result.statePayroll, 33000);
  assert.equal(estimate('minnesota', {}, { employee: worker(300000) }).deduction, 13632);
  assert.equal(estimate('minnesota', { dependents: 2 }, { employee: worker(250000) }).exemptions, 9964);
  assert.equal(estimate('minnesota', { payrollRate: .2 }, { status: 'joint', employee: worker(250000), spouse: worker(200000) }).statePayroll, 73800);
});

test('Mississippi applies one zero-rate band per qualifying spouse in the split estimate', () => {
  assert.equal(estimate('mississippi').stateTax, 226800);
  const joint = estimate('mississippi', {}, { status: 'joint', employee: worker(50000), spouse: worker(30000) });
  assert.equal(joint.stateTax, 173600);
  assert.equal(estimate('mississippi', { taxableOverride: 10000 }).stateTax, 0);
});

test('Missouri uses its rounded annual bracket base and keeps local earnings tax separate', () => {
  const result = estimate('missouri', { localRate: 1 });
  assert.equal(result.stateTax, 253373);
  assert.equal(result.localTax, 75000);
  assert.equal(estimate('missouri', { taxableOverride: 10000 }).stateTax, 28951);
});

test('Montana applies the upper rate only after the filing status threshold', () => {
  assert.equal(estimate('montana').stateTax, 287660);
  assert.equal(estimate('montana', { taxableOverride: 47500 }).stateTax, 223250);
  assert.equal(estimate('montana', { taxableOverride: 47600 }).stateTax, 223815);
});

test('Nevada and New Hampshire have no employee state tax or mandatory state contributions', () => {
  for (const code of ['nevada', 'new-hampshire'] as const) {
    const result = estimate(code);
    assert.equal(result.stateTax, 0);
    assert.equal(result.localTax, 0);
    assert.equal(result.statePayroll, 0);
    assert.equal(result.cash, 6159250);
  }
  const premiums = estimate('new-hampshire', { voluntaryPremiums: 500 });
  assert.equal(premiums.deductions, 50000);
  assert.equal(premiums.cash, 6109250);
});

const ordinaryNewJersey = {
  federalOnlyRetirement: 0, extraExemptions: 0, propertyDeduction: 0, claimPropertyCredit: false,
  governmentCoverage: false, spouseGovernmentCoverage: false,
};

test('New Jersey separates federal wages, state exemptions and four employee insurance contributions', () => {
  const result = estimate('new-jersey');
  assert.equal(result.stateTaxable, 74000);
  assert.equal(result.stateTax, 259600);
  assert.deepEqual(result.statePayrollDetails.map(program => program.cents), [17136, 1904, 14250, 17250]);
  assert.equal(result.cash, 5849110);
  const retirement = { employee: { ...worker(75000), traditional: 5000 } };
  assert.equal(estimate('new-jersey', {}, retirement).cash, 5486735);
  const federalOnly = estimate('new-jersey', { newJersey: { ...ordinaryNewJersey, federalOnlyRetirement: 5000 } }, retirement);
  assert.equal(federalOnly.federalWages, 70000);
  assert.equal(federalOnly.stateTaxable, 74000);
  assert.equal(federalOnly.statePayroll, 50540);
});

test('New Jersey applies the gross income threshold before exemptions and uses joint rates and per-worker insurance caps', () => {
  assert.equal(estimate('new-jersey', {}, { employee: worker(10000) }).stateTax, 0);
  assert.equal(estimate('new-jersey', {}, { employee: worker(10001) }).stateTax, 12601);
  const joint = estimate('new-jersey', {}, { status: 'joint', spouse: worker(75000) });
  assert.equal(joint.stateTax, 540200);
  assert.equal(joint.statePayroll, 101080);
  assert.equal(joint.cash, 11677220);
  const capped = estimate('new-jersey', {}, { status: 'joint', employee: worker(250000), spouse: worker(250000) });
  assert.equal(capped.statePayroll, 181804);
  const government = estimate('new-jersey', { newJersey: { ...ordinaryNewJersey, governmentCoverage: true } });
  assert.equal(government.statePayrollDetails[0].cents, 3696);
});

test('New Jersey property tax deduction and refundable credit are mutually exclusive', () => {
  const deduction = { ...ordinaryNewJersey, propertyDeduction: 10000 };
  assert.equal(estimate('new-jersey', { newJersey: deduction }).stateTax, 204350);
  assert.equal(estimate('new-jersey', { newJersey: { ...deduction, claimPropertyCredit: true } }).stateTax, 254600);
  assert.equal(estimate('new-jersey', { dependents: 2 }).stateTax, 243025);
});

test('New Mexico applies the exemption phaseout and the dependent deduction only to eligible filers', () => {
  assert.equal(estimate('new-mexico').cash, 5923320);
  const lowIncome = estimate('new-mexico', {}, { employee: worker(30000) });
  assert.equal(lowIncome.exemptions, 1000);
  assert.equal(lowIncome.stateTax, 31930);
  assert.equal(estimate('new-mexico', {}, { employee: worker(36667) }).exemptions, 0);
  assert.equal(estimate('new-mexico', { claimedAsDependent: true }, { employee: worker(30000) }).exemptions, 0);
  const joint = { status: 'joint' as const, spouse: worker(75000) };
  assert.equal(estimate('new-mexico', {}, joint).stateTax, 496120);
  assert.equal(estimate('new-mexico', { dependents: 1 }, joint).stateTax, 496120);
  assert.equal(estimate('new-mexico', { dependents: 3 }, joint).stateTax, 456920);
  assert.equal(estimate('new-mexico', { dependents: 3 }).stateTax, 235930);
});

test('New York salary estimates match the 2026 state brackets and per-worker insurance caps', () => {
  for (const [wages, stateTax, payroll, cash] of [
    [30000, 102300, 16080, 2510120],
    [50000, 210300, 24720, 4000480],
    [75000, 345300, 35520, 5778430],
    [100000, 485975, 44311, 7387714],
  ]) {
    const result = estimate('new-york', {}, { employee: worker(wages) });
    assert.equal(result.stateTax, stateTax);
    assert.equal(result.statePayroll, payroll);
    assert.equal(result.cash, cash);
  }
  const joint = estimate('new-york', {}, { status: 'joint', employee: worker(150000), spouse: worker(150000) });
  assert.deepEqual(joint.statePayrollDetails.map(program => program.cents), [82382, 6240]);
  const partYearEmployment = estimate('new-york', { newYork: { residence: 'other', work: 'other', disabilityWeeks: 26 } });
  assert.equal(partYearEmployment.statePayrollDetails[1].cents, 1560);
  const sponsoredCoverage = estimate('new-york', { newYork: { residence: 'other', work: 'other', paidFamilyLeave: 0, disability: 0 } });
  assert.equal(sponsoredCoverage.statePayroll, 0);
});

test('New York distinguishes NYC residency, Yonkers residency, and Yonkers-source earnings', () => {
  const city = estimate('new-york', { newYork: { residence: 'nyc', work: 'other' } });
  assert.equal(city.localTax, 247209);
  assert.equal(city.cash, 5531221);
  assert.equal(estimate('new-york', { newYork: { residence: 'other', work: 'nyc' } }).localTax, 0);
  const yonkers = estimate('new-york', { newYork: { residence: 'yonkers', work: 'yonkers' } });
  assert.equal(yonkers.localTax, 57838);
  assert.equal(yonkers.cash, 5720592);
  const commuter = estimate('new-york', { newYork: { residence: 'other', work: 'yonkers', yonkersEarnings: 35000 } });
  assert.equal(commuter.localTax, 17500);
  assert.equal(estimate('new-york', { newYork: { residence: 'other', work: 'yonkers' } }).cash, null);
  assert.equal(estimate('new-york', { newYork: { residence: 'other', work: 'yonkers', yonkersEarnings: 0 } }).localTax, 0);
});

test('New York preserves separate state deductions and blocks unsupported state liability estimates', () => {
  assert.equal(estimate('new-york', { dependents: 2 }).stateTax, 334500);
  assert.equal(estimate('new-york', { claimedAsDependent: true }).deduction, 3100);
  const retirement = estimate('new-york', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.equal(retirement.cash, 5415430);
  assert.notEqual(estimate('new-york', {}, { employee: worker(107650) }).stateTax, null);
  const high = estimate('new-york', {}, { employee: worker(107651) });
  assert.equal(high.stateTax, null);
  assert.equal(high.cash, null);
  assert.match(high.stateTaxUnavailable ?? '', /supplemental tax worksheet/);
  const nonresident = estimate('new-york', { newYork: { residence: 'nonresident', work: 'nyc' } });
  assert.equal(nonresident.stateTax, null);
  assert.equal(nonresident.localTax, 0);
});

test('North Dakota 2026 salary examples apply the federal deduction once and preserve federal payroll taxes', () => {
  for (const [wages, stateTax, payroll, cash] of [
    [30000, 0, 229500, 2628500],
    [50000, 0, 382500, 4235500],
    [75000, 18184, 573750, 6141066],
    [100000, 66934, 765000, 7851066],
    [150000, 164434, 1147500, 11214666],
    [200000, 261934, 1433900, 14630766],
  ]) {
    const result = estimate('north-dakota', {}, { employee: worker(wages) });
    assert.equal(result.stateTaxable, result.federal.taxableIncome);
    assert.equal(result.stateTax, stateTax);
    assert.equal(result.socialSecurity + result.medicare + result.additionalMedicare, payroll);
    assert.equal(result.statePayroll, 0);
    assert.equal(result.cash, cash);
  }

  const joint = estimate('north-dakota', {}, { status: 'joint', spouse: worker(75000) });
  assert.equal(joint.stateTax, 68250);
  assert.equal(joint.cash, 12250250);
  assert.equal(estimate('north-dakota', {}, { status: 'head' }).stateTax, 0);
  assert.equal(estimate('north-dakota', {}, { status: 'separate' }).stateTax, 34125);

  const surviving = estimate('north-dakota', {}, {
    status: 'joint', qualifyingSurvivingSpouse: true, employee: worker(220000),
  });
  assert.equal(surviving.federal.deduction, 32200);
  assert.equal(surviving.zeroRateLimit, 82800);
  assert.equal(surviving.additionalMedicare, 18000);
  assert.throws(() => estimate('north-dakota', {}, { year: 2027 }), /2026 tax year/);
  assert.equal(estimate('north-dakota', {}, { employee: worker(0) }).cash, 0);
});

test('North Dakota applies the 0% threshold and the published upper-bracket base tax for each filing status', () => {
  for (const [status, zeroLimit, topStart, baseCents] of [
    ['single', 49575, 250400, 391609],
    ['joint', 82800, 304850, 432998],
    ['separate', 41400, 152425, 216499],
    ['head', 66400, 277600, 411840],
  ] as const) {
    assert.equal(estimate('north-dakota', { taxableOverride: zeroLimit }, { status }).stateTax, 0);
    assert.equal(estimate('north-dakota', { taxableOverride: zeroLimit + 1 }, { status }).stateTax, 2);
    assert.equal(estimate('north-dakota', { taxableOverride: topStart }, { status }).stateTax, baseCents);
    assert.equal(estimate('north-dakota', { taxableOverride: topStart + 1 }, { status }).stateTax, baseCents + 3);
  }
  assert.equal(estimate('north-dakota', { taxableOverride: 300000 }).stateTax, 515609);
});

test('North Dakota handles state adjustments, itemizing, retirement deductions and credits independently', () => {
  const adjusted = estimate('north-dakota', { addbacks: 1000, adjustments: 500 });
  assert.equal(adjusted.stateTaxable, 59400);
  assert.equal(adjusted.stateTax, 19159);
  assert.equal(estimate('north-dakota', {}, { deduction: 'itemized', itemized: 20000 }).stateTaxable, 55000);
  const retirement = estimate('north-dakota', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.equal(retirement.stateTaxable, 53900);
  assert.equal(retirement.stateTax, 8434);
  assert.equal(retirement.cash, 5760816);
  assert.equal(estimate('north-dakota', { credits: 500, refundable: 30 }).stateTax, -3000);
});

test('North Dakota reciprocity excludes confirmed wages and withholds an incomplete combined take-home estimate', () => {
  const reciprocal = estimate('north-dakota', { northDakotaEmployment: 'reciprocal-wages' });
  assert.equal(reciprocal.stateTax, 0);
  assert.equal(reciprocal.federalTax, 767000);
  assert.equal(reciprocal.cash, null);
  assert.match(reciprocal.takeHomeUnavailable ?? '', /Minnesota or Montana taxes/);
  const interstate = estimate('north-dakota', { northDakotaEmployment: 'resident-interstate' });
  assert.equal(interstate.stateTax, 18184);
  assert.equal(interstate.cash, null);
  const nonresident = estimate('north-dakota', { northDakotaEmployment: 'other-nonresident' });
  assert.equal(nonresident.stateTax, null);
  assert.match(nonresident.stateTaxUnavailable ?? '', /allocation/);
});
