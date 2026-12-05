import roundup from '@/content/online-bank-accounts.json';
import { OnlineBankingCostCalculator } from './OnlineBankingCostCalculator';
import { RoundupArticle, type RoundupArticleContent } from './RoundupArticle';

type OnlineBank = (typeof roundup.picks)[number];
const accountFacts = [
  ['Monthly maintenance fee', 'monthlyFee'],
  ['Minimum opening deposit', 'minimumOpeningDeposit'],
  ['Minimum ongoing balance', 'minimumOngoingBalance'],
  ['Fee-waiver requirements', 'feeWaiverRequirements'],
  ['ATM network', 'atmNetworkSize'],
  ['ATM reimbursement', 'atmReimbursementPolicy'],
  ['Cash deposits', 'cashDepositMethods'],
  ['Retail cash-deposit fees', 'cashDepositFee'],
  ['Overdraft fees', 'overdraftFee'],
  ['Overdraft eligibility', 'overdraftEligibility'],
  ['Linked account', 'linkedAccountRequirement'],
  ['Applicant eligibility', 'applicantEligibility'],
  ['Deposit insurance', 'depositInsurance'],
] as const satisfies readonly (readonly [string, keyof OnlineBank])[];

const sources = roundup.picks.map(bank => {
  const links = [
    `[Product page](${bank.officialProductUrl})`,
    bank.officialDisclosureUrl && `[Account disclosures](${bank.officialDisclosureUrl})`,
    `[Account help](${bank.officialHelpUrl})`,
    `[FDIC BankFind](${bank.regulatorySourceUrl})`,
  ].filter(Boolean);
  return `- ${bank.institutionName}: ${links.join(', ')}.`;
}).join('\n');

export const onlineBankAccountsContent: RoundupArticleContent = {
  ...roundup,
  path: '/best-online-bank-account/',
  picks: roundup.picks.map(bank => ({
    ...bank,
    name: bank.accountName,
    product: bank.officialProductUrl,
    summary: bank.advantage,
    offer: `${bank.monthlyFee} monthly. Opening deposit: ${bank.minimumOpeningDeposit ?? 'Confirm with the bank'}. ${bank.atmNetworkSize ?? bank.atmReimbursementPolicy}. ${bank.advantage} ${bank.restriction}`,
    bottomLine: bank.restriction,
    facts: accountFacts.map(([label, key]) => ({ label, value: bank[key] })),
  })),
  comparison: {
    title: 'Best Online Bank Accounts Compared',
    rowHeader: 'Account feature',
    columns: roundup.picks.map(bank => bank.shortName),
    rows: [
      ...accountFacts.map(([label, key]) => ({
        name: label,
        values: roundup.picks.map(bank => bank[key] ?? 'Confirm with the bank'),
      })),
      { name: 'Main restriction', values: roundup.picks.map(bank => bank.restriction) },
    ],
  },
  sections: [
    ...roundup.sections.map(section => (
      section.id === 'online-banking-calculator' ? { ...section, content: <OnlineBankingCostCalculator /> } : section
    )),
    {
      id: 'sources',
      title: 'Official Sources and Account Disclosures',
      body: `Account information comes from the bank materials cited in the December 5, 2026 research handoff.\n\n${sources}\n\n[FDIC deposit insurance FAQs](https://www.fdic.gov/resources/deposit-insurance/faq)`,
    },
  ],
};

export function OnlineBankAccounts() {
  return <RoundupArticle article={onlineBankAccountsContent} />;
}
