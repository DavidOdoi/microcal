const maxBalance = 100_000_000;

export function validComparisonValue(value: number, max = maxBalance) {
  return Number.isFinite(value) && value >= 0 && value <= max;
}

export type RateTier = { apy: number; cap: number };
type SavingsInput = { principal: number; apy: number; years: number; contribution: number; monthlyFee: number; tier?: RateTier };

export function projectComparisonSavings({ principal, apy, years, contribution, monthlyFee, tier }: SavingsInput) {
  if (![principal, contribution, monthlyFee].every(value => validComparisonValue(value))
      || !validComparisonValue(apy, 100) || !Number.isInteger(years) || years < 1 || years > 50
      || (tier && (!validComparisonValue(tier.apy, 100) || !validComparisonValue(tier.cap)))) return null;

  const monthlyRate = (rate: number) => Math.expm1(Math.log1p(rate / 100) / 12);
  const base = monthlyRate(apy);
  const bonus = tier ? monthlyRate(tier.apy) : base;
  let balance = principal;
  const growth = [{ year: 0, balance }];
  for (let month = 1; month <= years * 12; month++) {
    const tierBalance = tier ? Math.min(balance, tier.cap) : 0;
    balance += (balance - tierBalance) * base + tierBalance * bonus + contribution;
    if (month % 12 === 0) growth.push({ year: month / 12, balance });
  }
  const interest = balance - principal - contribution * years * 12;
  const fees = monthlyFee * years * 12;
  return { balance, interest, fees, net: interest - fees, growth };
}

export function comparisonInvestmentFees(balance: number, advisory: number, fund: number, years: number) {
  if (!validComparisonValue(balance) || !validComparisonValue(advisory, 100) || !validComparisonValue(fund, 100)
      || !Number.isInteger(years) || years < 1 || years > 50) return null;
  const advisoryCost = balance * advisory / 100;
  const fundCost = balance * fund / 100;
  return { advisoryCost, fundCost, annualCost: advisoryCost + fundCost, totalCost: (advisoryCost + fundCost) * years };
}

export function compareMembership(balance: number, baseApy: number, otherApy: number, tier: RateTier, monthlyFee: number) {
  if (![balance, tier.cap, monthlyFee].every(value => validComparisonValue(value))
      || ![baseApy, otherApy, tier.apy].every(value => validComparisonValue(value, 100))) return null;
  const tierBalance = Math.min(balance, tier.cap);
  const gross = tierBalance * tier.apy / 100 + (balance - tierBalance) * baseApy / 100;
  const fee = monthlyFee * 12;
  const breakEven = (benchmark: number) => {
    if (fee === 0) return 0;
    const tierSpread = (tier.apy - benchmark) / 100;
    const atCap = tier.cap * tierSpread - fee;
    if (tierSpread > 0 && atCap >= 0) return fee / tierSpread;
    const excessSpread = (baseApy - benchmark) / 100;
    return excessSpread > 0 ? tier.cap - atCap / excessSpread : null;
  };
  return { gross, fee, net: gross - fee, base: balance * baseApy / 100, other: balance * otherApy / 100,
    baseBreakEven: breakEven(baseApy), otherBreakEven: breakEven(otherApy) };
}

export function rateReviewStatus(verifiedOn: string | undefined, interval: number, today: string) {
  if (!verifiedOn) return 'unverified';
  const age = (Date.parse(today) - Date.parse(verifiedOn)) / 86_400_000;
  if (!Number.isFinite(age) || age < 0) return 'unverified';
  return age > interval ? 'stale' : 'current';
}

export function annualSubscriptionCost({ annualCents, monthlyCents }: { annualCents: number; monthlyCents: number }, billing: 'annual' | 'monthly') {
  return billing === 'annual' ? annualCents : 12 * monthlyCents;
}

function wholeNonnegative(value: number, max: number) {
  return Number.isSafeInteger(value) && value >= 0 && value <= max;
}

export function compareTradingContracts(contracts: number, standardFeesCents: readonly [number, number], goldFeeCents: number, membershipCents: number, extraCents = 0) {
  if (!wholeNonnegative(contracts, 10_000_000)
      || ![...standardFeesCents, goldFeeCents, membershipCents, extraCents].every(value => wholeNonnegative(value, 100_000_000))) return null;
  const firstCost = contracts * standardFeesCents[0];
  const standardCost = contracts * standardFeesCents[1];
  const goldCost = contracts * goldFeeCents + membershipCents;
  const perContractSavings = standardFeesCents[1] - goldFeeCents;
  return { firstCost, standardCost, goldCost, membershipCents, extraCents,
    savings: standardCost - goldCost, breakEven: perContractSavings > 0 ? Math.ceil(membershipCents / perContractSavings) : null };
}

