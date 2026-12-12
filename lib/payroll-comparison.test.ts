import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreRecommendation } from './comparison-recommendation.ts';
import {
  amountInCents, contractorFees, contractorMethods, deelContractor, deelCore, deelEor, employeeCount,
  firstYear, gustoPayroll, onPayExtensions, onPayPayroll, paychexStarting, payrollMonthly,
} from './payroll-comparison.ts';

test('published domestic payroll formula examples', () => {
  for (const [count, expected] of [[5, [79, 140, 290]], [10, [109, 200, 400]], [25, [199, 380, 730]]] as const) {
    assert.deepEqual(gustoPayroll.map(plan => payrollMonthly(plan, count) / 100), [...expected]);
  }
  assert.deepEqual([5, 10, 25, 50].map(count => payrollMonthly(paychexStarting, count) / 100), [105, 145, 265, 465]);
  assert.deepEqual([...gustoPayroll, paychexStarting].map(plan => firstYear(payrollMonthly(plan, 10)) / 100), [1308, 2400, 4800, 1740]);
  assert.equal(payrollMonthly(deelCore, 10), 22_000);
});

test('OnPay calculates separate add-on options without charging twice for the bundle', () => {
  const onpay = payrollMonthly(onPayPayroll, 10);
  assert.equal(onpay, 10_900);
  assert.deepEqual(onPayExtensions.map(extension => onpay + payrollMonthly(extension, 10)), [16_400, 14_400, 17_000]);
  assert.equal(firstYear(payrollMonthly(gustoPayroll[1], 10) - onpay), 109_200);
});

test('entered Rippling quote compares equivalent first-year spending including setup', () => {
  const existing = payrollMonthly(gustoPayroll[1], 25) + 12_000;
  assert.equal(existing, 50_000);
  assert.equal(firstYear(existing), 600_000);
  assert.equal(firstYear(45_000), 540_000);
  assert.equal(firstYear(existing) - firstYear(45_000, 10_000), 50_000);
});

test('Deel international examples keep transaction, management and employment fees separate', () => {
  assert.deepEqual(contractorFees(500_000, 5, contractorMethods[0]), [7500, 10_000]);
  assert.deepEqual(contractorFees(500_000, 5, contractorMethods[1]), [2500, 2500]);
  assert.equal(deelContractor * 5, 24_500);
  assert.equal(deelEor * 3, 179_700);
  assert.equal((300_000 + deelEor) * 3, 1_079_700);
});

test('blank, fractional, negative and invalid entries cannot turn into zero-cost estimates', () => {
  for (const raw of ['', '0', '-1', '3.2', 'NaN', 'Infinity', '1e3', '1000001']) assert.equal(employeeCount(raw), null);
  for (const raw of ['', '-1', '0.125', 'NaN', 'Infinity', '1e3']) assert.equal(amountInCents(raw), null);
  assert.equal(employeeCount('10'), 10);
  assert.equal(amountInCents('0'), 0);
  assert.equal(amountInCents('450.25'), 45_025);
});

test('recommendation scoring honors weights, ties and service requirements', () => {
  const questions = [
    { prompt: 'States', choices: [{ label: 'One' }, { label: 'Multiple', providerId: 'onpay', weight: 2 }] },
    { prompt: 'Agriculture', choices: [{ label: 'Form 943', providerId: 'onpay', weight: 2, required: true }, { label: 'No' }] },
    { prompt: 'Contractors', choices: [{ label: 'International', providerId: 'gusto', weight: 2, required: true }, { label: 'No' }] },
    { prompt: 'Priority', choices: [{ label: 'Scheduling', providerId: 'gusto' }, { label: 'Multi-state', providerId: 'onpay' }] },
  ];
  const providerIds = ['gusto', 'onpay'];
  assert.deepEqual(scoreRecommendation(questions, {}, providerIds).leaders, providerIds);
  assert.deepEqual(scoreRecommendation(questions, { 0: 1, 1: 1, 2: 1, 3: 0 }, providerIds).leaders, ['onpay']);
  assert.deepEqual(scoreRecommendation(questions, { 0: 1, 2: 0, 3: 1 }, providerIds).leaders, ['gusto']);
  const conflict = { answers: [[1, 0], [2, 0]] as [number, number][], message: 'Compare separate services' };
  assert.equal(scoreRecommendation(questions, { 1: 0, 2: 0 }, providerIds, [conflict]).conflict, conflict);
});
