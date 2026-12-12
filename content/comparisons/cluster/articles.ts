import { adaptCommercialComparison, type SelectorConfig } from '@/lib/commercial-comparison';
import { davidOdoi } from '@/lib/editorial';
import type { FinancialComparison, SourceReference } from '@/lib/financial-comparison';
import { workforceRates, workforceResearchDate, workforceSources } from '@/lib/international-workforce';
import { gustoPayroll, onPayPayroll, squarePayroll } from '@/lib/payroll-comparison';
import { workforceComparisons } from '../workforce/articles';
import alternatives from './deel-alternatives.json';
import review from './deel-review.json';
import startup from './best-payroll-software-for-startups.json';

const entries = { alternatives, review, startup };
type Variant = keyof typeof entries;
const publicationDates: Record<Variant, string> = {
  alternatives: '2026-12-12',
  review: '2026-12-12',
  startup: '2026-12-12',
};
const descriptions = {
  remote: { name: 'Remote', url: workforceSources.remotePricing, plan: workforceRates.remote.contractors[0].label, label: 'Compare Remote plans' },
  multiplier: { name: 'Multiplier', url: workforceSources.multiplierPricing, plan: workforceRates.multiplier.eor[1].label, label: 'Request Multiplier pricing' },
  oyster: { name: 'Oyster', url: workforceSources.oysterPricing, plan: workforceRates.oyster.contractors[0].label, label: 'Explore Oyster pricing' },
  rippling: { name: 'Rippling', url: 'https://www.rippling.com/pricing', plan: 'Full payroll subscription', label: 'Request Rippling pricing' },
  gusto: { name: 'Gusto', url: workforceSources.gustoPricing, plan: 'Gusto Simple', label: 'View Gusto pricing' },
  deel: { name: 'Deel', url: workforceSources.deelPricing, plan: workforceRates.deel.eor[0].label, label: 'View Deel pricing' },
  onpay: { name: 'OnPay', url: 'https://onpay.com/payroll/software/costs-pricing/', plan: 'Payroll Essentials', label: 'View OnPay pricing' },
  'square-payroll': { name: 'Square Payroll', url: 'https://squareup.com/us/en/payroll/pricing', plan: 'Full-service payroll', label: 'View Square Payroll pricing' },
} as const;

const names: Record<Variant, [keyof typeof descriptions, ...(keyof typeof descriptions)[]]> = {
  alternatives: ['remote', 'multiplier', 'oyster', 'rippling', 'gusto'], review: ['deel'], startup: ['gusto', 'onpay', 'rippling', 'deel', 'square-payroll'],
};
type Choice = SelectorConfig['questions'][number]['choices'][number];
const choice = (label: string, providerIds?: string[], note?: string, required?: boolean): Choice => ({ label, providerIds, note, required });
const question = (prompt: string, ...choices: Choice[]) => ({ prompt, choices });

