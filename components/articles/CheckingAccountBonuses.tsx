import roundup from '@/content/checking-account-bonuses.json';
import { checkingOfferStatus } from '@/lib/checking-bonus';
import { CheckingBonusCalculator, CheckingBonusComparison, type CheckingBonusRow } from './CheckingBonusTools';
import { RoundupArticle, type RoundupArticleContent } from './RoundupArticle';

const path = '/best-bonus-for-opening-checking-account/';
export const checkingBonusMetadata = { path, title: roundup.title, description: roundup.description } as const;

type Offer = (typeof roundup.picks)[number];
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const money = (amount: number) => dollars.format(amount);

function displayBonus(offer: Offer) {
  return offer.minimumBonus === offer.maximumBonus ? money(offer.maximumBonus)
    : `${money(offer.minimumBonus)}–${money(offer.maximumBonus)}`;
}

function qualifyingActivity(offer: Offer) {
  if (offer.qualifyingActivityType === 'debit-card-purchases') return `${offer.minimumTransactionCount} eligible debit card purchases. Confirm purchase threshold.`;
  const firstTier = offer.bonusTiers?.[0];
  const highestTier = offer.bonusTiers?.at(-1);
  if (firstTier && highestTier) return `At least two qualifying direct deposits. ${money(firstTier.minimumDeposit)} total for the first tier or ${money(highestTier.minimumDeposit)} for the maximum bonus.`;
  if (offer.minimumQualifyingDeposit === null) return 'Confirm direct deposit requirements';
  const individual = offer.minimumIndividualDeposit === null ? '' : ` Each must be at least ${money(offer.minimumIndividualDeposit)}.`;
  return `${money(offer.minimumQualifyingDeposit)} total in qualifying direct deposits.${individual}`;
}

const deadline = (offer: Offer) => offer.expirationDate
  ? date.format(new Date(offer.expirationDate))
  : 'No fixed deadline disclosed. The bank may withdraw the offer.';

const columns = ['Advertised bonus', 'Qualifying activity', 'Qualification window', 'Offer deadline', 'Monthly fee before waivers'];
const calculatorSection = {
  id: 'bonus-calculator',
  title: 'Checking Account Bonus Calculator',
  body: 'Compare the estimated value of two bonuses after fees and taxes.',
  content: <CheckingBonusCalculator />,
};
const valueTable = {
  rowHeader: 'Account',
  columns: ['Advertised maximum bonus in the December 2026 snapshot', 'Estimated maintenance fees', 'Remaining bonus before taxes'],
  rows: roundup.picks.map(offer => {
    const fees = offer.monthlyMaintenanceFee * (12 - offer.introductoryFeeWaiverPeriods);
    return { name: offer.institutionName, values: [money(offer.maximumBonus), money(fees), money(offer.maximumBonus - fees)] };
  }),
};

export function CheckingAccountBonuses() {
  const now = new Date();
  const offers = roundup.picks.map(offer => ({ ...offer, status: checkingOfferStatus(offer.expirationDate, offer.actualVerificationDate, now) }));
  const rows: CheckingBonusRow[] = offers.flatMap(offer => offer.status === 'listed' ? [{
    name: offer.accountName,
    href: `#${offer.id}`,
    values: [displayBonus(offer), qualifyingActivity(offer), `${offer.qualificationPeriodDays} days`, deadline(offer), money(offer.monthlyMaintenanceFee)],
    directDeposit: offer.qualifyingActivityType === 'direct-deposit',
    fee: offer.monthlyMaintenanceFee,
    bonus: offer.maximumBonus,
    deposit: offer.minimumQualifyingDeposit,
    days: offer.qualificationPeriodDays,
    tiers: offer.bonusTiers,
  }] : []);
  const sources = offers.map(offer => {
    const links = [
      offer.status === 'listed' && `[Promotional terms](${offer.officialOfferUrl})`,
      `[Account information](${offer.officialProductUrl})`,
      offer.officialDisclosureUrl && `[Account disclosures](${offer.officialDisclosureUrl})`,
      offer.officialRegulatoryUrl && `[FDIC BankFind](${offer.officialRegulatoryUrl})`,
    ].filter(Boolean);
    return `- ${offer.institutionName}: ${links.join(', ')}.`;
  }).join('\n');
  const article: RoundupArticleContent = {
    ...roundup,
    path,
    picks: offers.map(offer => {
      const listed = offer.status === 'listed';
      const status = offer.status === 'expired' ? 'This offer expired.' : 'Availability needs a fresh review.';
      return {
        ...offer,
        name: offer.accountName,
        shortName: offer.institutionName,
        product: listed ? offer.officialOfferUrl : null,
        hideFromTopPicks: !listed,
        summary: offer.overview,
        offer: `${displayBonus(offer)} advertised bonus. ${qualifyingActivity(offer)} ${offer.qualificationPeriodDays}-day qualification period. Deadline: ${deadline(offer)} Monthly fee: ${money(offer.monthlyMaintenanceFee)} before waivers. ${offer.restriction}`,
        overview: listed ? offer.overview : `${status} The terms below describe the earlier promotion.\n\n${offer.overview}`,
        bottomLine: listed ? offer.restriction : status,
        audience: offer.restriction,
        terms: offer.terms,
        facts: [
          ['Advertised bonus', displayBonus(offer)],
          ['Qualifying activity', qualifyingActivity(offer)],
          ['Qualification period', `${offer.qualificationPeriodDays} days`],
          ['Advertised deadline', deadline(offer)],
          ['Monthly fee before waivers', money(offer.monthlyMaintenanceFee)],
          ['Opening deposit', offer.minimumOpeningDeposit === null ? null : money(offer.minimumOpeningDeposit)],
          ['Bonus payment', offer.bonusPaymentPeriod],
          ...(offer.minimumAccountRetentionDays ? [['Minimum retention', `${offer.minimumAccountRetentionDays} days`]] : []),
          ...(offer.promotionalCode ? [['Offer code', offer.promotionalCode]] : []),
          ...(offer.bonusTiers ? [['Qualifying direct deposit tiers', offer.bonusTiers.map(tier => `${money(tier.minimumDeposit)} total for ${money(tier.bonus)}`).join(' · ')]] : []),
        ].flatMap(([label, value]) => label ? [{ label, value }] : []),
      };
    }),
    comparison: {
      title: 'Best Checking Account Bonuses Compared',
      rowHeader: 'Account',
      columns,
      beforeReviews: true,
      content: <CheckingBonusComparison rows={rows} columns={columns} />,
    },
    sections: [
      calculatorSection,
      ...roundup.sections.map(section => section.id === 'bonus-value' ? { ...section, table: valueTable } : section),
      {
        id: 'sources',
        title: 'Official Promotional Terms and Disclosures',
        body: `The offer information comes from the December 5, 2026 research handoff. Confirm the current promotion with the bank before applying.\n\n${sources}`,
      },
    ],
  };
  return <RoundupArticle article={article} />;
}
