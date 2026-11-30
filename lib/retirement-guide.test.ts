import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRetirementBudget, redistributeBudgetAmount, type RetirementBudget } from './retirement-budget.ts';
import { compareRetirementDestinations, formatGuideFigure } from './retirement-destinations.ts';
import type { GuideFigure, RetirementDestination } from './retirement-guide-types';

const budget: RetirementBudget = {
  housingStatus: 'mortgage', socialSecurity: 1800, pension: 600, withdrawals: 900, otherIncome: 0,
  housing: 1300, propertyTax: 150, insurance: 25, hoa: 40, healthcare: 400, utilities: 170,
  groceries: 350, transportation: 250, entertainment: 150, otherExpenses: 150,
};

test('retirement budget reconciles the expense breakdown and annual cash flow', () => {
  const report = calculateRetirementBudget(budget);
  assert.equal(report.monthlyIncome, 3300);
  assert.equal(report.monthlyExpenses, 2985);
  assert.equal(report.monthlyBalance, 315);
  assert.equal(report.annualExpenses, 35820);
  assert.equal(report.annualBalance, 3780);
  assert.equal(report.breakdown.reduce((sum, item) => sum + item.amount, 0), report.monthlyExpenses);
});

test('paid-off housing excludes the old payment and keeps taxes, insurance and HOA fees', () => {
  const report = calculateRetirementBudget({ ...budget, housingStatus: 'mortgage-free' });
  assert.equal(report.monthlyExpenses, 1685);
  assert.equal(report.breakdown.find(item => item.label === 'Property taxes')?.amount, 150);
});

test('budget rounds entered cents, preserves shortfalls and rejects invalid values', () => {
  const report = calculateRetirementBudget({ ...budget, socialSecurity: 0, otherExpenses: 150.01 });
  assert.equal(report.monthlyBalance, -1485.01);
  assert.equal(report.annualBalance, -17820.12);
  for (const housing of [-1, NaN, Infinity, 1_000_001]) {
    assert.throws(() => calculateRetirementBudget({ ...budget, housing }), RangeError);
  }
});

function fixture(name: string, priority: string, value?: number): RetirementDestination {
  const rent: GuideFigure | undefined = value === undefined ? undefined : {
    value, unit: 'usd/month', geography: 'Fixture', period: 'Test', source: 'test', verifiedOn: '2000-01-01',
  };
  return { id: name.toLowerCase(), name, geography: '', summary: '', priorities: [priority], figures: { rent },
    profile: [], advantages: [], drawbacks: [], bestFor: '', sources: [] };
}

test('destination search and priority filtering work with a stable original rank', () => {
  const destinations = [fixture('Alpha', 'Housing'), fixture('Beta West', 'Care', 900), fixture('Beta East', 'Housing', 1200)];
  const result = compareRetirementDestinations(destinations, ' BETA ', 'Housing', 'default', false);
  assert.deepEqual(result.map(item => [item.destination.name, item.rank]), [['Beta East', 3]]);
});

test('numeric sorting keeps missing values last in each direction and preserves zero', () => {
  const destinations = [fixture('Unknown', 'Care'), fixture('High', 'Care', 1200), fixture('Zero', 'Care', 0)];
  for (const [descending, expected] of [[false, ['Zero', 'High', 'Unknown']], [true, ['High', 'Zero', 'Unknown']]] as const) {
    assert.deepEqual(compareRetirementDestinations(destinations, '', '', 'rent', descending).map(item => item.destination.name), expected);
  }
  assert.equal(formatGuideFigure(destinations[0].figures.rent), 'Data unavailable');
  assert.equal(formatGuideFigure(destinations[2].figures.rent), '$0/mo');
});

test('mortgage escrow excludes separately entered tax and insurance without dropping other costs', () => {
  const withEscrow = calculateRetirementBudget({ ...budget, includesEscrow: true });
  assert.equal(withEscrow.monthlyExpenses, 2810);
  assert.equal(withEscrow.annualExpenses, 33720);
  assert.equal(withEscrow.breakdown.find(row => row.label === 'HOA fees')?.amount, 40);
  const noMortgage = calculateRetirementBudget({ ...budget, housingStatus: 'mortgage-free', includesEscrow: true });
  assert.equal(noMortgage.monthlyExpenses, 1685);
});

test('simple budgets preserve detailed proportions and reconcile every entered cent', () => {
  const amounts = redistributeBudgetAmount('100.01', ['one', 'two', 'three'], { one: '50', two: '30', three: '20' });
  assert.deepEqual(amounts, { one: '50.01', two: '30', three: '20' });
  assert.deepEqual(redistributeBudgetAmount('25', ['one','two'], { one: '0', two: '' }), { one: '25', two: '0' });
  assert.deepEqual(redistributeBudgetAmount('-2', ['one','two'], { one: '10', two: '20' }), { one: '-2', two: '0' });
});
