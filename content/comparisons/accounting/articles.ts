import { adaptCommercialComparison, type SelectorConfig } from '@/lib/commercial-comparison';
import { accountingProviders, accountingResearchDate, type AccountingOpponent } from '@/lib/accounting-comparison';
import { davidOdoi } from '@/lib/editorial';
import type { FinancialComparison, SourceReference } from '@/lib/financial-comparison';
import quickbooks from './quickbooks.json';
import xero from './xero.json';
import zoho from './zoho-books.json';

const drafts = { quickbooks, xero, 'zoho-books': zoho };
const dates: Record<AccountingOpponent, string> = {
  quickbooks: '2026-12-12',
  xero: '2026-12-12',
  'zoho-books': '2026-12-12',
};
const opponentLabel = { quickbooks: 'QuickBooks', xero: 'Xero', 'zoho-books': 'Zoho Books' };
const opponentCta = { quickbooks: 'View QuickBooks pricing', xero: 'View Xero pricing', 'zoho-books': 'View Zoho Books pricing' };

type Choice = SelectorConfig['questions'][number]['choices'][number];
const choice = (label: string, providerId?: string, note?: string, required?: boolean): Choice => ({ label, providerId, note, required });
const question = (prompt: string, ...choices: Choice[]) => ({ prompt, choices });

function selector(id: AccountingOpponent): SelectorConfig {
  const common = {
    recommendations: { freshbooks: 'Compare FreshBooks plans that support your features, archived client count and ordinary users.', [id]: `Check eligible ${opponentLabel[id]} plans against the required features and limits.` },
    tie: 'Enter the relevant business inputs in the calculator before choosing an eligible plan.',
    guidance: 'Use actual user, client, invoice and bill counts. Treat an unverified feature or plan limit as a confirmation requirement.',
  };
  const users = question('How many ordinary business users need access?',
    choice('One user', undefined, 'Keep the owner in the ordinary user count.'), choice('Two to five users', undefined, 'Compare included users and extra seat charges in the calculator.'), choice('Six or more users', undefined, 'Verify plan capacity first and then compare additional seat expenses.'));
  if (id === 'quickbooks') return { ...common, questions: [
    question('What does your business primarily sell?', choice('Professional services', 'freshbooks'), choice('Physical products requiring inventory accounting', id, undefined, true), choice('Both', undefined, 'Evaluate inventory and project requirements separately.')),
    question('Do you regularly bill clients for recorded hours?', choice('Yes', 'freshbooks'), choice('No')),
    question('Do you need dedicated inventory management and budgeting?', choice('Yes', id, 'Compare QuickBooks Plus and Advanced against your inventory and budgeting requirements.', true), choice('No')),
    users,
  ] };
  if (id === 'xero') return { ...common, questions: [
    question('Do you regularly track time for client billing?', choice('Yes', 'freshbooks'), choice('No')),
    users,
    question('Do you require full multicurrency accounting?', choice('Yes', id, 'Evaluate Xero Established and confirm FreshBooks currency features for your situation.', true), choice('No')),
    question('What is your monthly invoice and supplier-bill volume?', choice('Up to 20 invoices and five bills', undefined, 'Check Xero Early counting rules and FreshBooks’ separate client allowance.'), choice('More than 20 invoices or five bills', id, 'Exclude Xero Early when its relevant allowance is exceeded.')),
  ] };
  return { ...common, questions: [
    question('Does annual business revenue exceed $50,000?', choice('No', id, 'Evaluate possible Free eligibility alongside the transaction, user and feature restrictions.'), choice('Yes', undefined, 'Exclude the Zoho Books Free plan.'), choice('Unknown', undefined, 'Free eligibility is conditional until revenue is known.')),
    question('Do you need built-in billable time tracking?', choice('Yes', 'freshbooks', 'Evaluate FreshBooks and Zoho Books Professional.'), choice('No')),
    question('Do you need inventory or purchasing workflows?', choice('Yes', id, 'Evaluate Zoho Books Professional or higher.', true), choice('No')),
    users,
  ] };
}

const published = (href: string) => {
  const match = /^\/freshbooks-vs-(quickbooks|xero|zoho-books)\/$/.exec(href);
  return !match || process.env.NODE_ENV === 'development' || Boolean(dates[match[1] as AccountingOpponent]);
};

