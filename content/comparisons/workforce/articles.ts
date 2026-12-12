import { adaptCommercialComparison, type SelectorConfig } from '@/lib/commercial-comparison';
import { davidOdoi } from '@/lib/editorial';
import type { FinancialComparison, SourceReference } from '@/lib/financial-comparison';
import { workforceRates, workforceResearchDate, workforceSources, type WorkforceOpponent } from '@/lib/international-workforce';
import remote from './remote.json';
import oyster from './oyster.json';
import multiplier from './multiplier.json';

const drafts = { remote, oyster, multiplier };
const publicationDates: Record<WorkforceOpponent, string> = {
  remote: '2026-12-12',
  oyster: '2026-12-12',
  multiplier: '2026-12-12',
};
const profiles = {
  remote: { name: 'Remote', pricing: 'remotePricing', cta: 'Compare Remote plans' },
  oyster: { name: 'Oyster', pricing: 'oysterPricing', cta: 'Explore Oyster pricing' },
  multiplier: { name: 'Multiplier', pricing: 'multiplierPricing', cta: 'Request Multiplier pricing' },
} as const;

type Choice = SelectorConfig['questions'][number]['choices'][number];
const vote = (label: string, providerId?: string, weight?: number, required?: boolean): Choice => ({ label, providerId, weight, required });
const question = (prompt: string, ...choices: Choice[]) => ({ prompt, choices });

function selector(id: WorkforceOpponent): SelectorConfig {
  const decisions = drafts[id].decisions;
  const tie = 'Compare written quotes for the same service and confirm coverage for every country and role.';
  const base = {
    recommendations: { deel: `${decisions[0][0]} ${tie}`, [id]: `${decisions[1][0]} ${tie}` },
    tie,
    guidance: 'Confirm coverage for the intended countries and roles before treating this editorial result as suitable.',
  };
  if (id === 'remote') return {
    ...base,
    questions: [
      question('Which service do you primarily need?', vote('Standard contractor management', id, 2), vote('Global payroll', id, 2), vote('Employer of Record'), vote('Contractor of Record')),
      question('Do you prefer flexible monthly EOR arrangements?', vote('Yes, monthly flexibility matters', 'deel', 2), vote('An annual commitment is acceptable')),
      question('Do you need additional recruitment and workforce products?', vote('Yes, we need recruitment and workforce products', 'deel'), vote('No')),
      question('Which provider supports your intended countries and roles?', vote('Deel only', 'deel', 1, true), vote('Remote only', id, 1, true), vote('Both'), vote('Not confirmed')),
    ],
    conflicts: [{ answers: [[3, 3]], heading: 'Confirm country and role eligibility', message: 'Check both providers’ coverage for your countries and roles before comparing prices or choosing a platform.' }],
  };
  if (id === 'oyster') return {
    ...base,
    questions: [
      question('What is your primary service?', vote('Standard contractor management', id, 2), vote('Global payroll through multiple entities, subject to a complete quote', 'deel'), vote('Employer of Record')),
      question('Do you require flexible monthly EOR arrangements?', vote('Yes, monthly flexibility matters', 'deel', 2), vote('An annual arrangement is acceptable')),
      question('Which additional capability matters most?', vote('Project-based international HR advisory', id), vote('Dedicated Contractor of Record', 'deel', 2, true), vote('Neither')),
      question('Are you eligible for an Oyster nonprofit or impact program?', { label: 'Potentially eligible', note: 'Ask Oyster for current nonprofit or impact-program eligibility and terms. This estimate applies no discount.' }, vote('No or unknown')),
    ],
  };
  return {
    ...base,
    guidance: 'Confirm coverage for the intended countries and roles. Request itemized mandatory compliance charges, local prices and implementation costs before choosing.',
    questions: [
      question('Which service do you require?', vote('Employer of Record', id, 2), vote('Standard contractor management', id), vote('Contractor of Record', 'deel', 2), vote('Global payroll', id)),
      question('Are annual contracts acceptable?', vote('Yes, evaluate applicable annual prices'), vote('No, compare verified monthly arrangements or request quotes')),
      question('Do you require additional recruitment and workforce products?', vote('Yes, we need additional products', 'deel', 2), vote('No')),
      question('Do you require advanced reporting and integrations?', { label: 'Yes, we require advanced reporting', note: 'Compare Multiplier Growth with the equivalent Deel configuration.' }, { label: 'No', note: 'Evaluate Multiplier Core where its features and local eligibility meet your requirements.' }),
    ],
    conflicts: [1, 2, 3].map(index => ({
      answers: [[0, index], [1, 1]], heading: 'Request comparable monthly quotes',
      message: 'Multiplier’s supplied price for this service requires annual billing. Compare verified monthly terms from each provider before choosing.',
    })),
  };
}

