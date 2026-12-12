import assert from 'node:assert/strict';
import test from 'node:test';
import { accountingPlanCost, accountingProviders, type AccountingNeeds } from './accounting-comparison.ts';
import { employmentExpenses, workforceEstimate, workforceRates } from './international-workforce.ts';
import { deelCore, gustoPayroll, onPayPayroll, payrollMonthly, squarePayroll } from './payroll-comparison.ts';
import { entityEstimate, runwayEstimate, switchingEstimate } from './payroll-planning.ts';

const rateEstimate = (rate: Parameters<typeof workforceEstimate>[0]['rate'], workers: number, entities = 1, oysterPayments = false, expenses = 0) =>
  workforceEstimate({ rate, workers, entities, oysterUsd: true, oysterPayments, expenses })!;

test('Remote contract, contractor, and global payroll scenarios', () => {
  const remote = workforceRates.remote;
  const deel = workforceRates.deel;
  assert.deepEqual([deel.eor[0], ...remote.eor].map(rate => rateEstimate(rate, 10).service), [599_000, 699_000, 599_000]);
  assert.deepEqual(remote.eor.map(rate => rateEstimate(rate, 10).annualSubscription), [8_388_000, 7_188_000]);
  assert.deepEqual([deel.contractors[0], remote.contractors[0]].map(rate => rateEstimate(rate, 25).service), [122_500, 72_500]);
  assert.deepEqual([deel.payroll[0], remote.payroll[0]].map(rate => rateEstimate(rate, 100).service), [290_000, 190_000]);
});
test('Oyster USD schedule separates seats, entities, setup, and optional processing', () => {
  const rate = workforceRates.oyster.payroll[0];
  const estimate = rateEstimate(rate, 50, 2);
  assert.deepEqual([estimate.workerFee, estimate.entityFee, estimate.service, estimate.annualSubscription, estimate.setup, estimate.firstYear],
    [145_000, 58_000, 203_000, 2_436_000, 100_000, 2_536_000]);
  assert.equal(rateEstimate(rate, 50, 2, true).paymentFee, 10_000);
  assert.equal(rateEstimate(rate, 50, 2, true).firstYear, 2_656_000);
  assert.equal(rateEstimate(workforceRates.deel.payroll[0], 50).annualSubscription, 1_740_000);
  assert.equal(rateEstimate(workforceRates.deel.contractors[0], 50).annualSubscription - rateEstimate(workforceRates.oyster.contractors[0], 50).annualSubscription, 1_200_000);
  assert.equal(workforceEstimate({ rate, workers: 50, entities: 2, oysterUsd: false, oysterPayments: false }), null);
});

test('Multiplier contract tiers and hypothetical total employment costs', () => {
  const { multiplier, deel } = workforceRates;
  assert.deepEqual(multiplier.eor.slice(0, 4).map(rate => rateEstimate(rate, 10).service), [499_000, 459_000, 559_000, 519_000]);
  assert.equal(rateEstimate(multiplier.eor[0], 10).annualSubscription, 5_988_000);
  assert.equal(rateEstimate(multiplier.eor[1], 10).annualSubscription, 5_508_000);
  assert.equal(rateEstimate(multiplier.eor[2], 10).annualSubscription - rateEstimate(multiplier.eor[0], 10).annualSubscription, 720_000);
  assert.equal(rateEstimate(multiplier.cor[0], 10).service, 400_000);
  assert.equal(rateEstimate(deel.cor[0], 10), null, 'per-hire pricing must not be annualized');
  assert.equal(rateEstimate(multiplier.eor[4], 10), null, 'a blank Enterprise quote has no price');
  const costs = employmentExpenses(10, 300_000, 15, 10_000);
  assert.deepEqual(costs, { salaries: 3_000_000, contributions: 450_000, benefits: 100_000 });
  const expenses = costs.salaries + costs.contributions + costs.benefits;
  assert.equal(rateEstimate(deel.eor[0], 10, 1, false, expenses).monthly, 4_149_000);
  assert.equal(rateEstimate(multiplier.eor[0], 10, 1, false, expenses).monthly, 4_049_000);
});
test('Deel review, switching and startup runway examples', () => {
  const costs = employmentExpenses(3, 300_000, 15, 10_000);
  const estimate = rateEstimate(workforceRates.deel.eor[0], 3, 1, false, costs.salaries + costs.contributions + costs.benefits);
  assert.deepEqual([costs.salaries, costs.contributions, costs.benefits, estimate.service, estimate.monthly, estimate.firstYear],
    [900_000, 135_000, 30_000, 179_700, 1_244_700, 14_936_400]);
  assert.deepEqual(switchingEstimate(122_500, 72_500, 150_000, 0), {
    monthlySavings: 50_000, annualSavings: 600_000, switchingExpense: 150_000, netFirstYear: 450_000, breakEvenMonths: 3,
  });
  assert.equal(switchingEstimate(100, 100, 0, 0).breakEvenMonths, null);
  assert.deepEqual(entityEstimate(3, 59_900, 50_000, 100_000, 20_000), { eor: 2_156_400, entity: 940_000 });
  const plans = [gustoPayroll[0], gustoPayroll[1], onPayPayroll, squarePayroll, deelCore];
  assert.deepEqual(plans.map(plan => payrollMonthly(plan, 10) / 100), [109, 200, 109, 95, 220]);
  assert.deepEqual(plans.map(plan => payrollMonthly(plan, 25) / 100), [199, 380, 199, 185, 550]);
  assert.deepEqual([95, 109, 200, 220, 2995].map(fee => runwayEstimate(30_000_000, 2_000_000, fee * 100, 0).months?.toFixed(2)),
    ['14.93', '14.92', '14.85', '14.84', '13.05']);
  assert.equal(runwayEstimate(100, 0, 0, 0).months, null);
});

