import dynamic from 'next/dynamic';
import { publisher } from '@/lib/editorial';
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
  note: 'Enter the fee you actually pay and the fee you expect after any waivers. Annual savings = (current monthly fee − new monthly fee) × 12. For example, $12 a month versus $0 saves $144 a year in maintenance fees. Check ATM, overdraft and other charges separately.',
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
    author: publisher,
    publishedOn,
    updatedOn: '2026-12-11',
    methodologyHref: '#methodology',
  },
  intro: [opening, approach].join('\n\n'),
  editorialNote: data.editorialNote + ' **Verification pending.** Confirm current fees, minimum deposits, membership requirements and access directly with each institution. See our [affiliate terms](/terms-of-service/#third-parties).',
  methodology: 'We compared publicly available information on membership eligibility, everyday account features, fees, ATM and branch access, and financial services. Each pick reflects a different reader need. The available account details come from the original article. Current financial terms still require confirmation. Confirm current fees, rates and eligibility with each institution. A missing APY means a current savings rate was not verified. Use the [NCUA credit union locator](https://mapping.ncua.gov/) to confirm membership in the federal share insurance program and review [what federal share insurance covers](https://ncua.gov/consumers/share-insurance-coverage).',
  research: {
    category: 'credit-unions',
    evaluation: 'The guide uses publicly available provider information and regulator guidance. It compares seven institutions serving Californians and describes their suitability for different banking needs.',
    recommendations: 'Golden 1 leads for broad California eligibility and everyday banking. The other distinctions reflect specific needs such as educator eligibility, regional branches, savings options or wider ATM access.',
    limitations: 'The guide covers selected institutions and uses public product information. Firsthand account opening and testing are unverified. Current fees, APYs, deposits, membership eligibility and ATM figures require confirmation with the provider.',
    sources: [
      { organization: 'National Credit Union Administration', title: 'Credit Union Locator', url: 'https://mapping.ncua.gov/', claim: 'Look up a credit union and check its federal insurance status.' },
      { organization: 'National Credit Union Administration', title: 'Share Insurance Coverage', url: 'https://ncua.gov/consumers/share-insurance-coverage', claim: 'Explains federal share insurance coverage and limits.' },
    ],
  },
  picks: data.picks.map(pick => {
    const originalFacts = Object.fromEntries(pick.facts.map(({ label, value }) => [label, value]));
    const officialChecking = checkingSources[pick.id];
    const officialBranch = branchSources[pick.id];
    const fee = feeDetails[pick.id];
    const insurance = originalFacts['Federal share insurance'];
    const eligibility = originalFacts['Primary membership route'];
    const report = (label: string, value: string | undefined, source?: string, conditions?: string, title?: string): ComparisonFact | undefined =>
      value ? { value, conditions, citation: {
        organization: source === 'https://mapping.ncua.gov/' ? 'National Credit Union Administration' : pick.name,
        title: title ?? 'Provider website for current terms',
        url: source ?? pick.product, claim: `${label}: ${value}`, conditions, needsVerification: true,
      } } : undefined;

    return {
      ...pick,
      eligibility,
      facts: {
        fee: report('Monthly checking fee', fee?.value, officialChecking, fee?.conditions, officialChecking && 'Free Checking account details'),
        deposit: report('Minimum checking opening deposit', originalFacts['Free checking opening deposit'], undefined, 'Applies to the free checking option described in this guide.'),
        membershipSavings: report('Membership savings requirement', originalFacts['Membership savings requirement']),
        eligibility: report('Membership eligibility', eligibility),
        atms: report('ATM network', originalFacts['ATM network']),
        branches: report('Branch accessibility', branchDetails[pick.id], officialBranch, officialBranch && 'Linked page describes one branch location.', officialBranch && 'Official branch details'),
        insurance: report('Share insurance', insurance && 'Federally insured by the NCUA', 'https://mapping.ncua.gov/', 'Look up the institution to confirm current status.', 'Credit Union Locator'),
        digital: report('Digital banking', originalFacts['Mobile banking'] && 'Mobile banking available'),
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
