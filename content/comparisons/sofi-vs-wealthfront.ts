import type { ComparisonCell, EditorialParagraph, FinancialComparison, ProviderProfile, SourceReference } from '@/lib/financial-comparison';

const sofi = {
  id: 'sofi', name: 'SoFi', website: 'https://www.sofi.com/', summary: 'Banking, borrowing and investing within one financial platform.',
  cash: { name: 'Checking and Savings', apyLabel: 'Qualifying savings APY', apy: { value: 3.30, source: 'sofi-rates' }, alternateApy: { value: 0.80, source: 'sofi-rates' }, qualification: 'The standard higher savings rate requires qualifying activity. Checking has its own APY.' },
  investing: { name: 'Robo Invest', fee: { value: 0.25, source: 'sofi-advisory' }, minimum: { value: 50, source: 'sofi-minimums' } },
  limitation: { text: 'The supplied higher savings rate depends on qualifying activity. Automated rebalancing does not include tax-loss harvesting in the supplied terms.', sources: ['sofi-rates', 'sofi-rebalance'] },
} satisfies ProviderProfile;
const wealthfront = {
  id: 'wealthfront', name: 'Wealthfront', website: 'https://www.wealthfront.com/', summary: 'Cash management, automated investing and financial planning.',
  cash: { name: 'Cash Account', apyLabel: 'Base Cash Account APY', apy: { value: 3.55, source: 'wf-cash' }, qualification: 'The model uses the supplied base APY and excludes any temporary boost.' },
  investing: { name: 'Automated Investing Account', fee: { value: 0.25, source: 'wf-pricing' }, minimum: { value: 500, source: 'wf-pricing' } },
  limitation: { text: 'The higher automated investing minimum can matter when you are starting with a small balance.', sources: ['wf-pricing'] },
} satisfies ProviderProfile;
const membership = { name: 'SoFi Plus', provider: 0 as const, tierApy: { value: null, source: 'sofi-plus' }, cap: { value: 20_000, source: 'sofi-plus' }, monthlyFee: { value: 10, source: 'sofi-plus' } };

function source(provider: string, title: string, url: string, product: string, claim: string, options: { qualifications?: string; effectiveOn?: string } = {}): SourceReference {
  return { provider, title, url, product, claim, ...options };
}

