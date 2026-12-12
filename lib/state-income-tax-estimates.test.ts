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

test('all 26 state models have finite results or flag Idaho’s missing threshold', () => {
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
