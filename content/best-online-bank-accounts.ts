import type { RoundupArticleContent } from '@/components/articles/RoundupArticle';
import { publisher } from '@/lib/editorial';

const capitalOne = {
  checking: 'https://www.capitalone.com/bank/checking-accounts/online-checking-account/',
  disclosure: 'https://www.capitalone.com/bank/disclosures/checking-accounts/online-checking-account/',
  savings: 'https://www.capitalone.com/bank/disclosures/savings-accounts/online-performance-savings-account/',
  rates: 'https://www.capitalone.com/bank/open-an-account/',
  cash: 'https://www.capitalone.com/bank/add-cash-in-store/',
};
const ally = {
  checking: 'https://www.ally.com/bank/interest-checking-account/',
  savings: 'https://www.ally.com/bank/online-savings-account/',
  rates: 'https://www.ally.com/bank/view-rates/',
  cash: 'https://www.ally.com/help/bank/interest-checking/',
};
const sofi = {
  banking: 'https://www.sofi.com/banking/',
  rates: 'https://www.sofi.com/legal/banking-rate-sheet',
  fees: 'https://www.sofi.com/legal/banking-fees/',
};
const fdic = 'https://banks.data.fdic.gov/bankfind-suite/bankfind';
const insurance = 'https://edie.fdic.gov/fdic_info.html';

type Pick = RoundupArticleContent['picks'][number];

function bankFacts(organization: string, entries: Record<string, [value: string, title: string, url: string, conditions?: string, effectiveOn?: string]>): Pick['facts'] {
  return Object.fromEntries(Object.entries(entries).map(([key, [value, title, url, conditions, effectiveOn]]) => [
    key, { value, conditions, citation: { organization, title, url, effectiveOn } },
  ]));
}

const capitalOneFacts = bankFacts('Capital One', {
  monthlyFee: ['$0', '360 Checking account', capitalOne.checking, 'No maintenance fee or fee-waiver activity for the accounts compared.'],
  opening: ['No stated minimum', '360 Checking disclosure', capitalOne.disclosure, 'Funding is required to complete checking account opening.'],
  checkingYield: ['0.10% APY', 'Deposit account rates', capitalOne.rates, undefined, '2026-12-10'],
  savingsYield: ['3.35% APY', 'Deposit account rates', capitalOne.rates, 'No recurring direct deposit requirement in the supplied research.', '2026-12-10'],
  cash: ['Eligible ATMs, branches and participating retailers', 'Add Cash in Store', capitalOne.cash, 'Check that your location supports deposits and review the service limits.'],
  atm: ['70,000+ fee-free ATMs', '360 Checking account', capitalOne.checking, 'Out-of-network operator fees may apply.'],
  insurance: ['Capital One, N.A.', 'FDIC BankFind', fdic, 'Eligible deposits are subject to FDIC limits and ownership rules.'],
});

const allyFacts = bankFacts('Ally Bank', {
  monthlyFee: ['$0', 'Spending Account', ally.checking, 'No maintenance fee or fee-waiver activity for the accounts compared.'],
  opening: ['$0', 'Spending Account', ally.checking],
  checkingYield: ['0.10%–0.25% APY', 'Deposit account rates', ally.rates, 'Rate depends on balance. Check the current thresholds.', '2026-12-10'],
  savingsYield: ['3.20% APY', 'Deposit account rates', ally.rates, 'No recurring direct deposit requirement in the supplied research.', '2026-12-10'],
  cash: ['Participating retailers through the app', 'Spending Account FAQs', ally.cash, 'Check network availability, eligible accounts and deposit limits.'],
  atm: ['75,000+ fee-free ATMs', 'Spending Account', ally.checking, 'The supplied research reports up to $10 in domestic ATM reimbursement per statement cycle.'],
  insurance: ['Ally Bank', 'FDIC BankFind', fdic, 'Eligible deposits are subject to FDIC limits and ownership rules.'],
});

