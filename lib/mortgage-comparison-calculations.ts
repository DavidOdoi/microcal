import { amortizeMortgage, fixedMortgagePayment } from './mortgage-calculations.ts';

const validRate = (rate: number) => Number.isFinite(rate) && rate >= 0 && rate <= 100;
const validMoney = (amount: number) => Number.isFinite(amount) && amount >= 0 && amount <= 1e12;
const validMonths = (months: number) => Number.isInteger(months) && months >= 1 && months <= 600;

export function estimateMortgageApr(principal: number, annualRate: number, months: number, fees: number) {
  if (!validMoney(principal) || principal === 0 || !validRate(annualRate) || !validMonths(months) || !validMoney(fees) || fees >= principal) return null;
  if (fees === 0) return annualRate;
  const payment = fixedMortgagePayment(principal, annualRate / 1200, months);
  const financed = principal - fees;
  let lower = annualRate / 1200;
  // The present value is at most payment / q. This upper bound brackets the root.
  let upper = payment / financed;
  for (let iteration = 0; iteration < 128 && upper - lower > Math.max(1e-14, upper * 1e-14); iteration++) {
    const q = lower + (upper - lower) / 2;
    const discountedPayments = payment * -Math.expm1(-months * Math.log1p(q)) / q;
    if (discountedPayments > financed) lower = q;
    else upper = q;
  }
  return (lower + (upper - lower) / 2) * 1200;
}

export function mortgageOffer(principal: number, rate: number, months: number, points: number, charges: number, holdMonths: number) {
  if (!validMoney(points) || points > 100 || !validMoney(charges) || !validMonths(holdMonths)) return null;
  const fees = principal * points / 100 + charges;
  const apr = estimateMortgageApr(principal, rate, months, fees);
  if (apr === null) return null;
  return { apr, fees, ...mortgageScenario(principal, rate, months, fees, 0, holdMonths) };
}

function mortgageScenario(principal: number, rate: number, months: number, cashFees: number, financedFees: number, holdMonths: number, extra = 0, payment?: number) {
  const model = amortizeMortgage(principal, rate / 1200, months, extra, payment);
  const duringHold = model.schedule.slice(0, holdMonths);
  const holdingInterest = duringHold.reduce((sum, row) => sum + row.interest, 0);
  return {
    ...model, principal, cashFees, financedFees,
    holdingBalance: duringHold.at(-1)?.balance ?? principal,
    holdingInterest,
    holdingCost: holdingInterest + cashFees + financedFees,
    fullCost: model.totalInterest + cashFees + financedFees,
  };
}

export function compareMortgageTerms(input: {
  homePrice: number; downPayment: number; downUnit: 'dollars' | 'percent'; rate20: number; rate30: number;
  annualTax: number; annualInsurance: number; monthlyInsurance: number; hoa: number; extra: number;
}) {
  const { homePrice, downPayment, downUnit, rate20, rate30, annualTax, annualInsurance, monthlyInsurance, hoa, extra } = input;
  if (![homePrice, downPayment, annualTax, annualInsurance, monthlyInsurance, hoa, extra].every(amount => validMoney(amount))
    || homePrice <= 0 || !validRate(rate20) || !validRate(rate30)) return null;
  const down = downUnit === 'percent' ? homePrice * downPayment / 100 : downPayment;
  if (down >= homePrice) return null;
  const principal = homePrice - down;
  const loan20 = amortizeMortgage(principal, rate20 / 1200, 240);
  const loan30 = amortizeMortgage(principal, rate30 / 1200, 360);
  const accelerated = extra ? amortizeMortgage(principal, rate30 / 1200, 360, extra) : loan30;
  return { principal, loan20, loan30, accelerated, monthlyHousingCosts: (annualTax + annualInsurance) / 12 + monthlyInsurance + hoa };
}

export function compareMortgageRecast(input: {
  balance: number; rate: number; months: number; manualPayment?: number; contribution: number; recastFee: number;
  newRate: number; newMonths: number; closing: number; financeClosing: boolean; extra: number; holdMonths: number;
}) {
  const { balance, rate, months, manualPayment, contribution, recastFee, newRate, newMonths, closing, financeClosing, extra, holdMonths } = input;
  if (![balance, contribution, recastFee, closing, extra].every(amount => validMoney(amount)) || balance <= 0 || contribution > balance
    || !validRate(rate) || !validRate(newRate) || ![months, newMonths, holdMonths].every(validMonths)
    || (manualPayment !== undefined && (!validMoney(manualPayment) || manualPayment <= balance * rate / 1200))) return null;
  const reduced = balance - contribution;
  const financedFees = financeClosing ? closing : 0;
  const cashFees = financeClosing ? 0 : closing;
  const keep = mortgageScenario(balance, rate, months, 0, 0, holdMonths, 0, manualPayment);
  const recast = mortgageScenario(reduced, rate, months, recastFee, 0, holdMonths);
  const refinance = mortgageScenario(reduced + financedFees, newRate, newMonths, cashFees, financedFees, holdMonths);
  const extraOnly = mortgageScenario(reduced, rate, months, 0, 0, holdMonths, extra, keep.payment);
  if (keep.balance > 0 || extraOnly.balance > 0) return null;

  const additionalCashCost = cashFees - recastFee;
  const monthlySavings = recast.payment - refinance.payment;
  const breakEven = monthlySavings > 0 ? Math.max(0, additionalCashCost) / monthlySavings : null;
  return { keep, recast, refinance, extraOnly, additionalCashCost, monthlySavings, breakEven };
}

