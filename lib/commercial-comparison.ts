import { z } from 'zod';
import type { FinancialComparison } from './financial-comparison';

const absoluteHttps = z.string().url().refine(value => value.startsWith('https://'));
const internalPath = z.string().regex(/^\/(?!\/)[a-z\d][a-z\d/-]*(?:#[a-z\d-]+)?$/i);
const imagePath = z.string().refine(value => /^\/images\/[\w./-]+$/.test(value) && !value.includes('..'));
const dimensions = { width: z.number().int().positive(), height: z.number().int().positive() };
const sourceId = z.string().min(1);
const moneyCents = z.number().int().nonnegative();

const plan = z.object({
  name: z.string(),
  monthlyCents: moneyCents.optional(),
  perEmployeeCents: moneyCents.optional(),
  priceLabel: z.string().optional(),
  annualCents: moneyCents.optional(),
  promotion: z.object({ display: z.string(), terms: z.string(), source: sourceId }).optional(),
  conditions: z.string().optional(),
  source: sourceId,
}).refine(plan => plan.monthlyCents !== undefined || plan.perEmployeeCents !== undefined || Boolean(plan.priceLabel));

const cell = z.object({
  value: z.string(),
  note: z.string().optional(),
  source: sourceId.optional(),
});

const provider = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  bestFor: z.string(),
  ctaLabel: z.string().optional(),
  detailId: z.string().regex(/^[a-z0-9-]+$/).optional(),
  reviewHref: internalPath.optional(),
  decision: z.array(z.string()).min(1),
  benefits: z.array(z.string()),
  drawbacks: z.array(z.string()),
  pricing: z.object({
    entry: plan,
    automation: plan.optional(),
    advanced: plan.optional(),
  }),
  featureMetrics: z.record(z.string(), cell),
  rating: z.object({
    score: z.number().positive(),
    maximum: z.number().positive(),
    methodologyHref: internalPath,
  }).refine(rating => rating.score <= rating.maximum).optional(),
});

const question = z.object({
  prompt: z.string(),
  choices: z.array(z.object({ label: z.string(), providerId: z.string().optional(), providerIds: z.array(z.string()).min(1).optional(), weight: z.number().int().positive().optional(), required: z.boolean().optional(), note: z.string().optional() })).min(2),
});

const evidence = z.object({
  providerId: z.string(),
  sectionId: z.string().optional(),
  src: imagePath,
  ...dimensions,
  alt: z.string().min(1),
  caption: z.string(),
  scenario: z.string(),
  capturedOn: z.string().date(),
  observation: z.string(),
  kind: z.enum(['firsthand', 'marketing']),
  enlarge: z.boolean().optional(),
});

const paymentMethod = z.object({
  id: z.string(),
  label: z.string(),
  basisPoints: z.number().int().min(0).max(10_000),
  fixedCents: moneyCents,
  capCents: moneyCents.optional(),
  source: sourceId,
  conditions: z.string().optional(),
});

const paymentFees = z.object({
  fees: z.record(z.string(), z.array(paymentMethod).min(1)),
  comparisonRows: z.array(z.object({ methodId: z.string(), label: z.string() })),
});

const verdict = z.discriminatedUnion('state', [
  z.object({ state: z.literal('winner'), providerId: z.string(), category: z.string(), reason: z.string() }),
  z.object({ state: z.literal('conditional'), providerId: z.string().optional(), category: z.string(), reason: z.string() }),
  z.object({ state: z.enum(['tie', 'insufficient-evidence', 'assessment']), category: z.string(), reason: z.string() }),
]);

const commercialSchema = z.object({
  providers: z.array(provider).min(1).max(5),
  metrics: z.array(z.object({ id: z.string(), label: z.string() })),
  pricingNote: z.string(),
  accountingCalculator: z.enum(['quickbooks', 'xero', 'zoho-books']).optional(),
  pricingHeading: z.string().optional(),
  clusterCalculator: z.enum(['alternatives', 'review', 'startup']).optional(),
  workforceCalculator: z.enum(['remote', 'oyster', 'multiplier']).optional(),
  payrollCalculator: z.enum(['adp', 'paychex', 'onpay', 'rippling', 'deel']).optional(),
  overview: z.array(z.object({ id: z.string(), label: z.string(), cells: z.array(cell) })).optional(),
  expandableSources: z.boolean().optional(),
  pricingNotes: z.array(z.string()).optional(),
  research: z.object({
    evaluation: z.string(),
    limitations: z.string(),
    firsthandTesting: z.string().optional(),
    researchedOn: z.string().date().optional(),
  }),
  evidence: z.array(evidence).optional(),
  scorecard: z.array(verdict).optional(),
  paymentFees: paymentFees.optional(),
  selector: z.object({
    questions: z.array(question).min(1),
    recommendations: z.record(z.string(), z.string()),
    tie: z.string(),
    guidance: z.string().optional(),
    conflicts: z.array(z.object({ answers: z.array(z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()])).min(1), message: z.string(), heading: z.string().optional() })).optional(),
  }).optional(),
});