export const accountingComparisons = (Object.keys(drafts) as AccountingOpponent[]).map(id => {
  const draft = drafts[id];
  const publishedOn = dates[id];
  const first = accountingProviders.freshbooks;
  const second = accountingProviders[id];
  const slug = `freshbooks-vs-${id}`;
  const [faq1, faq2, faq3] = draft.faqs;
  const best = draft.overview.find(row => /best for/i.test(row[0])) ?? ['', 'Client-based invoicing and accounting', 'Accounting and bookkeeping'];
  const sources: Record<string, SourceReference> = Object.fromEntries([['freshbooks', first], [id, second]].map(([key, provider]) => {
    const details = provider as { name: string; url: string };
    return [key, { provider: details.name, title: `${details.name} US pricing and plan limits`, url: details.url, product: details.name, claim: 'Published plan prices, limits and features', researchedOn: accountingResearchDate }];
  }));
  sources['freshbooks-pricing-change'] = { provider: 'FreshBooks', title: 'FreshBooks 2026 pricing change', url: 'https://www.freshbooks.com/2026-faq-price-change', product: 'US subscriptions', claim: 'Standard subscription prices following the 2026 pricing update', researchedOn: accountingResearchDate };
  const overview = draft.overview.filter(row => !/best for/i.test(row[0]));
  const article: FinancialComparison = {
    slug, status: publishedOn ? 'published' : 'draft', publishedOn, title: draft.title, seoTitle: draft.seoTitle, description: draft.description,
    intro: draft.introduction.join('\n\n'), category: { slug: 'business', name: 'Business' }, categoryLabel: 'Accounting software',
    author: davidOdoi, comparisonName: `FreshBooks vs ${opponentLabel[id]}`, rateReviewDays: 7, sources,
    socialImage: { url: `/${slug}/social-card/`, width: 1200, height: 630, alt: draft.title },
    providers: [
      { id: 'freshbooks', name: first.name, website: first.url, summary: best[1], limitation: { text: '' } },
      { id, name: second.name, website: second.url, summary: best[2], limitation: { text: '' } },
    ],
    sections: draft.sections.map(section => ({ ...section, blocks: section.blocks.map(block => 'markdown' in block && block.markdown
      ? { markdown: block.markdown.replace(/\[([^\]]+)\]\((\/[^)]+)\)/g, (full, label: string, href: string) => published(href) ? full : label) }
      : block) })),
    matrix: draft.matrix.map(([label, ...values]) => ({ label, cells: values.map((text, index) => ({ text, sources: [index === 0 ? 'freshbooks' : id] })) })),
    quickAnswer: [], useCases: [], faqs: [faq1, faq2, faq3], verdict: draft.verdict, tools: [],
    related: draft.related.filter(({ href }) => published(href)),
  };
  const entry = (provider: 'freshbooks' | AccountingOpponent) => {
    const plans = accountingProviders[provider].plans;
    const [first, second, third] = plans;
    const toPlan = (plan: typeof first) => ({
      name: plan.name, monthlyCents: plan.monthly ?? undefined, annualCents: 'annual' in plan ? plan.annual : undefined,
      priceLabel: plan.monthly === null ? 'Request a quote' : undefined, source: provider,
    });
    return { entry: toPlan(first), automation: second ? toPlan(second) : undefined, advanced: third ? toPlan(third) : undefined };
  };
  return adaptCommercialComparison(article, {
    accountingCalculator: id, expandableSources: true,
    pricingHeading: 'Standard subscription pricing',
    pricingNote: 'The supplied December 12, 2026 US research uses regular subscription rates. Confirm current prices and plan restrictions before subscribing.',
    overview: overview.map(([label, ...values], position) => ({ id: `accounting-${position}`, label, cells: values.map((value, index) => ({ value, source: index === 0 ? 'freshbooks' : id })) })),
    metrics: [], research: { researchedOn: accountingResearchDate, evaluation: 'Comparison of documented plans, costs and accounting features.', limitations: 'No hands-on comparative testing.' },
    scorecard: draft.scorecard.map(([category, selection, reason]) => {
      if (/^(freshbooks|quickbooks|xero|zoho books)$/i.test(selection)) return { category, state: 'winner', providerId: /^freshbooks$/i.test(selection) ? 'freshbooks' : id, reason };
      return { category, state: /test/i.test(selection) ? 'insufficient-evidence' : 'assessment', reason: reason ?? selection };
    }),
    providers: [
      { id: 'freshbooks', ctaLabel: 'View FreshBooks pricing', bestFor: best[1], decision: draft.decisions[0], benefits: draft.tradeoffs[0][0], drawbacks: draft.tradeoffs[0][1], pricing: entry('freshbooks'), featureMetrics: {} },
      { id, ctaLabel: opponentCta[id], bestFor: best[2], decision: draft.decisions[1], benefits: draft.tradeoffs[1][0], drawbacks: draft.tradeoffs[1][1], pricing: entry(id), featureMetrics: {} },
    ],
    selector: selector(id),
  });
});

export function getAccountingComparison(slug: string) {
  return accountingComparisons.find(article => article.slug === slug && (article.status === 'published' || process.env.NODE_ENV === 'development'));
}