export function compareRetirementMatch(contributionCents: number, standardBasisPoints: number, goldBasisPoints: number, membershipCents: number) {
  if (!wholeNonnegative(contributionCents, 100_000_000) || !wholeNonnegative(membershipCents, 100_000_000)
      || ![standardBasisPoints, goldBasisPoints].every(rate => wholeNonnegative(rate, 10_000))) return null;
  const standardMatch = Math.round(contributionCents * standardBasisPoints / 10_000);
  const goldMatch = Math.round(contributionCents * goldBasisPoints / 10_000);
  const goldNet = goldMatch - membershipCents;
  const matchIncrease = goldBasisPoints - standardBasisPoints;
  return { standardMatch, goldMatch, goldNet, membershipCents, additionalNet: goldNet - standardMatch,
    breakEven: matchIncrease > 0 ? Math.ceil(membershipCents * 10_000 / matchIncrease) : null };
}

export function paymentCostCents(amountCents: number, method: { basisPoints: number; fixedCents: number; capCents?: number }) {
  if (!wholeNonnegative(amountCents, 100_000_000) || !wholeNonnegative(method.basisPoints, 10_000)
      || !wholeNonnegative(method.fixedCents, 100_000_000)
      || (method.capCents !== undefined && !wholeNonnegative(method.capCents, 100_000_000))) return null;
  const fee = Math.round(amountCents * method.basisPoints / 10_000) + method.fixedCents;
  return Math.min(fee, method.capCents ?? Infinity);
}

export function businessSoftwareCost({
  plan, billing, groups, additionalCents, firstYearDiscountCents,
}: {
  plan?: { monthlyCents: number; annualCents: number };
  billing: 'annual' | 'monthly';
  groups: { amountCents: number; count: number; method?: Parameters<typeof paymentCostCents>[1] }[];
  additionalCents: number;
  firstYearDiscountCents: number;
}) {
  if (!plan || ![plan.monthlyCents, plan.annualCents, additionalCents, firstYearDiscountCents].every(value => wholeNonnegative(value, 100_000_000))) return null;
  const renewalSubscription = annualSubscriptionCost(plan, billing);
  if (firstYearDiscountCents > renewalSubscription) return null;

  let collected = 0;
  let processing = 0;
  for (const { amountCents, count, method } of groups) {
    if (!method || !wholeNonnegative(count, 100_000)) return null;
    const fee = paymentCostCents(amountCents, method);
    if (fee === null) return null;
    collected += amountCents * count;
    processing += fee * count;
  }
  const subscription = renewalSubscription - firstYearDiscountCents;
  const total = subscription + processing + additionalCents;
  return { subscription, renewalSubscription, processing, additionalCents, total, renewalTotal: total + firstYearDiscountCents, collected,
    effectiveRate: collected > 0 ? total / collected * 100 : null };
}

export function evaluateComparisonEstimate(expression: import('./financial-comparison').EstimateExpression, values: Record<string, number>): number | null {
  if (typeof expression === 'number') return Number.isFinite(expression) ? expression : null;
  if (typeof expression === 'string') return Object.hasOwn(values, expression) && Number.isFinite(values[expression]) ? values[expression] : null;
  const args = expression.args.map(item => evaluateComparisonEstimate(item, values));
  if (!args.length || args.some(value => value === null)) return null;
  const [first, second] = args as number[];
  const numbers = args as number[];
  let result: number;
  switch (expression.op) {
    case 'sum': result = numbers.reduce((total, value) => total + value, 0); break;
    case 'subtract': result = first - second; break;
    case 'multiply': result = numbers.reduce((total, value) => total * value, 1); break;
    case 'divide': result = second !== 0 ? first / second : NaN; break;
    case 'min': result = Math.min(...numbers); break;
    case 'max': result = Math.max(...numbers); break;
    case 'ceil': result = Math.ceil(first); break;
    case 'round-cents': result = Math.round((first + Number.EPSILON) * 100) / 100; break;
  }
  return Number.isFinite(result) ? result : null;
}