const sourceInfo: Record<keyof typeof workforceSources, [string, string, string]> = {
  gustoPricing: ['Gusto', 'Gusto US payroll', 'Monthly base and employee payroll fees'],
  deelPricing: ['Deel', 'Deel EOR and contractor pricing', 'EOR, contractor management and US PEO starting rates'],
  deelPayroll: ['Deel', 'Deel global payroll pricing', 'Global payroll per-employee pricing'],
  deelContractors: ['Deel', 'Deel Contractor of Record services', 'Dedicated Contractor of Record pricing and scope'],
  remotePricing: ['Remote', 'Remote service pricing', 'Annual EOR, contractor, payroll and PEO pricing'],
  remoteEor: ['Remote', 'Remote monthly EOR management fee', 'The standard monthly fee and billing terms'],
  oysterPricing: ['Oyster', 'Oyster hiring and advisory pricing', 'EOR, contractor and advisory terms'],
  oysterPayroll: ['Oyster', 'Oyster USD global payroll charges', 'Per-worker, entity, implementation and optional processing charges'],
  multiplierPricing: ['Multiplier', 'Multiplier EOR plans and contract terms', 'Core, Growth, Enterprise and regional limitations'],
  multiplierContractors: ['Multiplier', 'Multiplier contractor service prices', 'Standard contractor management and Contractor of Record rates'],
  multiplierPayroll: ['Multiplier', 'Multiplier global payroll pricing', 'Starting global payroll fees and billing conditions'],
};

function evidence(id: WorkforceOpponent, label: string): [keyof typeof workforceSources, keyof typeof workforceSources] {
  if (/global payroll/i.test(label)) return ['deelPayroll', id === 'oyster' ? 'oysterPayroll' : id === 'remote' ? 'remotePricing' : 'multiplierPayroll'];
  if (/Contractor of Record/i.test(label)) return ['deelContractors', id === 'multiplier' ? 'multiplierContractors' : profiles[id].pricing];
  if (id === 'remote' && /standard monthly/i.test(label)) return ['deelPricing', 'remoteEor'];
  if (id === 'multiplier' && /contractor/i.test(label)) return ['deelPricing', 'multiplierContractors'];
  return ['deelPricing', profiles[id].pricing];
}