const sofiFacts = bankFacts('SoFi', {
  monthlyFee: ['$0', 'Banking fee schedule', sofi.fees, 'Third-party transaction fees and optional paid benefits are separate.'],
  opening: ['Not verified', 'Checking and Savings', sofi.banking, 'Confirm any initial funding requirement before opening.'],
  checkingYield: ['0.50% APY', 'Banking rate sheet', sofi.rates, undefined, '2026-10-20'],
  savingsYield: ['0.80% standard or 3.30% qualifying APY', 'Banking rate sheet', sofi.rates, 'Higher rate requires eligible direct deposit or $5,000 in qualifying deposits during a rolling 31-day period. Excludes promotions and paid memberships.', '2026-10-20'],
  cash: ['Green Dot retailers', 'Banking fee schedule', sofi.fees, 'The supplied research reports a third-party fee of up to $4.95 per deposit.'],
  atm: ['55,000+ fee-free ATMs', 'Checking and Savings', sofi.banking, 'Out-of-network operator fees may apply.'],
  insurance: ['SoFi Bank, N.A.', 'FDIC BankFind', fdic, 'Eligible deposits are subject to FDIC limits and ownership rules.'],
});

export const bestOnlineBankAccounts = {
  title: 'Best Online Bank Accounts for 2026',
  description: 'Compare Capital One, Ally and SoFi on checking and savings APYs, account fees, direct deposit requirements, ATM access and cash deposits.',
  path: '/best-online-bank-accounts/',
  category: { name: 'Savings', slug: 'savings' },
  editorial: {
    label: 'Banking', author: publisher, publishedOn: '2026-12-11', methodologyHref: '#methodology',
  },
  intro: `The best online bank account should make it easy to get paid, cover bills and set money aside. Among the three accounts we compared, **Capital One 360 is our overall pick** for people who want checking and savings together with occasional access to physical banking services.

Ally is the better fit if you want to organize savings around several goals. SoFi is worth a closer look if you keep money in checking and can regularly meet its savings rate requirements. Your cash habits can settle the choice faster than an APY comparison. A worker who deposits cash tips twice a week has different needs from someone who gets paid electronically.

If spending is your main concern, our [best banks for checking accounts](/best-banks-for-checking-accounts/) guide compares a wider set of everyday checking options.`,
  editorialNote: `The Capital One and Ally rates shown are from the December 10, 2026 figures in the supplied research. The SoFi figures are from its October 20, 2026 rate sheet as recorded in that research. APYs are variable. Check each bank’s current rates, eligibility and fee schedule before applying. A $0 monthly fee can still come with charges for individual services.`,
  picks: [
    {
      id: 'capital-one',
      name: 'Capital One 360 Checking and 360 Performance Savings',
      shortName: 'Capital One 360',
      distinction: 'Best overall',
      product: capitalOne.checking,
      summary: 'Checking and savings together, with several ways to deposit cash where available.',
      eligibility: 'Check the cash-deposit locations and banking services available near you.',
      facts: capitalOneFacts,
      highlights: [
        { label: 'Monthly maintenance fee', value: '$0' },
        { label: 'Savings APY in the research', value: '3.35%' },
        { label: 'Fee-free ATMs', value: '70,000+' },
      ],
      overview: `360 Checking handles everyday bills and purchases. 360 Performance Savings gives you a separate place to keep an emergency fund. The supplied disclosures describe a savings rate you can earn without routing your paycheck to Capital One. That matters if you freelance, live on irregular income or simply want to leave payroll where it is.

Check deposit locations before you switch. A fee-free withdrawal machine may offer fewer services than a branch, and a Capital One Café may handle fewer transactions than a full-service location. Capital One lists eligible retail cash deposits as another option. Check the instructions for limits and eligible locations before carrying cash to a store.`,
      bottomLine: 'Start here if you want an everyday checking and savings pair with flexible funding and occasional cash deposits.',
      why: `Capital One covers the widest range of everyday needs among these three picks. The combination of separate spending and savings accounts, several cash-deposit options and a savings yield with no recurring payroll condition makes it a reasonable starting point. Someone who needs frequent teller service should check local branch coverage before moving all of their banking.`,
      audience: `Consider it if you want to keep bills and savings at one institution, especially if your income arrives irregularly. If you frequently use out-of-network ATMs, compare Ally’s reimbursement terms against the charges you actually see on your statements.`,
      pros: ['No monthly maintenance fee in the supplied account terms.', 'Multiple cash-deposit options in eligible locations.'],
      cons: ['Full-service branches are concentrated in selected areas.', 'Out-of-network ATM operators can charge fees.'],
      sources: [
        { label: '360 Checking disclosure', href: capitalOne.disclosure },
        { label: '360 Performance Savings disclosure', href: capitalOne.savings },
        { label: 'Cash deposit instructions', href: capitalOne.cash },
      ],
    },
    {
      id: 'ally-bank',
      name: 'Ally Spending Account and Savings Account',
      shortName: 'Ally Bank',
      distinction: 'Best for budgeting and savings goals',
      product: ally.checking,
      summary: 'Savings and spending tools for keeping track of several goals inside one banking relationship.',
      eligibility: 'Retail cash deposits use the app and participating locations.',
      facts: allyFacts,
      highlights: [
        { label: 'Monthly maintenance fee', value: '$0' },
        { label: 'Savings APY in the research', value: '3.20%' },
        { label: 'Domestic ATM reimbursement', value: 'Up to $10 per statement cycle' },
      ],
      overview: `Ally’s savings buckets let you earmark parts of one balance for different goals. For example, a household with $8,000 can set aside $5,000 for emergencies, $2,000 for a car repair and $1,000 for holiday spending. Each bucket helps track a goal inside the same account. Deposit insurance applies to the underlying account under the usual ownership rules.

The Spending Account also matters if you occasionally use domestic ATMs outside the network. The supplied research reports eligible reimbursements up to $10 per statement cycle. Someone who needs to deposit cash regularly should check nearby participating retailers and the limits for the app-based deposit process.`,
      bottomLine: 'Ally is the best fit among these picks for readers who want to organize several savings goals without opening separate accounts for each one.',
      why: `The savings tools solve a practical problem for a household that keeps its emergency fund alongside money for yearly bills. A single balance can make it hard to tell what is genuinely free to spend. Buckets give each amount a purpose. If you need to draw from savings frequently, read the rules for transfers and withdrawals first.`,
      audience: `Ally suits readers who already get paid electronically, handle bills online and rarely need branch services. It may be a poorer fit if your work involves frequent large cash deposits or if you want help from a teller.`,
      pros: ['Savings buckets make it easier to organize multiple goals.', 'Eligible domestic ATM fee reimbursement can offset occasional out-of-network charges.'],
      cons: ['Cash deposits depend on participating retail locations and limits.', 'Some savings transfers and withdrawals are subject to restrictions.'],
      sources: [
        { label: 'Ally Savings Account', href: ally.savings },
        { label: 'Deposit account rates', href: ally.rates },
        { label: 'Spending Account FAQs', href: ally.cash },
      ],
    },
    {
      id: 'sofi',
      name: 'SoFi Checking and Savings',
      shortName: 'SoFi',
      distinction: 'Best fit for regular qualifying deposits',
      product: sofi.banking,
      summary: 'An integrated checking and savings pair with interest on both balances and a higher savings tier for eligible deposits.',
      eligibility: 'The higher savings APY depends on eligible direct deposit or qualifying deposits within a rolling 31-day period.',
      facts: sofiFacts,
      highlights: [
        { label: 'Monthly maintenance fee', value: '$0' },
        { label: 'Checking APY in the research', value: '0.50%' },
        { label: 'Savings APY in the research', value: '0.80% standard or 3.30% qualifying' },
      ],
      overview: `SoFi is worth comparing if you keep a meaningful balance in checking and receive money that qualifies for its higher savings tier. The supplied rate sheet lists a standard savings APY and a higher one for customers with eligible direct deposit or at least $5,000 in qualifying deposits in a rolling 31-day period. Plan around the rate you can earn during an ordinary month.

Check the rate sheet’s definition of a qualifying deposit. Moving money between two of your own accounts may be treated differently from receiving a direct deposit. The same distinction matters for someone who changes jobs or whose income arrives in batches. A rate that fits during a steady payroll month may be harder to maintain during a gap.`,
      bottomLine: 'SoFi makes the most sense if you can meet its recurring eligibility rules and want an interest-bearing checking balance.',
      why: `SoFi’s checking and savings combination gives people with reliable eligible deposits a reason to compare both accounts together. The difference between savings tiers can matter more than the small amount of interest on a typical spending balance. If your deposits become irregular, compare the standard tier with the yield you can earn without recurring activity elsewhere.`,
      audience: `SoFi fits people who receive regular eligible deposits and do most of their banking digitally. If you deposit cash often, calculate what retail deposits could cost over a month. Compare that expense with the savings interest you expect to earn.`,
      pros: ['Interest on checking and savings in the supplied rate disclosure.', 'An upper savings tier is available to customers who meet the published conditions.'],
      cons: ['The higher savings yield depends on qualifying activity.', 'Retail cash deposits may carry a third-party fee.'],
      sources: [
        { label: 'SoFi banking rate sheet', href: sofi.rates },
        { label: 'SoFi banking fees', href: sofi.fees },
        { label: 'SoFi Checking and Savings', href: sofi.banking },
      ],
    },
  ],
  comparison: {
    title: 'Best Online Bank Accounts Compared',
    rowHeader: 'Bank',
    attributes: [
      { id: 'monthlyFee', label: 'Monthly fee' },
      { id: 'opening', label: 'Opening deposit' },
      { id: 'checkingYield', label: 'Checking APY' },
      { id: 'savingsYield', label: 'Savings APY' },
      { id: 'cash', label: 'Cash deposits' },
      { id: 'atm', label: 'ATM access' },
      { id: 'insurance', label: 'Insured institution' },
    ],
    summaryAttributes: ['monthlyFee', 'opening', 'savingsYield', 'cash', 'insurance'],
  },
  buyingGuide: [{
    id: 'how-to-choose',
    title: 'How to Choose the Best Online Bank Account',
    body: `### Compare the fees you will actually pay

Start with a recent statement. List the monthly fee and the charges you actually pay for things like ATMs, cash deposits and wires. An account can have no monthly fee and still be costly for the way you use it. If you pay $4 to deposit cash twice a week, that is about $32 over four weeks. Add up those charges before comparing interest.

### Compare the APY you’ll qualify for

Read the rate terms for the account and check how the bank measures qualifying activity. A rolling window can give you a different result from a calendar month. If your pay schedule changes, find out how long the bank will keep you at the higher tier. If you leave cash in checking to cover bills, compare the checking rate separately from the rate on your emergency fund.

### Estimate what the rate difference is worth

Use the [High-Yield Savings Account Calculator](/savings/high-yield-savings-account-calculator/) to compare two scenarios. A $10,000 balance at a constant 3% APY earns about $300 in one year. At 4% APY it earns about $400, before taxes, fees or withdrawals. If 4% applies only to the first $5,000 and the rest earns 1%, the same balance earns about $250. These are hypothetical rates and show why the cap matters.

### Check cash access and transfers before switching

Look up a deposit location near home or work. Check separately whether it takes deposits or only dispenses cash. Ask what happens when you deposit a check or move money to another bank. You may need to allow time for transfer processing or for deposited funds to become available.

Keep enough in your current account for upcoming bills during the switch. Move one recurring payment first, check that it clears and then move the others. Leave a cushion for annual renewals or bills you pay infrequently.

### Look up the institution that holds your deposits

Use [FDIC BankFind](${fdic}) to check the legal institution named in your account agreement. The FDIC’s standard limit is $250,000 per depositor, per insured bank, per ownership category. Check how your balances are grouped if you already have deposits at the same bank, including deposits held under different brand names.

### What to check before moving your money

Write down one typical month of deposits, withdrawals and bill payments. Look at the amount you normally leave in checking and the amount you can set aside in savings. Open the bank’s disclosure and find the fee schedule, the balance that earns the rate, and any activity required to keep it. Save those details with the date. Then check how to contact support if a transfer goes missing. If any step depends on a retailer or an ATM, verify that the location offers the service you need before switching accounts.`,
  }],
  methodology: `We compared three U.S. checking-and-savings combinations from the supplied research. Each pick addresses a different need: day-to-day flexibility, organizing savings goals or earning interest on checking alongside a higher qualifying savings tier. The list covers these providers and their published terms. We relied on the supplied research and public-source references, with no firsthand account testing. The product links lead to the banks’ own pages.`,
  research: {
    category: 'banking',
    criteria: 'Account fees, deposit requirements, APY eligibility, cash and ATM access, and savings organization.',
    evaluation: 'Compared the supplied account disclosures and product research on the same set of checking and savings features.',
    recommendations: 'Capital One is the overall choice in this shortlist. Ally and SoFi earned reader-specific picks based on savings tools and deposit eligibility.',
    limitations: 'Rates, limits and network coverage may change. The comparison excludes optional memberships and temporary bonuses.',
    sources: [
      { organization: 'FDIC', title: 'BankFind Suite', url: fdic, claim: 'Look up the institution that holds the account.' },
      { organization: 'FDIC', title: 'Deposit insurance information', url: insurance, claim: 'Coverage limits and ownership categories.' },
    ],
  },
  faq: {
    id: 'faq',
    title: 'Frequently Asked Questions',
    body: `### Can I open an online bank account without direct deposit?

You can consider options that separate opening an account from earning a higher rate. Capital One and Ally have no recurring direct deposit requirement for the savings rates described in the supplied research. Check the bank’s current disclosures for initial funding requirements. If a bank offers a higher APY or a bonus, review those rules separately.

### Can I keep my existing bank account while switching?

Yes. Keeping your old account open during the switch gives you a place to receive a paycheck sent to the old routing number and a buffer for scheduled payments. Wait until your paycheck and recent bills clear through the new account. Check for any minimum-balance or maintenance fee on the old account while you keep it open.

### Do online banks offer the same deposit protection as traditional banks?

Eligible deposits at an FDIC-insured bank fall under the same federal coverage rules whether you bank online or at a branch. If a financial technology company offers the account through a partner bank, read the agreement to see which bank holds the funds and what conditions apply before coverage passes through to you.`,
  },
  verdict: {
    id: 'final-verdict',
    title: 'Final Verdict',
    body: `Start with **Capital One 360** if you want everyday checking, separate savings and the option to deposit cash where supported. Choose Ally if you manage several savings goals and want tools that make each balance easier to track. Compare SoFi if you keep money in checking and can reliably meet the higher savings tier’s deposit requirements.

Before opening an account, write down the rate you expect to earn and one service you use often, such as depositing cash or withdrawing from an out-of-network ATM. Check both in the current disclosure. That quick comparison will tell you more about the best fit for your household than a headline savings rate alone.`,
  },
  related: [
    { label: 'Best Banks for Checking Accounts', href: '/best-banks-for-checking-accounts/' },
    { label: 'High-Yield Savings Account Calculator', href: '/savings/high-yield-savings-account-calculator/' },
    { label: 'Emergency Fund Calculator', href: '/savings/emergency-fund-calculator/' },
    { label: 'Best Credit Unions in California', href: '/best-credit-unions-in-california/' },
  ],
} satisfies RoundupArticleContent;
