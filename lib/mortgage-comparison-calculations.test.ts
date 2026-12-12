import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amortizeMortgage } from './mortgage-calculations.ts';
import { brokerMortgageOffer, compareMortgageInvestment, compareMortgagePaymentFrequency, compareMortgageRecast, compareMortgageTerms, estimateMortgageApr, mortgageOffer } from './mortgage-comparison-calculations.ts';

const round = (amount: number) => Number(amount.toFixed(2));
const termInput = { homePrice: 375000, downPayment: 75000, downUnit: 'dollars' as const, rate20: 6, rate30: 6, annualTax: 0, annualInsurance: 0, monthlyInsurance: 0, hoa: 0, extra: 350.64 };
const recastInput = { balance: 300000, rate: 6.5, months: 300, contribution: 50000, recastFee: 250, newRate: 5.5, newMonths: 300, closing: 5000, financeClosing: false, extra: 0, holdMonths: 60 };
const frequencyInput = { balance: 300000, rate: 6, months: 360, extra: 0, enrollment: 0, recurringFee: 0 };
const investInput = { balance: 300000, rate: 6, months: 360, extra: 500, lump: 0, annualReturn: 6, annualFee: 0, horizon: 360, prepaymentFee: 0, investmentTaxDrag: 0, mortgageTaxBenefit: 0 };

test('APR offers use the contractual payment, financed amount and holding period independently', () => {
  const a = mortgageOffer(300000, 6, 360, 1, 6000, 60)!;
  const b = mortgageOffer(300000, 6.25, 360, 0, 2000, 60)!;
  assert.deepEqual([round(a.payment), round(b.payment)], [1798.65, 1847.15]);
  assert.deepEqual([a.apr.toFixed(3), b.apr.toFixed(3)], ['6.287', '6.313']);
  assert.deepEqual([round(a.totalInterest), round(b.totalInterest)], [347514.57, 364974.58]);
  assert.deepEqual([round(a.holdingBalance), round(b.holdingBalance)], [279163.07, 280011.72]);
  assert.deepEqual([round(a.holdingCost), round(b.holdingCost)], [96082.16, 92840.82]);
  assert.equal(estimateMortgageApr(1000, 0, 12, 0), 0);
  assert.ok(estimateMortgageApr(1000, 0, 12, 200)! > 0);
  assert.ok(Number.isFinite(estimateMortgageApr(1, 0, 360, .999999)!));
  assert.equal(estimateMortgageApr(1000, 6, 12, 1000), null);
  assert.equal(mortgageOffer(300000, 6, 12, 0, 0, 60)!.holdingBalance, 0);
  assert.equal(mortgageOffer(-1, 6, 12, 0, 0, 60), null);
});

test('term examples preserve escrow, scheduled interest and optional accelerated payoff', () => {
  const result = compareMortgageTerms(termInput)!;
  assert.ok(Math.abs(result.loan20.payment - 2149.293175) < .00001);
  assert.deepEqual([round(result.loan20.totalInterest), round(result.loan30.totalInterest)], [215830.36, 347514.57]);
  assert.deepEqual([round(result.loan20.schedule[59].balance), round(result.loan30.schedule[59].balance)], [254698.80, 279163.07]);
  assert.ok(Math.abs(result.accelerated.schedule.length - 240) <= 1);
  assert.equal(compareMortgageTerms({ ...termInput, downPayment: 400000 }), null);
  assert.equal(compareMortgageTerms({ ...termInput, downUnit: 'percent', downPayment: 101 }), null);
  assert.equal(compareMortgageTerms({ ...termInput, downUnit: 'percent', downPayment: 20 })!.principal, 300000);
  const fast = amortizeMortgage(1000, 0, 12, 50000);
  assert.equal(fast.schedule.length, 1);
  assert.equal(fast.schedule[0].payment, 1000);
});

test('recast scenarios preserve original term, finer payment math and fee accounting', () => {
  const result = compareMortgageRecast(recastInput)!;
  assert.deepEqual([result.keep, result.recast, result.refinance].map(loan => round(loan.payment)), [2025.62, 1688.02, 1535.22]);
  assert.deepEqual([result.keep, result.recast, result.refinance].map(loan => round(loan.totalInterest)), [307686.45, 256405.37, 210565.62]);
  assert.equal(result.breakEven!.toFixed(1), '31.1');
  assert.equal(result.extraOnly.schedule.length, 205);
  assert.ok(result.extraOnly.schedule.at(-1)!.payment < result.keep.payment);
  assert.equal(compareMortgageRecast({ ...recastInput, contribution: 300001 }), null);
  assert.equal(compareMortgageRecast({ ...recastInput, manualPayment: 1 }), null);
  assert.equal(compareMortgageRecast({ ...recastInput, newRate: 7 })!.breakEven, null);
  const financed = compareMortgageRecast({ ...recastInput, financeClosing: true })!.refinance;
  assert.equal(financed.principal, 255000);
  assert.equal(financed.cashFees, 0);
  assert.equal(financed.holdingCost - financed.holdingInterest, 5000);
});

