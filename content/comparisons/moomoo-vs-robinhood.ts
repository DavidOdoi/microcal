import type { FinancialComparison, ProviderProfile, SourceReference } from '@/lib/financial-comparison';
import { moomooCopy } from './moomoo-vs-robinhood-article';

const researchDate = '2026-12-05';
const moomooSite = 'https://www.moomoo.com/us/';
const robinhoodSite = 'https://robinhood.com/us/en/';
const official = (provider: string, title: string, url: string, product: string, claim: string, qualifications?: string, effectiveOn?: string): SourceReference =>
  ({ provider, title, url, product, claim, researchedOn: researchDate, qualifications, effectiveOn });

const sources = {
  'moomoo-pricing': official('Moomoo', 'US pricing', moomooSite + 'pricing', 'US retail brokerage', 'Stock, ETF, and options pricing'),
  'moomoo-fees': official('Moomoo', 'US resident fee schedule', moomooSite + 'support/topic4_66', 'US retail brokerage', 'Contract and platform charges', 'The zero-dollar US stock platform fee is promotional. The supplied update date applies to the US-resident schedule.', '2026-10-01'),
  'moomoo-fractional': official('Moomoo', 'Fractional trading guide', moomooSite + 'support/topic4_480', 'Universal Account', 'Fractional purchase minimum and eligibility'),
  'moomoo-accounts': official('Moomoo', 'US account types', moomooSite + 'support/topic4_275', 'US brokerage accounts', 'Account types and individual retirement account availability'),
  'moomoo-level2': official('Moomoo', 'Level 2 market data', moomooSite + 'feature/level2data', 'US market data', 'Eligibility and 30-day average account-value requirement'),
  'moomoo-stock': official('Moomoo', 'US stock trading', moomooSite + 'invest/stocks', 'Stocks', 'Charting, brokerage features and supported markets'),
  'moomoo-margin': official('Moomoo', 'Margin documentation', moomooSite + 'invest/margin', 'US long margin', 'Variable interest rate and margin rules'),
  'moomoo-paper': official('Moomoo', 'Paper trading instructions', moomooSite + 'support/topic3_16', 'Paper trading', 'Availability of simulation'),
  'robinhood-fees': official('Robinhood', 'Trading fees', robinhoodSite + 'support/articles/trading-fees-on-robinhood/', 'US retail brokerage', 'Stock, ETF and index options charges'),
  'robinhood-gold': official('Robinhood', 'Gold membership terms', robinhoodSite + 'support/articles/gold-overview/', 'Robinhood Gold', 'Annual and monthly pricing, margin benefit and program features'),
  'robinhood-fractional': official('Robinhood', 'Fractional share guide', robinhoodSite + 'support/articles/fractional-shares/', 'Brokerage account', 'Fractional minimum and eligible securities'),
  'robinhood-legend': official('Robinhood', 'Robinhood Legend documentation', robinhoodSite + 'support/articles/get-started-with-robinhood-legend/', 'Legend', 'Desktop trading and data entitlements'),
  'robinhood-ira': official('Robinhood', 'IRA overview', robinhoodSite + 'support/articles/ira-overview/', 'Self-directed IRA', 'Individual retirement account availability'),
  'robinhood-match': official('Robinhood', 'IRA match FAQ', robinhoodSite + 'support/articles/ira-match-faq/', 'Self-directed IRA', 'Match rates and retention conditions', 'Managed IRA contributions are excluded from the supplied match terms.'),
  'robinhood-protection': official('Robinhood', 'Account protection', robinhoodSite + 'support/articles/360001226546/', 'US securities brokerage', 'SIPC membership and product coverage exclusions'),
  'robinhood-margin': official('Robinhood', 'Margin rate schedule', robinhoodSite + 'support/articles/margin-rates/', 'Settled margin borrowing', 'Variable rate tiers', 'The supplied official snapshots conflict. No definitive rate is used.'),
  'moomoo-protection': official('Moomoo', 'US brokerage disclosures', moomooSite, 'Moomoo Financial Inc.', 'Specific product and brokerage entity disclosures'),
  sipc: official('SIPC', 'What SIPC protects', 'https://www.sipc.org/for-investors/what-sipc-protects', 'Securities accounts', 'Scope, limits and exclusions of SIPC protection'),
  sec: official('SEC', 'Investor education', 'https://www.investor.gov/', 'Margin and investment risk', 'Risks of borrowing and product eligibility'),
  irs: official('IRS', 'Retirement plans', 'https://www.irs.gov/retirement-plans', 'IRAs', 'Annual contribution limits and eligibility rules'),
};