export function brokerMortgageOffer(principal: number, rate: number, months: number, points: number, charges: number, otherCosts: number, credits: number, financed: number, holdMonths: number) {
  if (![principal, charges, otherCosts, credits, financed, points].every(validMoney) || principal <= 0 || points > 100 || !validMonths(holdMonths)) return null;
  const noteBalance = principal + financed;
  const eligible = noteBalance * points / 100 + charges;
  const aprFees = Math.max(0, eligible - credits);
  if (credits > eligible + otherCosts) return null;
  const apr = estimateMortgageApr(noteBalance, rate, months, aprFees);
  if (apr === null) return null;
  return { apr, fees: eligible + otherCosts - credits, ...mortgageScenario(noteBalance, rate, months, eligible + otherCosts - credits, financed, holdMonths) };
}

export const mortgagePaymentStrategies = ['Monthly', 'Accelerated biweekly equivalent', 'Extra payment at year-end', 'Twice a month'] as const;

export function compareMortgagePaymentFrequency(input: {
  balance: number; rate: number; months: number; manualPayment?: number; extra: number; enrollment: number; recurringFee: number;
}) {
  const { balance, rate, months, manualPayment, extra, enrollment, recurringFee } = input;
  if (![balance, extra, enrollment, recurringFee].every(validMoney) || balance <= 0 || !validRate(rate) || !validMonths(months)
    || (manualPayment !== undefined && (!validMoney(manualPayment) || manualPayment <= balance * rate / 1200))) return null;
  const monthlyRate = rate / 1200;
  const standard = amortizeMortgage(balance, monthlyRate, months, 0, manualPayment);
  if (standard.balance > 0) return null;
  const payment = standard.payment;
  const models = [standard,
    amortizeMortgage(balance, monthlyRate, months, payment / 12 + extra, payment),
    amortizeMortgage(balance, monthlyRate, months, month => extra + (month % 12 === 0 ? payment : 0), payment),
    extra ? amortizeMortgage(balance, monthlyRate, months, extra, payment) : standard,
  ];
  return { payment, models: models.map((model, index) => {
    const programFees = index === 0 ? 0 : enrollment + recurringFee * model.schedule.length;
    const interestSaved = standard.totalInterest - model.totalInterest;
    return {
      ...model, programFees, interestSaved, netSaved: interestSaved - programFees,
      monthsSaved: standard.schedule.length - model.schedule.length,
      annualExtra: index === 0 ? 0 : (index === 3 ? 0 : payment) + extra * 12,
    };
  }) };
}

export type MortgageInvestmentInput = {
  balance: number; rate: number; months: number; extra: number; lump: number; annualReturn: number; annualFee: number;
  horizon: number; prepaymentFee: number; investmentTaxDrag: number; mortgageTaxBenefit: number; split?: number;
};

export function compareMortgageInvestment(input: MortgageInvestmentInput) {
  const { balance, rate, months, extra, lump, annualReturn, annualFee, horizon, prepaymentFee, investmentTaxDrag, mortgageTaxBenefit, split } = input;
  if (![balance, extra, lump, prepaymentFee].every(validMoney) || balance <= 0 || !validRate(rate) || !validMonths(months) || !validMonths(horizon)
    || !Number.isFinite(annualReturn) || annualReturn <= -100 || annualReturn > 100
    || ![annualFee, investmentTaxDrag].every(value => validRate(value) && value < 100) || !validRate(mortgageTaxBenefit)
    || (split !== undefined && !validRate(split)) || prepaymentFee > lump
    || (split && prepaymentFee > lump * split / 100)) return null;
  const monthlyRate = rate / 1200;
  const payment = fixedMortgagePayment(balance, monthlyRate, months);
  const budget = payment + extra;
  const growth = Math.exp((Math.log1p(annualReturn / 100) + Math.log1p(-annualFee / 100) + Math.log1p(-investmentTaxDrag / 100)) / 12);
  const allocations = [1, 0, ...(split === undefined ? [] : [split / 100])];

  return { payment, budget, scenarios: allocations.map(allocation => {
    const fee = allocation > 0 ? prepaymentFee : 0;
    const principal = Math.min(balance, lump * allocation - fee);
    let outstanding = balance - principal;
    let investment = lump - principal - fee;
    let contributions = investment;
    let totalInterest = 0;
    let payoff: number | null = outstanding === 0 ? 0 : null;
    const timeline = [{ month: 0, outstanding, investment, wealth: investment - outstanding }];
    for (let month = 1; month <= horizon; month++) {
      const interest = outstanding * monthlyRate;
      const due = outstanding + interest;
      const mortgagePaid = Math.min(due, payment + extra * allocation);
      outstanding = Math.max(0, due - mortgagePaid);
      if (outstanding <= Math.max(1e-8, balance * Number.EPSILON * 8)) outstanding = 0;
      if (!outstanding && payoff === null) payoff = month;
      const deposit = Math.max(0, budget - mortgagePaid) + interest * mortgageTaxBenefit / 100;
      investment = investment * growth + deposit;
      contributions += deposit;
      totalInterest += interest;
      timeline.push({ month, outstanding, investment, wealth: investment - outstanding });
    }
    return { payoff, contributions, totalInterest, fee, timeline, end: timeline[horizon] };
  }) };
}