test('biweekly monthly-equivalent and year-end payments differ from splitting the regular payment', () => {
  const result = compareMortgagePaymentFrequency(frequencyInput)!;
  assert.deepEqual(result.models.map(model => model.schedule.length), [360, 295, 297, 360]);
  assert.deepEqual(result.models.map(model => round(model.totalInterest)), [347514.57, 273849.21, 276591.12, 347514.57]);
  assert.equal(round(result.models[1].interestSaved), 73665.36);
  const charged = compareMortgagePaymentFrequency({ ...frequencyInput, enrollment: 50, recurringFee: 2 })!.models[1];
  assert.equal(charged.programFees, 640);
  assert.equal(round(charged.netSaved), 73025.36);
});

test('investment projections balance equal budgets across terms and compounding conventions', () => {
  for (const [annualReturn, mortgageFirst, investFirst] of [[3, 410118.37, 289356.52], [6, 496830.39, 487256.49], [9, 604534.13, 851056.48]]) {
    const result = compareMortgageInvestment({ ...investInput, annualReturn })!;
    assert.equal(result.scenarios[0].payoff, 212);
    assert.deepEqual(result.scenarios.map(scenario => round(scenario.end.investment)), [mortgageFirst, investFirst]);
  }
  const equal = compareMortgageInvestment({ ...investInput, annualReturn: ((1 + .06 / 12) ** 12 - 1) * 100 })!;
  assert.ok(Math.abs(equal.scenarios[0].end.wealth - equal.scenarios[1].end.wealth) < .001);
  const six = compareMortgageInvestment(investInput)!;
  assert.deepEqual(six.scenarios.map(s => round(s.timeline[120].wealth)), [-169117.50, -169820.45]);
  assert.deepEqual(six.scenarios.map(s => round(s.timeline[240].investment)), [68883.89, 226719.32]);
  const zero = compareMortgageInvestment({ ...investInput, rate: 0, annualReturn: 0, horizon: 420, lump: 305000, split: 100 })!;
  assert.equal(zero.scenarios[0].payoff, 0);
  assert.equal(zero.scenarios[0].timeline[0].investment, 5000);
  assert.equal(zero.scenarios[0].end.investment, zero.scenarios[2].end.investment);
  const split = compareMortgageInvestment({ ...investInput, annualReturn: -10, horizon: 60, split: 50 })!;
  assert.equal(split.scenarios[0].payoff, null);
  assert.ok(split.scenarios[2].end.outstanding > split.scenarios[0].end.outstanding);
  assert.deepEqual(compareMortgageInvestment({ ...investInput, extra: 0, split: 0 })!.scenarios.map(s => s.end.wealth), Array(3).fill(compareMortgageInvestment({ ...investInput, extra: 0 })!.scenarios[0].end.wealth));
  assert.equal(compareMortgageInvestment({ ...investInput, annualReturn: -100 }), null);
  assert.equal(compareMortgageInvestment({ ...investInput, investmentTaxDrag: 110 }), null);
  assert.ok(compareMortgageInvestment({ ...investInput, annualFee: 1 })!.scenarios[1].end.investment < six.scenarios[1].end.investment);
});

test('broker comparison separates lender credits and financed costs from interest and principal', () => {
  const first = brokerMortgageOffer(300000, 6, 360, 0, 9000, 0, 0, 0, 60)!;
  const second = brokerMortgageOffer(300000, 6.25, 360, 0, 2000, 0, 0, 0, 60)!;
  assert.deepEqual([round(first.fullCost), round(second.fullCost)], [356514.57, 366974.58]);
  assert.deepEqual([round(first.holdingCost), round(second.holdingCost)], [96082.16, 92840.82]);
  const withFees = brokerMortgageOffer(300000, 6, 360, 0, 9000, 1000, 2000, 5000, 60)!;
  assert.equal(withFees.principal, 305000);
  assert.equal(withFees.fees, 8000);
  assert.equal(withFees.holdingCost - withFees.holdingInterest, 13000);
});
