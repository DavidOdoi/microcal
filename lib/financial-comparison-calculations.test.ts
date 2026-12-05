import assert from 'node:assert/strict';
import test from 'node:test';
import { batchEstimators } from '../content/comparisons/batch/estimators.ts';
import { evaluateComparisonEstimate, annualSubscriptionCost, businessSoftwareCost, compareMembership, compareRetirementMatch, compareTradingContracts, paymentCostCents, comparisonInvestmentFees, projectComparisonSavings, rateReviewStatus } from './financial-comparison-calculations.ts';

const base = { principal: 10_000, apy: 3.30, years: 1, contribution: 0, monthlyFee: 0 };
const cents = (amount: number) => Math.round(amount * 100) / 100;

test('savings projections match the supplied one-year examples and two-year compounding', () => {
  for (const [principal, aInterest, bInterest, difference] of [[10_000, 330, 355, 25], [25_000, 825, 887.50, 62.50]]) {
    const a = projectComparisonSavings({ ...base, principal })!;
    const b = projectComparisonSavings({ ...base, principal, apy: 3.55 })!;
    assert.equal(cents(a.interest), aInterest);
    assert.equal(cents(b.interest), bInterest);
    assert.equal(cents(b.net - a.net), difference);
  }
  assert.equal(cents(projectComparisonSavings({ ...base, apy: 5, years: 2 })!.balance), 11_025);
});

test('contributions arrive at month end and externally paid fees affect net benefit only', () => {
  const report = projectComparisonSavings({ ...base, principal: 0, apy: 12, contribution: 100, monthlyFee: 10 })!;
  const monthly = Math.expm1(Math.log1p(.12) / 12);
  const expected = Array.from({ length: 12 }, (_, i) => 100 * (1 + monthly) ** i).reduce((sum, amount) => sum + amount, 0);
  assert.equal(cents(report.balance), cents(expected));
  assert.equal(report.fees, 120);
  assert.equal(cents(report.net), cents(expected - 1200 - 120));
  assert.deepEqual(report.growth.map(row => row.year), [0, 1]);
});

test('the higher savings tier is capped as the balance grows', () => {
  const report = projectComparisonSavings({ ...base, principal: 30_000, tier: { apy: 4.70, cap: 20_000 }, monthlyFee: 10 })!;
  assert.ok(report.interest > 1250 && report.interest < 1300);
  assert.ok(report.interest < 30_000 * .047);
  assert.equal(report.fees, 120);
});

test('membership models the cap at, below and above the tier boundary', () => {
  const tier = { apy: 4.70, cap: 20_000 };
  const result = compareMembership(20_000, 3.30, 3.55, tier, 10)!;
  assert.equal(result.gross, 940);
  assert.equal(result.net, 820);
  assert.equal(result.base, 660);
  assert.equal(result.other, 710);
  assert.equal(cents(result.baseBreakEven!), 8571.43);
  assert.equal(cents(result.otherBreakEven!), 10434.78);
  assert.equal(compareMembership(10_000, 3.30, 3.55, tier, 10)!.gross, 470);
  assert.equal(compareMembership(25_000, 3.30, 3.55, tier, 10)!.gross, 1105);
  assert.equal(compareMembership(25_000, 3.30, 5, tier, 10)!.otherBreakEven, null);
});

test('investment costs keep advisory fees separate from fund costs', () => {
  assert.equal(comparisonInvestmentFees(10_000, .25, 0, 1)!.advisoryCost, 25);
  const report = comparisonInvestmentFees(100_000, .25, .10, 5)!;
  assert.equal(report.advisoryCost, 250);
  assert.equal(report.fundCost, 100);
  assert.equal(report.totalCost, 1750);
});

test('zero values work and missing or invalid model inputs have no result', () => {
  const zero = projectComparisonSavings({ ...base, principal: 0, apy: 0 })!;
  assert.equal(zero.net, 0);
  assert.equal(comparisonInvestmentFees(0, 0, 0, 1)!.totalCost, 0);
  assert.equal(projectComparisonSavings({ ...base, apy: NaN }), null);
  assert.equal(projectComparisonSavings({ ...base, apy: 101 }), null);
  assert.equal(projectComparisonSavings({ ...base, monthlyFee: -1 }), null);
  assert.equal(projectComparisonSavings({ ...base, years: 1.5 }), null);
  assert.equal(projectComparisonSavings({ ...base, tier: { apy: 5, cap: -1 } }), null);
  assert.equal(comparisonInvestmentFees(1000, Infinity, 0, 1), null);
  assert.equal(compareMembership(1000, .25, 4, { apy: 5, cap: 1 }, -1), null);
});