export type CommercialComparison = z.infer<typeof commercialSchema>;
export type CommercialProvider = z.infer<typeof provider>;
export type CommercialPlan = z.infer<typeof plan>;
export type CommercialCell = z.infer<typeof cell>;
export type CommercialPaymentFees = z.infer<typeof paymentFees>;
export type CategoryVerdict = z.infer<typeof verdict>;
export type EvidenceImage = z.infer<typeof evidence>;
export type SelectorConfig = NonNullable<CommercialComparison['selector']>;

export function adaptCommercialComparison(article: FinancialComparison, input: unknown) {
  const commercial = commercialSchema.parse(input);
  const providerIds = article.providers.map(product => product.id);
  const contentIds = commercial.providers.map(product => product.id);
  if (new Set(contentIds).size !== providerIds.length || providerIds.some(id => !contentIds.includes(id))) {
    throw new Error(`Comparison products do not match article providers in ${article.slug}`);
  }
  for (const { website, affiliateUrl, logo } of article.providers) {
    absoluteHttps.parse(website);
    if (affiliateUrl) absoluteHttps.parse(affiliateUrl);
    if (logo) z.object({ src: imagePath, ...dimensions }).parse(logo);
  }
  internalPath.parse(article.author.path);
  for (const source of Object.values(article.sources)) absoluteHttps.parse(source.url);
  for (const link of article.related) internalPath.parse(link.href);
  if (article.reviewerProfile?.url) absoluteHttps.parse(article.reviewerProfile.url);
  if (commercial.overview?.some(row => row.cells.length !== providerIds.length)) {
    throw new Error(`Overview rows must match article providers in ${article.slug}`);
  }
  const referenceIds = commercial.providers.flatMap(({ pricing, featureMetrics }) => [
    ...Object.values(pricing).flatMap(plan => plan ? [plan.source, plan.promotion?.source] : []),
    ...Object.values(featureMetrics).map(metric => metric.source),
  ]);
  referenceIds.push(...(commercial.overview ?? []).flatMap(row => row.cells.map(entry => entry.source)));
  referenceIds.push(...Object.values(commercial.paymentFees?.fees ?? {}).flatMap(methods => methods.map(method => method.source)));
  if (referenceIds.some(id => id && !Object.hasOwn(article.sources, id))) throw new Error(`Unknown source in ${article.slug}`);
  if (commercial.evidence?.some(image => !providerIds.includes(image.providerId) ||
    (image.sectionId && !article.sections.some(section => section.id === image.sectionId)))) {
    throw new Error(`Unknown screenshot placement or provider in ${article.slug}`);
  }
  if (commercial.scorecard?.some(item => 'providerId' in item && item.providerId && !providerIds.includes(item.providerId))) {
    throw new Error(`Unknown scorecard provider in ${article.slug}`);
  }
  if (commercial.selector) {
    const { questions, recommendations } = commercial.selector;
    if (questions.some(({ choices }) => choices.some(choice => [choice.providerId, ...(choice.providerIds ?? [])].some(id => id && !providerIds.includes(id)))) ||
      providerIds.some(id => !Object.hasOwn(recommendations, id))) {
      throw new Error(`Invalid selector provider in ${article.slug}`);
    }
  }
  return { ...article, commercial };
}

export const pricingTiers = [
  { id: 'entry', label: 'Entry-level plan' },
  { id: 'automation', label: 'Automation plan' },
  { id: 'advanced', label: 'Advanced plan' },
] as const;

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const price = (cents: number) => usd.format(cents / 100);

export function monthlyPlanPrice(plan: CommercialPlan) {
  if (plan.priceLabel) return plan.priceLabel;
  const extra = plan.perEmployeeCents === undefined ? '' : `${price(plan.perEmployeeCents)} per employee per month`;
  return plan.monthlyCents === undefined ? extra : [`${price(plan.monthlyCents)} per month`, extra].filter(Boolean).join(' + ');
}