export const workforceComparisons = (Object.keys(drafts) as WorkforceOpponent[]).map(id => {
  const draft = drafts[id];
  const profile = profiles[id];
  const slug = `deel-vs-${id}`;
  const publishedOn = publicationDates[id];
  const [faq1, faq2, faq3] = draft.faqs;
  const bestFor = draft.overview.find(([label]) => label === 'Best for')!.slice(1);
  const rows = draft.overview.filter(([label]) => label !== 'Best for');
  const sources = Object.fromEntries(Object.entries(sourceInfo).filter(([, [provider]]) => provider === 'Deel' || provider === profile.name)
    .map(([key, [provider, title, claim]]) => [key, {
      provider, title, product: provider, url: workforceSources[key as keyof typeof workforceSources], claim, researchedOn: workforceResearchDate,
    } satisfies SourceReference]));
  const primary = workforceRates.deel.eor[0];
  const alternatives = workforceRates[id].eor.filter(rate => rate.cents !== null);
  const asPlan = (rate: typeof primary) => ({
    name: rate.label,
    priceLabel: `${rate.status === 'starting' ? 'From ' : ''}$${(rate.cents ?? 0) / 100} per employee/month${rate.contract === 'annual' ? ' with an annual contract' : rate.contract === 'monthly' ? ' on a monthly contract' : ', confirm terms'}`,
    source: rate.source,
  });
  const related = draft.related.filter(({ href }) => {
    const next = (Object.keys(drafts) as WorkforceOpponent[]).find(opponent => href === `/deel-vs-${opponent}/`);
    return process.env.NODE_ENV === 'development' || !next || Boolean(publicationDates[next]);
  });
  const article: FinancialComparison = {
    slug, status: publishedOn ? 'published' : 'draft', publishedOn,
    title: draft.title, seoTitle: draft.seoTitle, description: draft.description,
    intro: draft.introduction.join('\n\n'), category: { slug: 'business', name: 'Business' },
    categoryLabel: 'International employment', author: davidOdoi, rateReviewDays: 7, sources,
    socialImage: { url: `/${slug}/social-card/`, width: 1200, height: 630, alt: draft.title },
    providers: [
      { id: 'deel', name: 'Deel', website: workforceSources.deelPricing, summary: bestFor[0], limitation: { text: '' } },
      { id, name: profile.name, website: workforceSources[profile.pricing], summary: bestFor[1], limitation: { text: '' } },
    ],
    matrix: rows.map(([label, ...values]) => ({
      label, cells: values.map((text, index) => ({ text, sources: [evidence(id, label)[index]] })),
    })),
    quickAnswer: [], useCases: [], sections: draft.sections, faqs: [faq1, faq2, faq3], verdict: draft.verdict, tools: [], related,
  };
  return adaptCommercialComparison(article, {
    workforceCalculator: id, expandableSources: true,
    pricingNote: 'The supplied research snapshot expresses applicable amounts in USD. Confirm current prices, local availability, contract duration and additional charges.',
    overview: rows.map(([label, ...values], index) => ({
      id: `workforce-${index}`, label, cells: values.map((value, position) => ({ value, source: evidence(id, label)[position] })),
    })),
    metrics: [], research: { researchedOn: workforceResearchDate, evaluation: 'Comparison of documented product terms.', limitations: 'Eligibility, contract terms and charges vary by country and role.' },
    scorecard: draft.scorecard.map(([category, selection, reason]) => {
      if (selection.startsWith('Deel')) return { category, state: selection === 'Deel' ? 'winner' : 'conditional', providerId: 'deel', reason };
      if (selection === profile.name) return { category, state: 'winner', providerId: id, reason };
      if (selection === 'Tie') return { category, state: 'tie', reason };
      return { category, state: selection.includes('testing') ? 'insufficient-evidence' : 'conditional', reason };
    }),
    providers: [
      { id: 'deel', ctaLabel: 'View Deel pricing', bestFor: bestFor[0], decision: draft.decisions[0], benefits: draft.tradeoffs[0][0], drawbacks: draft.tradeoffs[0][1], pricing: { entry: asPlan(primary) }, featureMetrics: {} },
      { id, ctaLabel: profile.cta, bestFor: bestFor[1], decision: draft.decisions[1], benefits: draft.tradeoffs[1][0], drawbacks: draft.tradeoffs[1][1], pricing: { entry: asPlan(alternatives[0]), automation: alternatives[1] ? asPlan(alternatives[1]) : undefined }, featureMetrics: {} },
    ],
    selector: selector(id),
  });
});

export function getWorkforceComparison(slug: string) {
  return workforceComparisons.find(article => article.slug === slug && (article.status === 'published' || process.env.NODE_ENV === 'development'));
}