const basic: AccountingNeeds = { users: 1, clients: 10, invoices: 10, expenses: 5, revenue: null, annual: false, required: [], monthlyAddons: 0 };
test('accounting pricing examples and annual billing', () => {
  const providers = accountingProviders;
  const freshPlus = providers.freshbooks.plans[1];
  assert.equal(accountingPlanCost('freshbooks', freshPlus, { ...basic, users: 3 }).monthly, 6500);
  assert.equal(accountingPlanCost('quickbooks', providers.quickbooks.plans[1], { ...basic, users: 3 }).monthly, 8500);
  assert.equal(accountingPlanCost('quickbooks', providers.quickbooks.plans[2], basic).annualized, 168_000);
  assert.equal(accountingPlanCost('freshbooks', providers.freshbooks.plans[2], basic).annualized, 84_000);
  assert.equal(accountingPlanCost('freshbooks', providers.freshbooks.plans[2], { ...basic, users: 4 }).monthly, 10_300);
  assert.equal(accountingPlanCost('xero', providers.xero.plans[2], { ...basic, users: 4 }).monthly, 9700);
  assert.equal(accountingPlanCost('freshbooks', freshPlus, { ...basic, users: 5 }).monthly, 8700);
  assert.equal(accountingPlanCost('xero', providers.xero.plans[1], { ...basic, users: 5 }).monthly, 5900);
  assert.equal(accountingPlanCost('zoho-books', providers['zoho-books'].plans[2], { ...basic, users: 5 }).monthly, 5000);
  assert.equal(accountingPlanCost('freshbooks', freshPlus, { ...basic, annual: true }).actualAnnual, 46_440);
  assert.equal(accountingPlanCost('zoho-books', providers['zoho-books'].plans[2], { ...basic, annual: true }).actualAnnual, 48_000);
});
test('accounting eligibility distinguishes client, invoice, revenue and feature limits', () => {
  const lite = accountingProviders.freshbooks.plans[0];
  const early = accountingProviders.xero.plans[0];
  const free = accountingProviders['zoho-books'].plans[0];
  assert.equal(accountingPlanCost('freshbooks', lite, { ...basic, clients: 4, invoices: 24 }).blocked.length, 0);
  assert.match(accountingPlanCost('xero', early, { ...basic, invoices: 24 }).blocked.join(), /Invoice/);
  assert.match(accountingPlanCost('freshbooks', lite, { ...basic, clients: 15, invoices: 15 }).blocked.join(), /client/);
  assert.equal(accountingPlanCost('xero', early, { ...basic, invoices: 15 }).blocked.length, 0);
  assert.equal(accountingPlanCost('zoho-books', free, { ...basic, revenue: 3_600_000 }).blocked.length, 0);
  assert.match(accountingPlanCost('zoho-books', free, { ...basic, revenue: 6_000_000 }).blocked.join(), /revenue/);
  for (const feature of ['bankFeeds', 'time'] as const) assert.ok(accountingPlanCost('zoho-books', free, { ...basic, revenue: 4_000_000, required: [feature] }).blocked.length);
  assert.ok(accountingPlanCost('zoho-books', free, basic).confirmation.length, 'unknown revenue may not be presented as confirmation');
});
