import roundup from '@/content/money-market-accounts.json';
import { MoneyMarketComparison, MoneyMarketInterestCalculator, type MoneyMarketComparisonRow } from './MoneyMarketTools';
import { RoundupArticle, type RoundupArticleContent } from './RoundupArticle';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const dates = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const dollarsOrNull = (value: number | null) => value === null ? null : dollars.format(value);
const availability = (value: boolean | null) => value === null ? null : value ? 'Available' : 'Unavailable';
type Pick = (typeof roundup.picks)[number];

function disclosedRate(pick: Pick) {
  return `${pick.id === 'brilliant' ? 'Up to ' : ''}${pick.historicalApy.toFixed(2)}% as of ${dates.format(new Date(pick.rateEffectiveDate))}`;
}

function maintenance(pick: Pick) {
  const amount = dollarsOrNull(pick.monthlyMaintenanceFee);
  return pick.minimumBalanceToAvoidFees === null ? amount : `${amount} below ${dollars.format(pick.minimumBalanceToAvoidFees)}`;
}

const columns = ['Historical APY', 'Opening deposit', 'Monthly fee', 'Debit card', 'Check writing', 'Restrictions'];
const rows: MoneyMarketComparisonRow[] = roundup.picks.map(pick => ({
  name: pick.institutionName,
  href: `#${pick.id}`,
  values: [
    disclosedRate(pick), dollarsOrNull(pick.openingDeposit) ?? 'Confirm with the bank',
    maintenance(pick) ?? 'Confirm with the bank', availability(pick.debitCardAvailable) ?? 'Confirm with the bank',
    availability(pick.checkWritingAvailable) ?? 'Confirm with the bank', pick.feeNote,
  ],
  apy: pick.historicalApy, opening: pick.openingDeposit, fee: pick.monthlyMaintenanceFee,
  debit: pick.debitCardAvailable, checks: pick.checkWritingAvailable, excludedStates: pick.geographicRestrictions,
}));

const sourceList = roundup.picks.map(pick => {
  const links = [
    `[Product page](${pick.officialProductUrl})`,
    pick.officialRateUrl !== pick.officialProductUrl && `[Rate disclosure](${pick.officialRateUrl})`,
    pick.officialDisclosureUrl && `[Account disclosure](${pick.officialDisclosureUrl})`,
    pick.officialRegulatoryUrl && `[FDIC BankFind](${pick.officialRegulatoryUrl})`,
  ].filter(Boolean);
  return `- ${pick.institutionName}: ${links.join(', ')}.`;
}).join('\n');

export const moneyMarketContent: RoundupArticleContent = {
  ...roundup,
  path: '/best-interest-money-market-accounts/',
  picks: roundup.picks.map(pick => ({
    ...pick,
    name: pick.accountName,
    shortName: pick.institutionName,
    product: pick.officialProductUrl,
    summary: pick.overview,
    offer: `Historical APY: ${disclosedRate(pick)}. Opening deposit: ${dollarsOrNull(pick.openingDeposit) ?? 'confirm with the bank'}. APY balance: ${dollarsOrNull(pick.minimumBalanceToEarnApy) ?? 'confirm with the bank'}. Monthly fee: ${maintenance(pick) ?? 'confirm with the bank'}. ${pick.pros[0]} ${pick.feeNote}`,
    bottomLine: pick.feeNote,
    facts: [
      ['Historical APY', disclosedRate(pick)],
      ['Opening deposit', dollarsOrNull(pick.openingDeposit)],
      ['Balance required to earn advertised APY', dollarsOrNull(pick.minimumBalanceToEarnApy)],
      ['Monthly maintenance fee', maintenance(pick)],
      ['Debit card', availability(pick.debitCardAvailable)],
      ['Check writing', availability(pick.checkWritingAvailable)],
      ['Withdrawal limits', pick.withdrawalLimit],
      ['Excess withdrawal fee', dollarsOrNull(pick.excessiveWithdrawalFee)],
      ['ATM reimbursements', pick.atmReimbursement],
      ['Transfer limits', pick.externalTransferLimits],
      ['Deposit-holding institution', pick.depositHoldingInstitution],
    ].map(([label, value]) => ({ label: label ?? '', value })),
  })),
  comparison: {
    title: 'Best Money Market Accounts Compared',
    rowHeader: 'Account',
    columns,
    content: <MoneyMarketComparison rows={rows} columns={columns} />,
    beforeReviews: true,
  },
  sections: [
    {
      id: 'interest-calculator',
      title: 'Money Market Interest Calculator',
      body: 'Estimate gross interest, fees, and your ending balance with an APY you enter.',
      content: <MoneyMarketInterestCalculator />,
    },
    ...roundup.sections,
    {
      id: 'sources',
      title: 'Official Sources and Account Disclosures',
      body: `The APYs in this guide use the individual effective dates listed with each account.\n\n${sourceList}\n\n[FDIC BankFind](https://banks.data.fdic.gov/bankfind-suite/bankfind/) · [FDIC deposit insurance FAQs](https://www.fdic.gov/resources/deposit-insurance/faq)`,
    },
  ],
};

export function MoneyMarketAccounts() {
  return <RoundupArticle article={moneyMarketContent} />;
}