function figure<T extends number | null>(value: T, unit: 'cents' | 'basis points', source: keyof typeof sources, eligibility: string) {
  return { value, unit, source, eligibility, researchDate, verification: value === null ? 'unresolved' : 'supplied' } as const;
}

export const brokerageFacts = {
  moomoo: {
    stock: figure(0, 'cents', 'moomoo-fees', 'Eligible US-resident retail stock trades'),
    etf: figure(0, 'cents', 'moomoo-fees', 'Eligible US-resident retail ETF trades'),
    stockPlatform: figure(0, 'cents', 'moomoo-fees', 'Qualifying US stock trades under the supplied promotion'),
    equityOptions: figure(0, 'cents', 'moomoo-fees', 'Ordinary retail stock and ETF options'),
    indexOptions: figure(50, 'cents', 'moomoo-fees', 'Executed retail index option contract'),
    fractional: figure(500, 'cents', 'moomoo-fractional', 'Eligible Universal Account purchase'),
    margin: figure(680, 'basis points', 'moomoo-margin', 'Variable US long margin'),
    level2: figure(10000, 'cents', 'moomoo-level2', 'Minimum qualifying 30-day average account value'),
    minimumDeposit: figure(0, 'cents', 'moomoo-accounts', 'Ordinary eligible account'),
  },
  robinhood: {
    stock: figure(0, 'cents', 'robinhood-fees', 'Eligible US retail stock trades'),
    etf: figure(0, 'cents', 'robinhood-fees', 'Eligible US retail ETF trades'),
    equityOptions: figure(0, 'cents', 'robinhood-fees', 'Ordinary retail stock and ETF options'),
    indexOptions: figure(50, 'cents', 'robinhood-fees', 'Executed retail index option contract'),
    goldIndexOptions: figure(35, 'cents', 'robinhood-fees', 'Executed retail index option contract for eligible Gold subscribers'),
    fractional: figure(100, 'cents', 'robinhood-fractional', 'Eligible fractional purchase'),
    margin: figure(null, 'basis points', 'robinhood-margin', 'Lowest borrowing tier. Conflicting snapshots are unresolved.'),
    goldMarginAllowance: figure(100000, 'cents', 'robinhood-gold', 'First eligible amount under current Gold terms'),
    standardMatch: figure(100, 'basis points', 'robinhood-match', 'Eligible self-directed IRA contributions'),
    goldMatch: figure(300, 'basis points', 'robinhood-match', 'Eligible Gold contributions subject to membership and retention rules'),
    goldMonthly: figure(500, 'cents', 'robinhood-gold', 'Standard monthly billing'),
    goldAnnual: figure(5000, 'cents', 'robinhood-gold', 'Standard annual billing'),
  },
};
const [m, r] = [brokerageFacts.moomoo, brokerageFacts.robinhood];
const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n / 100).replace(/\.00$/, '');
const rate = (n: number) => `${n / 100}%`;
const metric = (label: string, fact: ReturnType<typeof figure<number>>) => ({ label, display: fact.unit === 'cents' ? money(fact.value) : rate(fact.value), source: fact.source });
const billing = { monthlyCents: r.goldMonthly.value, annualCents: r.goldAnnual.value };
const moomoo: ProviderProfile = {
  id: 'moomoo', name: 'Moomoo', website: moomooSite, accent: 'orange', summary: 'Research-oriented brokerage with market depth, charting and paper trading.',
  metrics: [metric('US stock commission', m.stock), metric('Fractional purchase minimum', m.fractional), metric('Retail index options per contract', m.indexOptions), metric('Variable US long margin', m.margin)],
  limitation: { text: 'The supplied US account documentation does not list IRAs. Stock platform pricing is promotional and additional trading charges can apply.', sources: ['moomoo-accounts', 'moomoo-fees'] },
};
const robinhood: ProviderProfile = {
  id: 'robinhood', name: 'Robinhood', website: robinhoodSite, accent: 'green', summary: 'Retail investing with small fractional purchases, retirement accounts and desktop trading.',
  metrics: [metric('US stock commission', r.stock), metric('Fractional purchase minimum', r.fractional),
    { label: 'Retail index options per contract', display: `${money(r.goldIndexOptions.value)}–${money(r.indexOptions.value)}`, source: r.indexOptions.source },
    metric('Gold annual membership', r.goldAnnual)],
  limitation: { text: 'Enhanced IRA matching has retention conditions. A comprehensive paper trading simulator is unconfirmed.', sources: ['robinhood-match', 'robinhood-legend'] },
};
const references = [
  [m.stock.source, r.stock.source], [m.etf.source, r.etf.source], [m.equityOptions.source, r.equityOptions.source],
  [m.indexOptions.source, r.indexOptions.source], [m.fractional.source, r.fractional.source], ['moomoo-pricing', 'robinhood-gold'],
  ['moomoo-stock', 'robinhood-legend'], ['moomoo-paper', 'robinhood-legend'], ['moomoo-accounts', 'robinhood-ira'],
  ['moomoo-accounts', 'robinhood-match'], ['moomoo-stock', 'robinhood-fees'], ['moomoo-protection', 'robinhood-protection'],
];
const displays = new Map<number, [string, string]>([
  [0, [money(m.stock.value), money(r.stock.value)]], [1, [money(m.etf.value), money(r.etf.value)]], [2, [money(m.equityOptions.value), money(r.equityOptions.value)]],
  [3, [money(m.indexOptions.value), `${money(r.indexOptions.value)} standard; ${money(r.goldIndexOptions.value)} Gold`]],
  [4, [money(m.fractional.value), money(r.fractional.value)]], [5, ['Not required for standard brokerage pricing', `${money(r.goldMonthly.value)}/month or ${money(r.goldAnnual.value)}/year for Gold`]],
  [9, ['Not applicable', `${rate(r.standardMatch.value)} standard; ${rate(r.goldMatch.value)} Gold`]],
]);

