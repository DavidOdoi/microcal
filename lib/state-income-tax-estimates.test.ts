import test from 'node:test';
import assert from 'node:assert/strict';
import { federalOrdinaryTax } from './federal-tax.ts';
import { estimateStateIncomeTax, southCarolinaIncomeAdjustedDeduction, stateIncomeTaxRules, type StateAdjustments, type StateIncomeTaxCode } from './state-income-tax-estimates.ts';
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

const ohioLocal = { workRate: 0, residentRate: 0, sameCity: true, columbusCredit: false, schoolRate: 0, schoolBase: 'traditional' as const };
const oregonLocal = { artsHousehold: false, artsAdults: 0 };

test('Ohio applies the $332 base, exemption bands and joint filing credit', () => {
  const single = estimate('ohio');
  assert.equal(single.stateTaxable, 72850);
  assert.equal(single.stateTax, 161900);
  assert.equal(single.cash, 5997350);
  assert.equal(estimate('ohio', { taxableOverride: 26050 }).stateTax, 0);
  assert.equal(estimate('ohio', { taxableOverride: 26051 }).stateTax, 33203);
  assert.equal(estimate('ohio', { taxableOverride: 50000 }).stateTax, 99063);
  assert.equal(estimate('ohio', {}, { status: 'joint', spouse: worker(75000) }).cash, 11973068);
  for (const [wages, exemption] of [[40000, 2400], [40001, 2150], [80000, 2150], [80001, 1900], [500000, 0]]) {
    assert.equal(estimate('ohio', {}, { employee: worker(wages) }).exemptions, exemption);
  }
  assert.equal(estimate('ohio', { claimedAsDependent: true }).exemptions, 0);
});

test('Ohio handles Columbus credits and both school district income bases', () => {
  const columbus = estimate('ohio', { ohio: { local: { ...ohioLocal, workRate: 1, residentRate: 2.5, sameCity: false, columbusCredit: true } } });
  assert.equal(columbus.localTax, 187500);
  const earned = estimate('ohio', { ohio: { local: { ...ohioLocal, schoolRate: 1, schoolBase: 'earned' } } });
  assert.equal(earned.localTax, 75000);
  const traditional = estimate('ohio', { ohio: { local: { ...ohioLocal, schoolRate: 1 } } });
  assert.equal(traditional.localTax, 72850);
  const reciprocal = estimate('ohio', { ohio: { employment: 'reciprocal', local: { ...ohioLocal, workRate: 2.5 } } });
  assert.equal(reciprocal.stateTax, 0);
  assert.equal(reciprocal.localTax, 187500);
  assert.equal(reciprocal.cash, null);
});

test('Oklahoma uses four marginal rates and independently evaluates exemptions', () => {
  for (const [wages, stateTax, cash] of [
    [30000, 80450, 2548050], [50000, 170450, 4065050], [75000, 282950, 5876300],
    [100000, 395450, 7522550], [150000, 620450, 10758650], [200000, 845450, 14047250], [250000, 1070450, 17247750],
  ]) {
    const result = estimate('oklahoma', {}, { employee: worker(wages) });
    assert.equal(result.stateTax, stateTax);
    assert.equal(result.cash, cash);
  }
  assert.equal(estimate('oklahoma', { dependents: 2 }, { status: 'joint', spouse: worker(75000) }).stateTax, 556900);
  assert.equal(estimate('oklahoma', { taxableOverride: 3751 }).stateTax, 3);
  assert.equal(estimate('oklahoma', { taxableOverride: 7201 }).stateTax, 10930);
  const senior = { oklahoma: { seniors: 1, blind: 0 } };
  assert.equal(estimate('oklahoma', senior, { employee: worker(15000) }).exemptions, 2000);
  assert.equal(estimate('oklahoma', senior, { employee: worker(15001) }).exemptions, 1000);
});

