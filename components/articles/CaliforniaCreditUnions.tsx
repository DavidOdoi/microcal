import dynamic from 'next/dynamic';
import data from '@/content/california-credit-unions.json';
import type { ComparisonEstimator } from '@/lib/financial-comparison';
import type { ComparisonFact } from './CommercialProductComparison';
import { RoundupArticle, type RoundupArticleContent } from './RoundupArticle';

const ScenarioComparisonCalculator = dynamic(() => import('./FinancialComparisonTools').then(module => module.ScenarioComparisonCalculator));
const publishedOn = '2026-11-27';
const [opening, background, existingOptions, approach] = data.intro.split('\n\n');

const attributes = [
  { id: 'fee', label: 'Monthly checking fee' },
  { id: 'deposit', label: 'Minimum checking opening deposit' },
  { id: 'membershipSavings', label: 'Membership savings requirement' },
  { id: 'eligibility', label: 'Membership eligibility' },
  { id: 'apy', label: 'Savings APY' },
  { id: 'atms', label: 'ATM network' },
  { id: 'branches', label: 'Branch accessibility' },
  { id: 'insurance', label: 'Share insurance' },
  { id: 'digital', label: 'Digital banking' },
];

const checkingSources: Record<string, string> = {
  'golden-1': 'https://www.golden1.com/checking/free-checking-account',
};

const branchSources: Record<string, string> = {
  schoolsfirst: 'https://www.schoolsfirstfcu.org/locations/san-diego-mission-valley-branch',
  sdccu: 'https://www.sdccu.com/credit-union-branch-locations/solana-beach-branch/',
};

const feeDetails: Record<string, { value: string; conditions: string }> = {
  'golden-1': { value: '$0', conditions: 'Free Checking. Optional services may incur fees.' },
  schoolsfirst: { value: '$0', conditions: 'Free Checking. A $25 opening deposit applies.' },
  sdccu: { value: '$0', conditions: 'Free Checking with eStatements. Paper statements cost $2 monthly.' },
  safe: { value: '$0', conditions: 'Freedom Checking. Other account types may have fees.' },
};

const branchDetails: Record<string, string> = {
  'golden-1': 'Concentrated in California',
  schoolsfirst: 'California locations, including San Diego–Mission Valley',
  patelco: 'Selected California communities',
  sdccu: 'Primarily San Diego, Riverside and Orange counties',
  'first-tech': 'Accessibility varies by location',
  'california-credit-union': '25 branches, concentrated in Southern California',
  safe: 'Greater Sacramento and surrounding counties',
};

const savingsCalculator: ComparisonEstimator = {
  title: 'Compare monthly account fees',
  note: 'Enter the fee you actually pay and the fee you expect after any waivers. The estimate covers monthly maintenance fees only. Check ATM, overdraft and other charges separately.',
  fields: [
    { id: 'current', label: 'Current monthly fee', unit: 'usd', initial: 12, max: 1000 },
    { id: 'new', label: 'New monthly fee', unit: 'usd', initial: 0, max: 1000 },
  ],
  outputs: [
    { label: 'Current annual fees', expression: { op: 'multiply', args: ['current', 12] } },
    { label: 'New annual fees', expression: { op: 'multiply', args: ['new', 12] } },
    { label: 'Annual savings (negative means higher fees)', expression: { op: 'round-cents', args: [{ op: 'multiply', args: [{ op: 'subtract', args: ['current', 'new'] }, 12] }] } },
  ],
};

export const californiaCreditUnionsContent = {
  title: data.title,
  description: data.description,
  category: data.category,
  path: '/best-credit-unions-in-california/',
  editorial: {
    label: 'Banking and credit unions',
    author: { name: 'MicroFinancePost', path: '/about/', type: 'Organization' },
    publishedOn,
    updatedOn: '2026-12-11',
    methodologyHref: '#methodology',
    disclosure: { href: '/terms-of-service/#third-parties', text: 'Affiliate policy' },
  },
  intro: [opening, approach].join('\n\n'),
  editorialNote: data.editorialNote,
  methodology: 'We compared publicly available information on membership eligibility, everyday account features, fees, ATM and branch access, and financial services. Each pick reflects a different reader need. The reported dates in the comparison refer to the original article, and some details may have changed. Confirm current fees, rates and eligibility with each institution. A missing APY means a current savings rate was not verified. Use the [NCUA credit union locator](https://mapping.ncua.gov/) to confirm membership in the federal share insurance program and review [what federal share insurance covers](https://ncua.gov/consumers/share-insurance-coverage).',
  picks: data.picks.map(pick => {
    const originalFacts = Object.fromEntries(pick.facts.map(({ label, value }) => [label, value]));
    const officialChecking = checkingSources[pick.id];
    const officialBranch = branchSources[pick.id];
    const fee = feeDetails[pick.id];
    const insurance = originalFacts['Federal share insurance'];
    const eligibility = originalFacts['Primary membership route'];
    const report = (value: string | undefined, source = pick.product, conditions?: string): ComparisonFact | undefined =>
      value ? { value, source, conditions, reportedOn: publishedOn } : undefined;

    return {
      ...pick,
      eligibility,
      facts: {
        fee: report(fee?.value, officialChecking, fee?.conditions),
        deposit: report(originalFacts['Free checking opening deposit'], officialChecking, 'Applies to the free checking option described in this guide.'),
        membershipSavings: report(originalFacts['Membership savings requirement']),
        eligibility: report(eligibility),
        atms: report(originalFacts['ATM network']),
        branches: report(branchDetails[pick.id], officialBranch),
        insurance: report(insurance && 'Federally insured by the NCUA', 'https://mapping.ncua.gov/'),
        digital: report(originalFacts['Mobile banking'] && 'Mobile banking available'),
      },
      additionalFacts: pick.facts.filter(({ label }) => ['Free checking', 'Rewards checking', 'Savings products', 'Business banking', 'Financial counseling'].includes(label)),
      highlights: pick.facts.filter(({ label }) => !['Primary membership route', 'Membership'].includes(label)).slice(0, 3),
      sources: [
        { label: `${pick.name} official site`, href: pick.product },
        ...(officialChecking ? [{ label: 'Free Checking account details', href: officialChecking }] : []),
        ...(officialBranch ? [{ label: 'Official branch details', href: officialBranch }] : []),
        ...(pick.id === 'schoolsfirst' ? [{
          label: 'Summer Saver account details',
          href: 'https://www.schoolsfirstfcu.org/products/just-for-school-employees/savings/summer-saver',
        }] : []),
      ],
    };
  }),
  comparison: { ...data.comparison, attributes, summaryAttributes: ['fee', 'deposit', 'eligibility', 'atms'] },
  buyingGuide: data.sections.slice(0, 3).map((section, index) => index === 0
    ? { ...section, body: [background, existingOptions, section.body].join('\n\n') }
    : section),
  faq: data.sections[3],
  verdict: data.sections[4],
  related: [
    { label: 'Best Banks for Checking Accounts', href: '/best-banks-for-checking-accounts/' },
    { label: 'High-Yield Savings Account Calculator', href: '/savings/high-yield-savings-account-calculator/' },
    { label: 'Emergency Fund Calculator', href: '/savings/emergency-fund-calculator/' },
    { label: 'Loan Comparison Calculator', href: '/calculators/loan-comparison-calculator/' },
  ],
} satisfies RoundupArticleContent;

export function CaliforniaCreditUnions() {
  return <RoundupArticle article={californiaCreditUnionsContent} tool={<ScenarioComparisonCalculator config={savingsCalculator} />} />;
}