export const moomooVsRobinhood: FinancialComparison = {
  ...moomooCopy,
  slug: 'moomoo-vs-robinhood', status: 'published', publishedOn: '2026-12-05', category: { name: 'Investments', slug: 'investments' }, categoryLabel: 'Investment platform comparison',
  seoTitle: 'Moomoo vs Robinhood 2026: Fees, Features & Trading',
  description: 'Compare Moomoo vs Robinhood on trading fees, margin rates, research tools, fractional shares and account features before choosing a broker.',
  author: { name: 'MicroFinancePost', path: '/about/' }, rateReviewDays: 7,
  economicNotice: 'Fees and account terms use the supplied December 5, 2026 research. Independent verification is pending. Robinhood’s precise current margin rate is unresolved.',
  providers: [moomoo, robinhood], sources,
  matrix: moomooCopy.matrix.map(([label, first, second], index) => {
    const [a, b] = displays.get(index) ?? [first, second];
    return { label, equivalent: index <= 2, cells: [{ text: a, sources: [references[index][0]] }, { text: b, sources: [references[index][1]] }] };
  }),
  matrixNote: { ...moomooCopy.matrixNote, sources: ['moomoo-pricing', 'robinhood-fees', 'moomoo-accounts', 'robinhood-ira'] },
  useCases: [
    { label: 'Small fractional purchases', explanation: 'Robinhood has the lower minimum in the supplied terms. Eligibility applies to both brokers.', sources: ['moomoo-fractional', 'robinhood-fractional'] },
    { label: 'Research and simulation', explanation: 'Moomoo documents paper trading and qualifying Level 2 data. Compare the desktop tools and live data you actually use.', sources: ['moomoo-paper', 'moomoo-level2', 'robinhood-legend'] },
    { label: 'Retirement investing', explanation: 'Robinhood offers eligible self-directed IRAs. Check retention rules and subscription costs before valuing a match.', sources: ['moomoo-accounts', 'robinhood-match'] },
    { label: 'Index options costs', explanation: 'Compare fees at the number of contracts you already expect to execute. Other costs and investment risks still apply.', sources: ['moomoo-fees', 'robinhood-fees'] },
  ],
  tradingContracts: { providers: [moomoo.name, robinhood.name], standardFeesCents: [m.indexOptions.value, r.indexOptions.value], goldFeeCents: r.goldIndexOptions.value, billing },
  retirementMatch: { provider: robinhood.name, standardBasisPoints: r.standardMatch.value, goldBasisPoints: r.goldMatch.value, billing, taxYear: 2026, irsUrl: sources.irs.url },
  tools: ['investment-return-calculator', 'compound-interest-calculator', 'retirement-calculator', 'capital-gains-tax-calculator'],
  related: [],
};
