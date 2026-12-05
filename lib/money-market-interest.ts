export function estimateMoneyMarketInterest({
  deposit, apy, months, monthlyFee, feeMonths,
}: { deposit: number; apy: number; months: number; monthlyFee: number; feeMonths: number }) {
  if (![deposit, apy, monthlyFee].every(value => Number.isFinite(value) && value >= 0)
    || deposit > 1e12 || apy > 100 || monthlyFee > 1e12
    || !Number.isInteger(months) || months < 1 || months > 1200
    || !Number.isInteger(feeMonths) || feeMonths < 0 || feeMonths > months) return null;

  const gross = deposit * Math.expm1(Math.log1p(apy / 100) * months / 12);
  const fees = monthlyFee * feeMonths;
  const net = gross - fees;
  return {
    gross, fees, net, ending: deposit + net,
    netReturn: deposit === 0 ? null : net / deposit * 100,
  };
}