test('Oregon estimates state and payroll taxes and requires a worksheet amount in the subtraction phaseout', () => {
  for (const [wages, cash] of [[30000, 2440700], [50000, 3879700], [75000, 5600888], [100000, 7132838], [150000, 9993460]]) {
    assert.equal(estimate('oregon', {}, { employee: worker(wages) }).cash, cash);
  }
  const joint = estimate('oregon', {}, { status: 'joint', spouse: worker(75000) });
  assert.equal(joint.cash, 11144113);
  const retirement = estimate('oregon', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.equal(retirement.cash, 5245013);
  assert.equal(estimate('oregon', {}, { employee: worker(130000) }).stateTax, null);
  const options = { coveredHours: 2080, employerPaysWbf: false, local: oregonLocal };
  assert.notEqual(estimate('oregon', { oregon: { ...options, federalSubtraction: 6000 } }, { employee: worker(130000) }).cash, null);
  const capped = estimate('oregon', { oregon: options }, { employee: worker(250000) });
  assert.equal(capped.statePayrollDetails[1].cents, 110700);
  assert.equal(capped.statePayrollDetails[2].cents, 1872);
});

test('Oregon uses separate local taxable income for Metro and Preschool for All', () => {
  const options = { coveredHours: 0, employerPaysWbf: false, local: { ...oregonLocal, metroIncome: 150000, multnomahIncome: 150000, artsAdults: 1 } };
  const result = estimate('oregon', { oregon: options });
  assert.deepEqual(result.localTaxDetails.map(item => item.cents), [22000, 37500, 5000]);
  assert.equal(estimate('oregon', { oregon: { ...options, local: { ...oregonLocal, multnomahIncome: 300000 } } }).localTax, 337500);
});

test('Pennsylvania keeps state compensation separate and applies entered local taxes and unemployment contributions', () => {
  assert.equal(estimate('pennsylvania').cash, 5923750);
  const retirement = estimate('pennsylvania', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.equal(retirement.federalWages, 70000);
  assert.equal(retirement.stateTaxable, 75000);
  assert.equal(retirement.stateTax, 230250);
  assert.equal(retirement.statePayroll, 5250);
  const local = estimate('pennsylvania', { pennsylvania: { kind: 'eit', workRate: .5, residentRate: 1, servicesTax: 0 } });
  assert.equal(local.localTax, 75000);
  assert.equal(local.cash, 5848750);
  const philly = estimate('pennsylvania', { pennsylvania: { kind: 'philadelphia', workRate: 3.4, residentRate: 1, wages: 50000, servicesTax: 52 } });
  assert.equal(philly.localTax, 175200);
});

test('Rhode Island reproduces the six 2026 salary fixtures', () => {
  const fixtures = [
    [30000, 142000, 50813, 33000, 2544688],
    [50000, 382000, 125813, 55000, 4054688],
    [75000, 767000, 219563, 82500, 5857188],
    [100000, 1317000, 314813, 110000, 7493188],
    [150000, 2473400, 552313, 110000, 10716788],
    [200000, 3673400, 789813, 110000, 13992888],
  ];
  for (const [salary, federal, state, tdi, cash] of fixtures) {
    const result = estimate('rhode-island', {}, { employee: worker(salary) });
    assert.deepEqual([result.federalTax, result.stateTax, result.statePayroll, result.cash], [federal, state, tdi, cash], String(salary));
  }
});

test('Rhode Island applies disability insurance per worker and uses a separate retirement-adjusted wage base', () => {
  const joint = estimate('rhode-island', {}, { status: 'joint', spouse: worker(75000) });
  assert.equal(joint.stateTaxable, 117100);
  assert.equal(joint.stateTax, 474175);
  assert.equal(joint.statePayroll, 165000);
  assert.equal(joint.cash, 11679325);
  const retirement = estimate('rhode-island', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.equal(retirement.statePayroll, 77000);
  assert.equal(retirement.afterTax, 5991438);
  assert.equal(retirement.cash, 5491438);
  const capped = estimate('rhode-island', {}, { employee: worker(150000), status: 'joint', spouse: worker(200000) });
  assert.equal(capped.statePayroll, 220000);
  const overrides = estimate('rhode-island', { payroll: 450, rhodeIsland: { coveredWages: 0 } });
  assert.equal(overrides.statePayroll, 45000);
});

test('Rhode Island phaseouts step at both years’ published boundaries', () => {
  for (const [year, start, step, deduction, exemption] of [[2026, 261000, 7450, 11200, 5250], [2027, 269550, 7700, 11550, 5400]]) {
    for (const [agi, retained] of [[start, 100], [start + 1, 80], [start + step, 80], [start + step + 1, 60], [start + step * 4, 20], [start + step * 4 + 1, 0]]) {
      const result = estimate('rhode-island', { rhodeIsland: { modifiedAgi: agi } }, { year, employee: worker(agi) });
      assert.equal(result.riAllowancePercent, retained);
      assert.equal(result.deduction, deduction * retained / 100);
      assert.equal(result.exemptions, exemption * retained / 100);
    }
  }
});

test('Rhode Island estimates 2027 state tax and surtax while 2027 take-home is unavailable', () => {
  const result = estimate('rhode-island', { taxableOverride: 1200000 }, { year: 2027, status: 'separate' });
  assert.equal(result.deduction, 11575);
  assert.equal(result.surtax, 2000);
  assert.equal(result.stateTax, 7064538);
  assert.equal(estimate('rhode-island', { taxableOverride: 186450 }).riReturnTax, 8035.88);
  assert.equal(estimate('rhode-island', { taxableOverride: 192550 }, { year: 2027 }).riReturnTax, 8299.13);
  assert.equal(result.cash, null);
  assert.equal(estimate('rhode-island', { taxableOverride: 1000000 }, { year: 2027 }).surtax, 0);
  assert.equal(estimate('rhode-island', { taxableOverride: 1200000 }).surtax, 0);
});

test('Rhode Island calculates the 2026 credit only from a qualifying federal EITC amount', () => {
  const withCredit = estimate('rhode-island', { rhodeIsland: { federalEitc: 2000 } }, { employee: worker(10000) });
  assert.equal(withCredit.riEitc, 320);
  assert.equal(withCredit.stateTax, -32000);
  assert.equal(estimate('rhode-island', { rhodeIsland: { federalEitc: 2000 } }, { year: 2027 }).riEitc, 0);
});

test('South Carolina models all seven 2026 salary examples with its new deduction and tax brackets', () => {
  const salaryExamples = [
    [30000, 15000, 142000, 29850, 229500, 2598650],
    [50000, 12280, 382000, 99921, 382500, 4135579],
    [75000, 5460, 767000, 265703, 573750, 5893547],
    [100000, 0, 1317000, 424400, 765000, 7493600],
    [150000, 0, 2473400, 684900, 1147500, 10694200],
    [200000, 0, 3673400, 945400, 1433900, 13947300],
    [250000, 0, 5130400, 1205900, 1551400, 17112300],
  ];
  for (const [salary, deduction, federal, state, fica, cash] of salaryExamples) {
    const result = estimate('south-carolina', {}, { employee: worker(salary) });
    assert.deepEqual([result.deduction, result.federalTax, result.stateTax, result.socialSecurity + result.medicare + result.additionalMedicare, result.cash],
      [deduction, federal, state, fica, cash], String(salary));
  }
});

test('South Carolina rounds the SCIAD reduction down for each filing group', () => {
  const schedules = [
    ['single', 15000, 40000, 95000],
    ['separate', 15000, 40000, 95000],
    ['joint', 30000, 80000, 190000],
    ['head', 22500, 60000, 142500],
  ] as const;
  for (const [status, maximum, start, end] of schedules) {
    for (const [agi, expected] of [[start, maximum], [start + 1, maximum], [start + 110, maximum - 30], [end - 1, 10], [end, 0], [end + 1, 0]]) {
      assert.deepEqual(southCarolinaIncomeAdjustedDeduction(agi, status),
        { maximum, reduction: maximum - expected, deduction: expected });
    }
  }
  const survivingSpouse = estimate('south-carolina', {}, { status: 'joint', qualifyingSurvivingSpouse: true });
  assert.equal(survivingSpouse.deduction, 30000);
});

test('South Carolina applies separate federal and state deductions, per-worker FICA, and dependent exemptions', () => {
  const joint = estimate('south-carolina', {}, { status: 'joint', spouse: worker(75000) });
  assert.deepEqual([joint.deduction, joint.federalTax, joint.stateTaxable, joint.stateTax, joint.cash],
    [10910, 1534000, 139090, 628059, 11690441]);
  const retirement = estimate('south-carolina', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.deepEqual([retirement.deduction, retirement.federal.taxableIncome, retirement.stateTax, retirement.afterTax, retirement.cash],
    [6820, 53900, 232568, 6036682, 5536682]);
  const dependents = estimate('south-carolina', { dependents: 2 });
  assert.equal(dependents.exemptions, 10080);
  assert.equal(dependents.stateTax, 213187);
  const changed = estimate('south-carolina', { addbacks: 2000, adjustments: 500, credits: 100, refundable: 25 });
  assert.deepEqual([changed.deduction, changed.stateTaxable, changed.appliedNonrefundable, changed.refundable],
    [5460, 71040, 100, 25]);
  assert.throws(() => estimate('south-carolina', {}, { year: 2027 }), /2026 tax year/);
});

test('South Carolina keeps the $30,000 bracket continuous and shows the impact of a shrinking deduction', () => {
  for (const [taxableOverride, expected] of [[0, 0], [29999, 596.9801], [30000, 597], [30001, 597.0521], [50000, 1639]]) {
    const result = estimate('south-carolina', { taxableOverride });
    assert.ok(Math.abs(result.grossStateTax - expected) < .000001);
  }
  const result = estimate('south-carolina');
  assert.equal(result.marginalRate, 5.21);
  assert.ok(result.scMarginalRate && Math.abs(result.scMarginalRate - 6.6167) < .000001);
});

test('South Dakota salary examples have zero state, local, and employee state payroll taxes', () => {
  const salaries = [
    [30000, 142000, 229500, 2628500], [50000, 382000, 382500, 4235500],
    [75000, 767000, 573750, 6159250], [100000, 1317000, 765000, 7918000],
    [150000, 2473400, 1147500, 11379100], [200000, 3673400, 1433900, 14892700],
    [250000, 5130400, 1551400, 18318200], [0, 0, 0, 0],
  ];
  for (const [wages, federal, fica, cash] of salaries) {
    const r = estimate('south-dakota', {}, { employee: worker(wages) });
    assert.deepEqual([r.federalTax, r.socialSecurity + r.medicare + r.additionalMedicare, r.cash, r.stateTax, r.localTax, r.statePayroll],
      [federal, fica, cash, 0, 0, 0], String(wages));
  }
});

test('South Dakota supports the 2027 federal schedule and a separate Social Security ceiling per spouse', () => {
  const single = estimate('south-dakota', {}, { year: 2027 });
  assert.deepEqual([single.federal.deduction, single.federal.taxableIncome, single.federalTax, single.cash], [16600, 58400, 738950, 6187300]);
  const high = estimate('south-dakota', {}, { year: 2027, employee: worker(250000) });
  assert.deepEqual([high.federalTax, high.socialSecurity, high.medicare, high.additionalMedicare, high.cash],
    [5038100, 1192260, 362500, 45000, 18362140]);
  const joint = estimate('south-dakota', {}, { status: 'joint', spouse: worker(75000) });
  assert.equal(joint.cash, 12318500);
  const highJoint = estimate('south-dakota', {}, { status: 'joint', employee: worker(150000), spouse: worker(150000) });
  assert.deepEqual([highJoint.socialSecurity, highJoint.medicare, highJoint.additionalMedicare, highJoint.cash], [1860000, 435000, 45000, 22713200]);
  const cappedJoint = estimate('south-dakota', {}, { year: 2027, status: 'joint', employee: worker(200000), spouse: worker(200000) });
  assert.equal(cappedJoint.socialSecurity, 2 * 1192260);
  const traditional = estimate('south-dakota', {}, { employee: { ...worker(75000), traditional: 5000 } });
  assert.deepEqual([traditional.federal.agi, traditional.federalTax, traditional.afterTax, traditional.cash], [70000, 657000, 6269250, 5769250]);
});

test('South Dakota applies filing-status Medicare thresholds in both years', () => {
  const cases = [
    ['single', 200000, false], ['head', 200000, false], ['joint', 250000, false],
    ['separate', 125000, false], ['joint', 200000, true],
  ] as const;
  for (const year of [2026, 2027]) {
    for (const [status, threshold, qualifyingSurvivingSpouse] of cases) {
      const r = estimate('south-dakota', {}, { year, status, qualifyingSurvivingSpouse, employee: worker(threshold) });
      assert.equal(r.additionalMedicare, 0);
      assert.equal(estimate('south-dakota', {}, {
        year, status, qualifyingSurvivingSpouse, employee: worker(threshold + 100),
      }).additionalMedicare, 90);
      const standardDeduction = year === 2026
        ? { single: 16100, joint: 32200, separate: 16100, head: 24150 }
        : { single: 16600, joint: 33200, separate: 16600, head: 24925 };
      assert.equal(r.federal.deduction, standardDeduction[status]);
    }
    const cap = year === 2026 ? 184500 : 192300;
    const tax = (wages: number) => estimate('south-dakota', {}, { year, employee: worker(wages) }).socialSecurity;
    assert.equal(tax(cap) - tax(cap - 100), 620);
    assert.equal(tax(cap + 100), tax(cap));
  }
});

test('South Dakota keeps federal tax visible and omits combined take-home for cross-border work', () => {
  const r = estimate('south-dakota', { southDakotaWorksOutOfState: true });
  assert.equal(r.stateTax, 0);
  assert.equal(r.federalTax, 767000);
  assert.equal(r.totalTax, null);
  assert.equal(r.cash, null);
  assert.equal(r.periodicCash, null);
  assert.match(r.takeHomeUnavailable ?? '', /work state/);
});

test('federal tax changes marginal rates continuously at the 2026 and 2027 bracket boundaries', () => {
  const schedules = [
    [2026, 'single', [12400, 50400, 105700, 201775, 256225, 640600]],
    [2026, 'joint', [24800, 100800, 211400, 403550, 512450, 768700]],
    [2026, 'separate', [12400, 50400, 105700, 201775, 256225, 384350]],
    [2026, 'head', [17700, 67450, 105700, 201750, 256200, 640600]],
    [2027, 'single', [12800, 52025, 109125, 208325, 264550, 661375]],
    [2027, 'joint', [25600, 104050, 218250, 416650, 529100, 793650]],
    [2027, 'separate', [12800, 52025, 109125, 208325, 264550, 396825]],
    [2027, 'head', [18250, 69650, 109100, 208300, 264550, 661350]],
  ] as const;
  const rates = [.1, .12, .22, .24, .32, .35, .37];
  for (const [year, status, limits] of schedules) {
    limits.forEach((threshold, index) => {
      const below = federalOrdinaryTax(threshold - 100, year, status);
      const at = federalOrdinaryTax(threshold, year, status);
      const above = federalOrdinaryTax(threshold + 100, year, status);
      assert.equal(below.marginalRate, rates[index]);
      assert.equal(at.marginalRate, rates[index + 1]);
      assert.ok(Math.abs(at.tax - below.tax - 100 * rates[index]) < .000001);
      assert.ok(Math.abs(above.tax - at.tax - 100 * rates[index + 1]) < .000001);
    });
  }
});