function selector(variant: Variant, providerIds: string[]): SelectorConfig {
  const common = {
    recommendations: Object.fromEntries(providerIds.map(id => [id, `Review the relevant ${descriptions[id as keyof typeof descriptions].name} services and confirm the full price and eligibility for your workforce.`])),
    tie: 'Compare these services against your actual requirements and confirm complete, equivalent quotes.',
  };
  if (variant === 'alternatives') return {
    ...common, guidance: 'Verify country and role coverage, the applicable contract term and the legal employment model.',
    questions: [
      question('What is your primary requirement?', choice('Affordable contractor administration', ['remote','oyster'], undefined, true), choice('Lower EOR management fees', ['multiplier'], undefined, true), choice('Connected workforce and IT tools', ['rippling'], undefined, true), choice('Ordinary US payroll', ['gusto'], undefined, true)),
      question('Are annual contractual arrangements acceptable?', choice('Yes, include eligible annual pricing'), choice('No, compare monthly arrangements or request quotes')),
      question('Do you require specialist international HR advisory?', choice('Yes', ['oyster'], 'Consider Oyster’s specialist HR advisory alongside the core service you need.'), choice('No')),
      question('Have you confirmed country and service availability?', choice('Yes'), choice('No')),
    ],
    conflicts: [
      { answers: [[3,1]], heading: 'Confirm service and country availability', message: 'Verify that the provider can support your intended workers and countries before choosing.' },
      { answers: [[0,1],[1,1]], heading: 'Compare monthly EOR arrangements', message: 'Compare Multiplier Core monthly and Remote’s standard monthly EOR rate. Confirm eligibility and written monthly terms.' },
    ],
  };
  if (variant === 'review') return {
    ...common, guidance: 'Evaluate coverage and the service agreement separately. This selector does not decide legal worker classification.',
    questions: [
      question('Where are your employees located?', choice('United States only', undefined, 'Evaluate Deel domestic payroll and focused US alternatives.'), choice('Multiple countries', undefined, 'Compare Deel international employment and global payroll.')),
      question('Do you have an employing entity in the target country?', choice('Yes', undefined, 'Evaluate payroll through the employing entity.'), choice('No', undefined, 'Evaluate EOR where Deel can support the specific country and role.')),
      question('Are you engaging independent contractors?', choice('Yes', undefined, 'Evaluate standard contractor management and compare Contractor of Record terms if appropriate.'), choice('No')),
      question('What is your main priority?', choice('Lower administration costs', undefined, 'Compare Deel against narrower, lower-cost services for the same work.'), choice('Centralized international workforce management', undefined, 'Check which Deel services can be administered together under your proposed agreement.')),
    ],
  };
  return {
    ...common, guidance: 'Confirm all required jurisdictions and services before ranking prices.',
    questions: [
      question('What is your current workforce stage?', choice('Hiring first employees', ['gusto','square-payroll']), choice('Growing domestic workforce', ['gusto','onpay']), choice('Scaling across departments', ['rippling']), choice('Expanding internationally', ['deel'])),
      question('Where will employees work?', choice('One US state', ['gusto','onpay','square-payroll','rippling']), choice('Multiple US states', ['onpay','square-payroll','gusto','rippling'], 'Confirm Square’s jurisdiction support and price Gusto Plus or Premium.', true), choice('International locations', ['deel'], 'Check country and service coverage before selecting a provider.', true)),
      question('Do you need connected employee onboarding and IT administration?', choice('Yes', ['rippling'], 'Confirm Rippling supports the required countries and obtain a complete quote.'), choice('No')),
      question('Is minimizing subscription expenses your main priority?', choice('Yes', undefined, 'Compare only complete pricing formulas for services that meet the required jurisdictions.'), choice('No', undefined, 'Compare the required workforce features and complete cost.')),
    ],
    conflicts: [{ answers: [[1,2],[2,0]], heading: 'Compare international employment and IT requirements', message: 'Confirm Deel and Rippling can cover the countries and onboarding or IT services you need. You may need separate tools.' }],
  };
}

function relatedAvailable(href: string) {
  const target = href.replace(/^\/|\/$/g, '');
  const cluster = (Object.entries(entries) as [Variant, typeof review][]).find(([, draft]) => draft.slug === target);
  const workforce = workforceComparisons.find(article => article.slug === target);
  return process.env.NODE_ENV === 'development' || (cluster ? Boolean(publicationDates[cluster[0]]) : !workforce || workforce.status === 'published');
}