const sources = {
  'sofi-banking': source('SoFi', 'Checking and Savings', 'https://www.sofi.com/banking/', 'Checking and Savings', 'Account features, maintenance fees and bank structure'),
  'sofi-rates': source('SoFi', 'Banking rate sheet', 'https://www.sofi.com/legal/banking-rate-sheet', 'Checking and Savings', 'Standard Savings and Checking APYs and eligible activity', { qualifications: 'Reconcile the effective rate sheet with product terms before approval.' }),
  'sofi-plus': source('SoFi', 'SoFi Plus membership', 'https://www.sofi.com/sofi-plus/', 'SoFi Plus', 'Membership price, enhanced APY, eligible balance and limits', { qualifications: 'Provider documents differed. The enhanced APY has no preset in the calculators. Check which terms apply to your account.' }),
  'sofi-terms': source('SoFi', 'Terms of use', 'https://www.sofi.com/terms-of-use/', 'SoFi Plus and banking', 'Membership and account terms'),
  'sofi-advisory': source('SoFi', 'Robo Invest advisory fees', 'https://support.sofi.com/hc/en-us/articles/360039716332-Are-there-advisory-fees-for-SoFi-Robo-Invest-accounts', 'Robo Invest', 'Annual advisory fee and potential additional costs'),
  'sofi-minimums': source('SoFi', 'Minimum amount to invest', 'https://support.sofi.com/hc/en-us/articles/360040122431-What-s-the-minimum-amount-to-invest', 'SoFi Invest', 'Automated and self-directed minimums'),
  'sofi-rebalance': source('SoFi', 'Robo Invest support', 'https://support.sofi.com/hc/en-us/search?query=robo%20invest%20rebalancing%20tax%20loss%20harvesting', 'Robo Invest', 'Rebalancing and treatment of tax-loss harvesting', { qualifications: 'Find and verify the specific support article before publication.' }),
  'sofi-invest': source('SoFi', 'SoFi Invest', 'https://www.sofi.com/invest/', 'SoFi Invest', 'Automated investing, self-directed investing and account types'),
  'sofi-loans': source('SoFi', 'Financial products', 'https://www.sofi.com/', 'Borrowing and banking', 'Breadth of lending and money management products'),
  'wf-cash': source('Wealthfront', 'Cash Account', 'https://www.wealthfront.com/cash', 'Cash Account', 'Base APY, account minimum and banking features', { effectiveOn: '2026-11-13', qualifications: 'The effective date and APY were supplied in the brief and await independent confirmation.' }),
  'wf-pricing': source('Wealthfront', 'Pricing', 'https://www.wealthfront.com/pricing', 'Automated Investing and Cash Account', 'Account fees and minimums'),
  'wf-structure': source('Wealthfront', 'What is the Cash Account?', 'https://support.wealthfront.com/hc/en-us/articles/360043196472-What-is-the-Wealthfront-Cash-Account', 'Cash Account', 'Brokerage arrangement, banking features and transfers'),
  'wf-fees': source('Wealthfront', 'Understanding Wealthfront fees', 'https://support.wealthfront.com/hc/en-us/articles/13992378758676-Understanding-Wealthfront-fees', 'Automated Investing', 'Advisory fees and investments with their own expenses'),
  'wf-tlh': source('Wealthfront', 'Tax-Loss Harvesting', 'https://support.wealthfront.com/hc/en-us/articles/209348486-Tax-Loss-Harvesting', 'Automated Investing', 'Eligibility and limitations of automated tax-loss harvesting'),
  'wf-insurance': source('Wealthfront', 'FDIC insurance for Cash Accounts', 'https://support.wealthfront.com/hc/en-us/articles/360044302071-FDIC-insurance-for-Cash-Accounts', 'Cash Account', 'Deposit sweep coverage and qualifying balances'),
  'wf-invest': source('Wealthfront', 'Automated investing', 'https://www.wealthfront.com/investing', 'Automated Investing', 'Portfolio management, account types and financial planning'),
  'wf-stock': source('Wealthfront', 'Stock Investing Account', 'https://www.wealthfront.com/stock-investing', 'Stock Investing Account', 'Availability of separate self-directed investing'),
  fdic: source('FDIC', 'Deposit insurance', 'https://www.fdic.gov/resources/deposit-insurance/', 'Insured bank deposits', 'Standard limits, ownership categories and pass-through coverage'),
  sipc: source('SIPC', 'What SIPC protects', 'https://www.sipc.org/for-investors/what-sipc-protects', 'Brokerage accounts', 'Coverage of missing cash and securities and exclusions for investment losses'),
  irs: source('IRS', 'Publication 550', 'https://www.irs.gov/publications/p550', 'Taxable investing', 'Capital losses and wash-sale rules'),
} satisfies Record<string, SourceReference>;

const pct = (value: number) => `${value.toFixed(2)}%`;
const usd = (value: number) => `$${value.toLocaleString('en-US')}`;
const cite = (text: string, ...sources: string[]): EditorialParagraph => ({ text, sources });
const cell = (text: string, ...sources: string[]): ComparisonCell => cite(text, ...sources);
const row = (label: string, a: ComparisonCell, b: ComparisonCell, equivalent = false) => ({ label, cells: [a, b] as const, equivalent });