test('rate freshness uses only real verification dates and the configured interval', () => {
  assert.equal(rateReviewStatus(undefined, 7, '2026-12-05'), 'unverified');
  assert.equal(rateReviewStatus('2026-12-06', 7, '2026-12-05'), 'unverified');
  assert.equal(rateReviewStatus('2026-11-28', 7, '2026-12-05'), 'current');
  assert.equal(rateReviewStatus('2026-11-27', 7, '2026-12-05'), 'stale');
});

test('broker contract charges match the supplied fixtures and Gold billing thresholds', () => {
  const billing = { monthlyCents: 500, annualCents: 5000 };
  for (const [contracts, standard, gold] of [[0, 0, 5000], [100, 5000, 8500], [250, 12500, 13750],
    [333, 16650, 16655], [334, 16700, 16690], [400, 20000, 19000], [500, 25000, 22500], [1000, 50000, 40000]]) {
    const actual = compareTradingContracts(contracts, [50, 50], 35, annualSubscriptionCost(billing, 'annual'))!;
    assert.deepEqual([actual.firstCost, actual.standardCost, actual.goldCost, actual.breakEven], [standard, standard, gold, 334]);
  }
  const monthly = compareTradingContracts(400, [50, 50], 35, annualSubscriptionCost(billing, 'monthly'), 1235)!;
  assert.deepEqual([monthly.breakEven, monthly.membershipCents, monthly.extraCents, monthly.savings], [400, 6000, 1235, 0]);
  for (const contracts of [-1, 1.5, NaN]) assert.equal(compareTradingContracts(contracts, [50, 50], 35, 5000), null);
  assert.equal(compareTradingContracts(100, [50, 50], 50, 5000)?.breakEven, null);
});

test('IRA match examples keep membership external and preserve negative net benefits', () => {
  for (const [contribution, standard, gold, goldNet, additional] of [
    [1000, 10, 30, -20, -30], [2500, 25, 75, 25, 0], [3000, 30, 90, 40, 10],
    [5000, 50, 150, 100, 50], [7500, 75, 225, 175, 100],
  ]) {
    const match = compareRetirementMatch(contribution * 100, 100, 300, 5000)!;
    assert.deepEqual([match.standardMatch, match.goldMatch, match.goldNet, match.additionalNet, match.breakEven],
      [standard * 100, gold * 100, goldNet * 100, additional * 100, 250000]);
  }
  assert.equal(compareRetirementMatch(300000, 100, 300, 6000)?.breakEven, 300000);
  assert.equal(compareRetirementMatch(-1, 100, 300, 5000), null);
});

const dubsadoAch = { basisPoints: 80, fixedCents: 0, capCents: 500 };
const honeybookAch = { basisPoints: 150, fixedCents: 0 };
const premier = { monthlyCents: 5500, annualCents: 52500 };
const essentials = { monthlyCents: 5900, annualCents: 58800 };
const pricing = { billing: 'annual' as const, additionalCents: 0, firstYearDiscountCents: 0 };

test('US ACH fixtures apply the cap per payment and round half cents up', () => {
  for (const [amount, dubsado, honeybook] of [[100, 80, 150], [250, 200, 375], [500, 400, 750],
    [625, 500, 938], [1000, 500, 1500], [2500, 500, 3750], [5000, 500, 7500]]) {
    assert.equal(paymentCostCents(amount * 100, dubsadoAch), dubsado);
    assert.equal(paymentCostCents(amount * 100, honeybookAch), honeybook);
  }
  for (const [bp, fixed, expected] of [[440, 30, 4430], [340, 9, 3409], [270, 10, 2710]]) {
    assert.equal(paymentCostCents(100000, { basisPoints: bp, fixedCents: fixed }), expected);
  }
  assert.equal(paymentCostCents(-1, dubsadoAch), null);
});

test('annual software models match the comparison examples and monthly billing prices', () => {
  for (const [count, amount, first, second] of [[0, 0, 525, 588], [100, 500, 925, 1338], [24, 2500, 645, 1488], [20, 5000, 625, 2088]]) {
    const groups = (method: typeof honeybookAch) => [{ amountCents: amount * 100, count, method }];
    assert.equal(businessSoftwareCost({ ...pricing, plan: premier, groups: groups(dubsadoAch) })?.total, first * 100);
    assert.equal(businessSoftwareCost({ ...pricing, plan: essentials, groups: groups(honeybookAch) })?.total, second * 100);
  }
  const cardGroup = (fixedCents: number) => [{ amountCents: 100000, count: 12, method: { basisPoints: 290, fixedCents } }];
  assert.equal(businessSoftwareCost({ ...pricing, plan: premier, groups: cardGroup(30) })?.total, 87660);
  assert.equal(businessSoftwareCost({ ...pricing, plan: essentials, groups: cardGroup(25) })?.total, 93900);
  assert.equal(businessSoftwareCost({ ...pricing, plan: { monthlyCents: 3500, annualCents: 33500 }, billing: 'monthly', groups: [] })?.total, 42000);
  assert.equal(businessSoftwareCost({ ...pricing, plan: essentials, billing: 'monthly', groups: [] })?.total, 70800);
});