export const clusterComparisons = (Object.keys(entries) as Variant[]).map(variant => {
  const draft = entries[variant];
  const ids = names[variant];
  const publishedOn = publicationDates[variant];
  const profile = (id: keyof typeof descriptions, index: number) => ({
    id, name: descriptions[id].name, website: descriptions[id].url, summary: draft.overview[index][1], limitation: { text: '' },
  });
  const sources: Record<string, SourceReference> = Object.fromEntries(ids.map(id => {
    const details = descriptions[id];
    return [id, { provider: details.name, title: `${details.name} official product and pricing terms`, url: details.url, product: details.plan,
      claim: 'Published plans and terms for the services discussed', researchedOn: workforceResearchDate }];
  }));
  if (variant === 'review') {
    sources['deel-payroll'] = { provider: 'Deel', title: 'Deel self-service payroll prices', url: workforceSources.deelPayroll,
      product: 'Global payroll and US Core', claim: 'Payroll and Payroll Connect pricing', researchedOn: workforceResearchDate };
    sources['deel-security'] = { provider: 'Deel', title: 'Deel security documentation', url: 'https://www.deel.com/security/', product: 'Platform controls', claim: 'Provider-published security controls and certifications', researchedOn: workforceResearchDate };
  }
  const bestFor = ids.map((_, index) => draft.overview[index][1]);
  const [faq1, faq2, faq3] = draft.faqs;
  const related = [...draft.related,
    ...variant === 'review' ? [{ href: '/best-payroll-software-for-startups/', label: 'Best Payroll Software for Startups' }] : [],
    ...variant === 'alternatives' ? [{ href: '/best-payroll-software-for-small-businesses/', label: 'Best Payroll Software for Small Businesses' }] : [],
  ].filter(({ href }) => relatedAvailable(href));
  const article: FinancialComparison = {
    slug: draft.slug, title: draft.title, seoTitle: draft.seoTitle, description: draft.description, status: publishedOn ? 'published' : 'draft', publishedOn,
    category: { slug: 'business', name: 'Business' }, categoryLabel: variant === 'review' ? 'Product review' : 'Buying guide',
    author: davidOdoi, comparisonName: variant === 'review' ? 'Deel review' : variant === 'alternatives' ? 'Deel alternatives' : 'Startup payroll providers', rateReviewDays: 7,
    intro: draft.introduction, sources, socialImage: { url: `/${draft.slug}/social-card/`, width: 1200, height: 630, alt: draft.title },
    providers: [profile(ids[0], 0), ...ids.slice(1).map((id, index) => profile(id, index + 1))],
    matrix: [], quickAnswer: [], useCases: [], tools: [], related, faqs: [faq1, faq2, faq3], verdict: draft.verdict,
    sections: draft.sections.map(section => ({ ...section, blocks: section.blocks.map(block => 'markdown' in block && block.markdown
      ? { markdown: block.markdown.replace(/\[([^\]]+)\]\((\/[^)]+)\)/g, (full, label: string, href: string) => relatedAvailable(href) ? full : label) }
      : block) })),
  };
  const rate = (cents: number | null, from = false) => `${from ? 'From ' : ''}$${(cents ?? 0) / 100}`;
  return adaptCommercialComparison(article, {
    clusterCalculator: variant, expandableSources: true,
    pricingNote: 'Figures use the supplied U.S. research snapshot. Confirm current eligibility, billing commitments, optional services and quoted charges.',
    overview: variant === 'review' ? draft.overview.slice(1).map(([label, value], index) => ({ id: `review-${index}`, label,
      cells: [{ value, source: /US payroll|global payroll/i.test(label) ? 'deel-payroll' : label.startsWith('Overall') ? undefined : 'deel' }],
    })) : [{ id: 'starting-price', label: 'Published starting price', cells: ids.map((id, index) => ({ value: draft.overview[index][2], source: id })) }],
    metrics: [], research: { researchedOn: workforceResearchDate, evaluation: 'Editorial assessment of supplied provider documentation.', limitations: 'No hands-on payroll processing or comparative service tests performed.' },
    providers: ids.map((id, index) => {
      const details = descriptions[id];
      const pick = draft.picks.find(item => item.id === id);
      const prices: Partial<Record<typeof id, string>> = {
        deel: variant === 'startup' ? `${rate(workforceRates.deel.usCore.cents)} per employee/month` : `${rate(workforceRates.deel.eor[0].cents, true)} per employee/month`,
        remote: `${rate(workforceRates.remote.contractors[0].cents, true)} per contractor/month`,
        oyster: `${rate(workforceRates.oyster.contractors[0].cents)} per contractor/month`,
        multiplier: `${rate(workforceRates.multiplier.eor[1].cents, true)} per employee/month on an annual contract`,
        rippling: 'Personalized payroll quote',
        gusto: `${rate(gustoPayroll[0].base)}/month + ${rate(gustoPayroll[0].perEmployee)} per person`,
        onpay: `${rate(onPayPayroll.base)}/month + ${rate(onPayPayroll.perEmployee)} per worker`,
        'square-payroll': `${rate(squarePayroll.base)}/month + ${rate(squarePayroll.perEmployee)} per person paid`,
      };
      return {
        id, ctaLabel: details.label, detailId: variant === 'review' ? undefined : pick?.sectionId, bestFor: bestFor[index],
        decision: [bestFor[index]], benefits: pick?.pros ?? [], drawbacks: pick?.cons ?? [], featureMetrics: {},
        pricing: { entry: { name: variant === 'startup' && id === 'deel' ? 'Deel US Payroll and HR Core' : details.plan, priceLabel: prices[id], source: id } },
      };
    }),
    scorecard: draft.scorecard.map(([category, reason]) => ({ state: 'assessment', category, reason })),
    selector: selector(variant, ids),
  });
});

export function getClusterComparison(slug: string) {
  return clusterComparisons.find(article => article.slug === slug && (article.status === 'published' || process.env.NODE_ENV === 'development'));
}
