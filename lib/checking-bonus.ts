const offerCalendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });

export function checkingOfferStatus(expiresOn: string | null, verifiedOn: string, now: Date) {
  const today = offerCalendar.format(now);
  if (expiresOn) return today > expiresOn ? 'expired' : 'listed';
  const elapsedDays = (Date.parse(today) - Date.parse(verifiedOn)) / 86_400_000;
  return elapsedDays >= 30 ? 'review-due' : 'listed';
}

export function estimateCheckingBonus(input: {
  bonus: number;
  months: number;
  monthlyFee: number;
  waivedMonths: number;
  otherFees: number;
  taxRate: number;
}) {
  const { bonus, months, monthlyFee, waivedMonths, otherFees, taxRate } = input;
  if (![bonus, monthlyFee, otherFees].every(value => Number.isSafeInteger(value) && value >= 0)
    || !Number.isInteger(months) || months < 1 || months > 1200
    || !Number.isInteger(waivedMonths) || waivedMonths < 0 || waivedMonths > months
    || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) return null;
  const maintenance = monthlyFee * (months - waivedMonths);
  const tax = Math.round(bonus * taxRate / 100);
  const net = bonus - maintenance - otherFees - tax;
  return Number.isSafeInteger(maintenance + otherFees + tax) ? { maintenance, tax, net, otherFees } : null;
}