test('grouped payments, renewal costs and zero-revenue handling do not blend or overstate fees', () => {
  const groups = [{ amountCents: 62500, count: 3, method: honeybookAch },
    { amountCents: 100000, count: 2, method: { basisPoints: 270, fixedCents: 10 } }];
  const result = businessSoftwareCost({ ...pricing, plan: essentials, groups, additionalCents: 2500, firstYearDiscountCents: 1000 })!;
  assert.equal(result.processing, 3 * 938 + 2 * 2710);
  assert.equal(result.total, result.renewalTotal - 1000);
  assert.equal(result.collected, 387500);
  assert.equal(businessSoftwareCost({ ...pricing, plan: premier, groups: [] })?.effectiveRate, null);
  assert.equal(businessSoftwareCost({ ...pricing, plan: premier, groups: [{ amountCents: 10, count: 1 }] }), null);
  assert.equal(businessSoftwareCost({ ...pricing, plan: premier, groups: [{ ...groups[0], count: .5 }] }), null);
  assert.equal(businessSoftwareCost({ ...pricing, plan: premier, groups: [], firstYearDiscountCents: 60000 }), null);
});

test('batch cost estimators cover every comparison and withhold unknown quotes', () => {
  for (let number = 4; number <= 21; number++) {
    const model = batchEstimators[number].standard;
    const inputs = Object.fromEntries(model.fields.flatMap(field => field.initial === undefined ? [] : [[field.id, field.initial]]));
    assert.ok(model.outputs.some(output => evaluateComparisonEstimate(output.expression, inputs) !== null), model.title);
  }

  const read = (number: number, output: string, overrides = {}, key = 'standard') => {
    const model = batchEstimators[number][key];
    const values = { ...Object.fromEntries(model.fields.map(field => [field.id, field.initial ?? NaN])), ...overrides };
    return evaluateComparisonEstimate(model.outputs.find(item => item.label === output)!.expression, values);
  };
  assert.equal(cents(read(4, 'Monarch Money')!), 299.97);
  assert.equal(read(4, 'Net modeled benefit', {}, 'negotiation'), 120);
  assert.equal(read(4, 'Monthly reduction to break even', {}, 'negotiation'), 5);
  assert.equal(read(5, 'Both subscriptions annually'), 887.50);
  assert.equal(read(5, 'Cash paid over selected period', {}, 'prepaid'), 2016);
  assert.equal(cents(read(6, 'Copilot Money minus Monarch Money')!), 57.03);
  assert.equal(read(7, 'QuickBooks Desktop Enterprise'), null);
  assert.equal(read(7, 'QuickBooks Desktop Enterprise minus QuickBooks Online', { b: 6200 }), 5560);
  assert.equal(read(8, 'QuickBooks monthly payroll', { states: 3 }), 372);
  assert.equal(read(9, 'Combined annual cost'), 1944);
  assert.equal(read(9, 'Combined minus QuickBooks only'), 888);
  assert.equal(read(10, 'Wave Pro annual cost'), 7222);
  assert.equal(cents(read(10, 'FreshBooks annual cost')!), 7496.40);
  assert.equal(read(11, 'Xero Growing minus Wave Pro'), 1554);
  assert.equal(cents(read(12, 'Quicken Simplifi', { discountA: 36 })!), 215.64);
  assert.equal(read(12, 'Remaining budget or shortfall', {}, 'spending'), 500);
  assert.equal(read(13, 'TurboTax'), null);
  assert.equal(read(13, 'TurboTax minus H&R Block', { b: 139, bState: 64 }), 49);
  assert.equal(cents(read(14, 'TradingView annual cost')!), 489.40);
  assert.equal(read(15, 'Xero minus Zoho Books'), 1782);
  assert.equal(read(16, 'Deel total for the period'), null);
  assert.equal(read(16, 'Annual service fees', {}, 'international'), 35940);
  assert.equal(cents(read(17, 'Quicken')!), 323.64);
  assert.equal(read(18, 'Rocket Money net annual savings'), 420);
  assert.equal(read(19, 'Net benefit over selected period'), null);
  assert.equal(read(19, 'Net benefit over selected period', { quote: 1500 }), 33520);
  assert.equal(read(19, 'Simple payback', { quote: 4000 }), null);
  assert.equal(read(20, 'Balance at target fee burden: Motley Fool'), 39800);
  assert.equal(read(20, 'Motley Fool annual fee burden', { portfolio: 0 }), null);
  assert.equal(read(21, 'Odoo'), 6726);
  assert.equal(read(21, 'QuickBooks Online minus Odoo'), 2214);
});