export const sofiVsWealthfront: FinancialComparison = {
  slug: 'sofi-vs-wealthfront', status: 'published', publishedOn: '2026-12-05', category: { name: 'Investments', slug: 'investments' },
  title: 'SoFi vs Wealthfront: Which Is Better for Your Money?',
  seoTitle: 'SoFi vs Wealthfront: Fees, APY & Investing Compared',
  description: 'Compare SoFi vs Wealthfront on savings APY, investment fees, account minimums, tax-loss harvesting and account protection to understand which platform fits your needs.',
  intro: 'SoFi brings checking, savings, borrowing and investing together. Wealthfront focuses on earning interest on cash and automating investments. Which one fits depends on how you get paid, how much you keep in cash and what you want your investing account to handle.',
  author: { name: 'MicroFinancePost', path: '/about/' }, rateReviewDays: 7,
  providers: [sofi, wealthfront], sources, membership,
  quickAnswer: [
    cite('SoFi is worth a look if you want everyday banking and a lower starting balance for automated investing. Wealthfront is worth a look if you want a cash account or automated tax-loss harvesting in an eligible taxable portfolio.', 'sofi-banking', 'sofi-minimums', 'wf-cash', 'wf-tlh'),
    cite(`Both providers list a ${pct(sofi.investing.fee.value)} annual fee for the standard automated account in the supplied terms. For cash, compare the rate you would actually qualify for after any subscription charges.`, 'sofi-advisory', 'wf-pricing', 'sofi-rates', 'wf-cash'),
  ],
  matrix: [
    row('Provider type', cell('Bank and separate brokerage services', 'sofi-banking', 'sofi-invest'), cell('Brokerage with a partner-bank cash sweep', 'wf-structure')),
    row('Cash product', cell(sofi.cash.name, 'sofi-banking'), cell(wealthfront.cash.name, 'wf-cash')),
    row('Standard savings or cash APY', cell(`${pct(sofi.cash.apy.value)} with qualifying activity`, 'sofi-rates'), cell(`${pct(wealthfront.cash.apy.value)} base APY`, 'wf-cash')),
    row('Qualifying activity', cell('Check direct deposit and qualifying deposit rules', 'sofi-rates'), cell('Check the current base rate and account conditions', 'wf-cash')),
    row('Promotional APY', cell('Temporary offers have separate terms', 'sofi-rates'), cell('Temporary boosts have separate terms', 'wf-cash')),
    row('Cash maintenance fee', cell('$0 monthly in the supplied terms', 'sofi-banking'), cell('$0 monthly in the supplied terms', 'wf-pricing'), true),
    row('Cash account opening minimum', cell('Confirm current opening terms', 'sofi-banking'), cell('$1 in the supplied terms', 'wf-cash')),
    row('Annual robo-advisor fee', cell(pct(sofi.investing.fee.value), sofi.investing.fee.source), cell(pct(wealthfront.investing.fee.value), wealthfront.investing.fee.source), true),
    row('Robo investing minimum', cell(usd(sofi.investing.minimum.value), sofi.investing.minimum.source), cell(usd(wealthfront.investing.minimum.value), wealthfront.investing.minimum.source)),
    row('Self-directed investing', cell('Separate SoFi Invest account', 'sofi-invest'), cell('Separate Stock Investing Account', 'wf-stock')),
    row('Automated portfolio management', cell('Robo Invest', 'sofi-invest'), cell('Automated Investing Account', 'wf-invest')),
    row('Automatic rebalancing', cell('Robo Invest portfolio management', 'sofi-rebalance'), cell('Automated Investing portfolio management', 'wf-invest')),
    row('Tax-loss harvesting', cell('Not included with automated rebalancing in the supplied terms', 'sofi-rebalance'), cell('Eligible taxable automated portfolios', 'wf-tlh')),
    row('Retirement accounts', cell('Check IRA choices and eligibility', 'sofi-invest'), cell('Check IRA choices and eligibility', 'wf-invest')),
    row('Banking features', cell('Checking and savings accounts', 'sofi-banking'), cell('Cash management with account-dependent features', 'wf-structure')),
    row('Debit card', cell('Available for eligible checking accounts', 'sofi-banking'), cell('Availability depends on account setup', 'wf-structure')),
    row('Direct deposit', cell('Available and may affect savings eligibility', 'sofi-rates'), cell('Available with eligible banking features', 'wf-structure')),
    row('ATM access', cell('Check current network and fees', 'sofi-banking'), cell('Check network and account eligibility', 'wf-structure')),
    row('FDIC insurance', cell('Eligible deposits at SoFi Bank, N.A. Compare ownership limits and any separate sweep terms.', 'sofi-banking', 'fdic'), cell('Eligible cash swept to partner banks subject to pass-through requirements.', 'wf-insurance', 'fdic')),
    row('SIPC protection', cell('Confirm brokerage membership and eligibility for the specific account.', 'sofi-invest', 'sipc'), cell('Confirm the product and whether cash is still at the brokerage.', 'wf-structure', 'sipc')),
    row('Financial planning tools', cell('Explore banking and investing tools', 'sofi-banking', 'sofi-invest'), cell('Explore Wealthfront’s goal planning tools', 'wf-invest')),
    row('Customer support', cell('Check support hours and available channels for your account.', 'sofi-banking'), cell('Check support hours and available channels for your account.', 'wf-structure')),
  ],
  useCases: [
    cite('SoFi brings checking and savings together. Wealthfront may suit you if you want to keep spare cash apart from your main checking account.', 'sofi-banking', 'wf-structure'),
    cite('Compare the automated account minimums before opening an account. A lower minimum can help if you plan to start with a small transfer.', 'sofi-minimums', 'wf-pricing'),
    cite('Both platforms offer managed portfolios. Look at available portfolio choices and the cost of the underlying funds.', 'sofi-invest', 'wf-invest', 'wf-fees'),
    cite('Compare standard rates after qualifying activity and recurring charges. A temporary boost can make the first few months look better than the rest of the year.', 'sofi-rates', 'wf-cash'),
    cite('Wealthfront offers automated harvesting for eligible taxable investments. Its value depends on your tax situation and how you invest elsewhere.', 'wf-tlh', 'irs'),
    cite('SoFi offers more ways to borrow. Compare each loan on its own rate, term and fees even if you already bank with the provider.', 'sofi-loans'),
    cite('If goal tracking matters to you, check what each platform can track and whether you can connect accounts you already use.', 'sofi-invest', 'wf-invest'),
  ].map((item, index) => ({ label: ['Everyday banking', 'Beginning investors', 'Automated portfolios', 'Cash savings', 'Tax-conscious investing', 'Lending', 'Financial planning'][index], explanation: item.text, sources: item.sources })),
  sections: [
    { id: 'sofi-overview', title: 'SoFi Overview', paragraphs: [
      cite('SoFi combines checking and savings, credit products and investing. That can be convenient if you want to manage your paycheck, bill money and savings in one place. Review each product individually because a good fit for banking does not automatically make the brokerage or a loan a good fit.', 'sofi-banking', 'sofi-loans', 'sofi-invest'),
      cite('The distinction between SoFi’s automated and self-directed accounts matters. In Robo Invest, the service manages the portfolio. In a self-directed account, you decide what to buy and when. If you only want to start an automated account with a modest amount, compare the robo minimums before considering other features.', 'sofi-minimums', 'sofi-invest'),
    ] },
    { id: 'wealthfront-overview', title: 'Wealthfront Overview', paragraphs: [
      cite('Wealthfront offers a Cash Account and separate investing accounts, including an automated portfolio. The Cash Account is a brokerage product that sends eligible balances to participating banks. Its terms explain how transferred cash is handled and which everyday banking features apply.', 'wf-structure', 'wf-invest'),
      cite('The automated account is designed for investors who want help maintaining a portfolio. Financial planning tools can help put an investing goal in context. The questions to ask are whether the platform supports your account type, how much it costs and whether you can meet the minimum without using cash you need soon.', 'wf-invest', 'wf-pricing'),
    ] },
    { id: 'savings', title: 'SoFi vs Wealthfront for Savings and Cash Management', module: 'savings', paragraphs: [
      cite(`Start with the rate that applies to you. The supplied example uses ${pct(sofi.cash.apy.value)} on qualifying SoFi savings and ${pct(wealthfront.cash.apy.value)} on Wealthfront’s Cash Account. SoFi’s supplied alternative savings rate without qualifying activity is ${pct(sofi.cash.alternateApy!.value)}. The checking rate follows separate terms, so avoid using the savings APY to estimate interest on your entire checking and savings balance.`, 'sofi-rates', 'wf-cash'),
      cite('The rate spread matters more when the balance is larger and stays in the account longer. If your balance regularly drops when bills clear, a projection based on your highest monthly balance will overstate interest. Test both your typical balance and a lower one. Try the same contribution schedule for both providers.', 'sofi-rates', 'wf-cash'),
      cite('Check how you can deposit and withdraw money before moving an emergency fund. A transfer may take longer than spending directly from the account. Maintenance fees are only one piece of the comparison. Confirm transfer fees or ATM fees you might actually pay and whether the features you need come with your account setup.', 'sofi-banking', 'wf-structure', 'wf-pricing'),
    ], providerLinks: [{ label: 'Review SoFi’s current rate sheet', source: 'sofi-rates' }, { label: 'View Wealthfront’s current cash terms', source: 'wf-cash' }] },
    { id: 'membership', title: 'Is SoFi Plus Worth It Compared With Wealthfront?', module: 'membership', paragraphs: [
      cite(`The supplied individual membership example charges ${usd(membership.monthlyFee.value)} per month and applies the enhanced APY to the first ${usd(membership.cap.value)} of eligible savings. The ordinary qualifying rate applies to the excess in this scenario. Confirm that the current rate sheet and membership terms describe the same account and effective dates, especially for joint accounts.`, 'sofi-plus', 'sofi-rates', 'sofi-terms'),
      cite('The fee is the same whether you save a little or a lot. At lower balances, the extra interest may not cover it. Once you pass the eligible balance limit, each additional dollar earns the ordinary rate in this model. The calculator isolates the savings benefit so you can decide how much value you would put on the membership’s other features separately.', 'sofi-plus', 'wf-cash'),
    ] },
    { id: 'investing', title: 'SoFi vs Wealthfront for Investing', paragraphs: [
      cite(`The standard automated investing minimums in the supplied terms are ${usd(sofi.investing.minimum.value)} for SoFi and ${usd(wealthfront.investing.minimum.value)} for Wealthfront. Start by checking which minimum a new account must meet and whether moving money into the account is different from having enough to begin investing.`, 'sofi-minimums', 'wf-pricing'),
      cite('Compare how each service constructs and rebalances portfolios, which investments the account can hold and which retirement accounts it supports. If you are moving an existing IRA or taxable portfolio, ask how your existing holdings will be treated and whether any investments need to be sold. A taxable sale may have consequences beyond the transfer itself.', 'sofi-invest', 'sofi-rebalance', 'wf-invest', 'irs'),
      cite('Self-directed investing is a different service. Compare its trading and account terms separately if you plan to choose individual holdings or use the platform for experiments outside your main portfolio. Both providers describe separate self-directed choices.', 'sofi-invest', 'wf-stock'),
    ] },
    { id: 'fees', title: 'SoFi vs Wealthfront Fees and Account Minimums', module: 'fees', paragraphs: [
      cite('An advisory fee is the charge for managing an investment account. A fund expense ratio covers operating costs of an underlying fund. You can pay both even when the cash account has no monthly maintenance fee. Transaction charges and fund expenses vary by product, so use the pricing for the specific account and investments you’re considering.', 'sofi-advisory', 'wf-pricing', 'wf-fees'),
      cite('At the same advisory rate, a difference in fund expenses, account features or minimums can still influence your decision. Compare costs using the same average balance for both providers. The calculator holds that balance constant so you can isolate fees from any assumptions about markets or investment performance.', 'sofi-advisory', 'wf-fees'),
    ], providerLinks: [{ label: 'Review SoFi’s advisory fees', source: 'sofi-advisory' }, { label: 'Review Wealthfront’s fees', source: 'wf-fees' }] },
    { id: 'tax-loss-harvesting', title: 'Tax-Loss Harvesting Compared', paragraphs: [
      cite('Tax-loss harvesting generally involves selling an investment that has declined to realize a loss. Depending on the tax rules and your circumstances, that loss can offset certain gains or income. Automatically selling and replacing positions can also affect what you hold and what gains you may owe later.', 'irs', 'wf-tlh'),
      cite('Wealthfront describes automated harvesting for eligible taxable portfolios. The supplied SoFi research treats rebalancing and harvesting as separate features. Check the actual support terms for your product before assuming an automated account includes both. Rebalancing aims to restore your investment mix, while a harvesting trade is prompted by a loss.', 'wf-tlh', 'sofi-rebalance'),
      cite('The wash-sale rules can matter if you buy a substantially identical investment in the applicable period around a sale. Activity in other accounts can complicate the picture. For a side-by-side fee comparison, leave possible tax savings out unless you can evaluate them for your situation.', 'irs', 'wf-tlh'),
    ] },
    { id: 'banking-features', title: 'Banking Features and Everyday Money Management', paragraphs: [
      cite('Start with a list of the tasks your main account has to handle. If your paycheck lands there, check direct deposit, the timing of access and whether that activity affects your savings rate. Then confirm debit card eligibility, ATM access and how to pay bills from the account.', 'sofi-banking', 'sofi-rates', 'wf-structure'),
      cite('If you use cash or move money often, read the terms for your specific account setup. Confirm transfer limits and processing times and how you would reach support when a transfer is held. These operational differences may matter more than a small rate spread if the account holds your bill money.', 'sofi-banking', 'wf-structure'),
    ] },
    { id: 'account-safety', title: 'Are SoFi and Wealthfront Safe?', paragraphs: [
      cite('FDIC insurance covers eligible deposits if an insured bank fails, within the applicable limits. The standard limit is $250,000 per depositor, per insured bank, for each ownership category. When you use a sweep program, deposits you already hold at a participating bank in the same ownership category may count toward that bank’s limit.', 'fdic'),
      cite('SoFi Bank, N.A., holds eligible bank deposits under its deposit terms. Wealthfront Brokerage LLC uses a network of participating banks for eligible swept cash. The program limit depends on the account ownership category, participating banks and pass-through eligibility. Check which banks receive your money and how your existing deposits affect coverage.', 'sofi-banking', 'wf-insurance', 'fdic'),
      cite('Cash waiting to move may have different treatment from cash that has arrived at a program bank. Check the brokerage disclosure and the status of the funds. SIPC protection may apply to missing cash or securities when a member brokerage fails. A stock or fund losing value in the market is outside that protection.', 'wf-structure', 'wf-insurance', 'sipc'),
    ] },
    { id: 'apps', title: 'Mobile Apps and Financial Tools', paragraphs: [
      cite('The provider documentation describes SoFi’s banking and investing features and Wealthfront’s cash and investment management tools. Compare the tasks you want to do from a phone, including transfers, finding account documents and managing money alerts. Features can differ by product or account eligibility.', 'sofi-banking', 'sofi-invest', 'wf-structure', 'wf-invest'),
      cite('If you use financial planning features, check which accounts can be connected and how balances update. This comparison is based on product documentation and calculator examples. The editorial team has yet to complete a hands-on app review.', 'sofi-invest', 'wf-invest'),
    ] },
    { id: 'sofi-pros-cons', title: 'SoFi Pros and Cons', paragraphs: [
      cite('The banking and investing combination can be useful if you already plan to use more than one product. Test whether you would meet the savings requirements with your existing paycheck and transfer habits.', 'sofi-banking', 'sofi-rates', 'sofi-minimums', 'sofi-advisory'),
    ], prosCons: { benefits: ['Checking and savings in one relationship.', 'Lower automated entry minimum in the supplied comparison.', 'Access to additional borrowing and investing products.'], limitations: ['The higher standard savings APY requires qualifying activity.', 'The paid tier has a subscription cost and balance cap.', 'The standard robo account charges an advisory fee.'] } },
    { id: 'wealthfront-pros-cons', title: 'Wealthfront Pros and Cons', paragraphs: [
      cite('The combination of cash management and portfolio automation can work well if your main day-to-day bank already meets your needs. Check the Cash Account eligibility rules for any banking capabilities you plan to use.', 'wf-cash', 'wf-structure', 'wf-pricing', 'wf-tlh'),
    ], prosCons: { benefits: ['A dedicated Cash Account with a published base APY.', 'Automated tax-loss harvesting for eligible taxable portfolios.', 'Portfolio management and goal planning.'], limitations: ['Higher automated investing minimum in the supplied comparison.', 'Coverage on swept deposits depends on bank placement and eligibility.', 'Banking features depend on your account setup.'] } },
    { id: 'who-sofi', title: 'Who Is SoFi a Better Fit For?', paragraphs: [
      cite('Look at SoFi if you want checking and savings together or plan to start automated investing with a small amount. Check whether you can keep earning the qualifying savings APY if your employment or deposit routine changes. If you are also considering a loan, use its published cost and repayment terms to make a separate comparison.', 'sofi-banking', 'sofi-rates', 'sofi-minimums', 'sofi-loans'),
      cite('If you would pay for SoFi Plus only to earn interest, test a normal balance and the lowest balance you expect during the year. The subscription figure belongs in both comparisons.', 'sofi-plus'),
    ] },
    { id: 'who-wealthfront', title: 'Who Is Wealthfront a Better Fit For?', paragraphs: [
      cite('Look at Wealthfront if you want a dedicated cash account or if you can meet the automated-investing minimum and want help managing an eligible taxable portfolio. An accessible cash balance and a long-term investing balance serve different purposes. Evaluate the cash and brokerage products independently.', 'wf-cash', 'wf-pricing', 'wf-tlh'),
      cite('If you want Wealthfront to replace a main checking account, confirm the debit, bill payment and transfer features available for your ownership and account type. Compare those features alongside the APY.', 'wf-structure', 'wf-cash'),
    ] },
    { id: 'methodology', title: 'How We Compared SoFi and Wealthfront', paragraphs: [
      cite('We organized the supplied product research around three decisions readers can make with the same inputs for both providers. The cash comparison uses ordinary rates. The membership module accounts for the paid tier separately. The investment cost module holds the balance constant and separates advisory fees from fund expenses.', 'sofi-rates', 'sofi-plus', 'wf-cash', 'sofi-advisory', 'wf-fees'),
      cite('The source list identifies which product each reference covers and flags the conflicting SoFi rate records. This comparison uses a dated research snapshot. Check the provider’s current effective dates, deposit requirements, fees and protection disclosures before opening an account. The models exclude promotional boosts and taxes and cannot predict changes in rates.', 'sofi-terms', 'wf-insurance', 'fdic', 'sipc'),
    ] },
  ],
  faqs: [
    { question: 'Is SoFi or Wealthfront better for savings?', answer: cite('Compare the rates you qualify for and any membership cost. Wealthfront leads the standard-rate example under the modeled assumptions. A qualifying SoFi Plus balance can change that result after the subscription cost is accounted for.', 'sofi-rates', 'sofi-plus', 'wf-cash') },
    { question: 'Does SoFi or Wealthfront have lower investment fees?', answer: cite(`The standard automated accounts both have a ${pct(sofi.investing.fee.value)} annual advisory fee in the supplied terms. Fund expenses, account minimums and any other charges can differ.`, 'sofi-advisory', 'wf-pricing', 'wf-fees') },
    { question: 'Are SoFi and Wealthfront FDIC insured?', answer: cite('Eligible SoFi Bank deposits can receive FDIC coverage. Wealthfront offers a brokerage cash account and sweeps eligible funds to participating banks, where pass-through coverage can apply. Check ownership categories, other deposits at the same banks and current program terms.', 'sofi-banking', 'wf-insurance', 'fdic') },
  ],
  verdict: [
    cite('Choose the features you would use most. SoFi makes sense to investigate if you want checking, borrowing and a lower automated investing minimum. Wealthfront deserves a look if you want a dedicated cash account, portfolio automation or eligible taxable-account harvesting.', 'sofi-banking', 'sofi-minimums', 'wf-cash', 'wf-tlh'),
    cite('For savings, put your expected balance and qualifying rate into the calculator. For investing, compare the full cost and the minimum you can comfortably fund. Verify the current provider terms before moving money.', 'sofi-rates', 'sofi-advisory', 'wf-cash', 'wf-pricing'),
  ],
  tools: ['savings-calculator', 'compound-interest-calculator', 'retirement-calculator'],
  related: [
    { label: 'Best Banks for Checking Accounts', href: '/best-banks-for-checking-accounts/' },
    { label: 'Best Robo-Advisors', href: '/best-robo-advisors/' },
  ],
};
