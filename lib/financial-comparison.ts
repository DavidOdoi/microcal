import type { CommercialComparison } from './commercial-comparison';

import type { EditorialAuthor, EditorialDetails } from './editorial';

export type SourceReference = {
  provider: string;
  title: string;
  url: string;
  product: string;
  claim: string;
  qualifications?: string;
  effectiveOn?: string;
  accessedOn?: string;
  verifiedOn?: string;
  researchedOn?: string;
};
export type ComparisonValue = { value: number; source: string };
export type ComparisonCell = { text: string; sources?: string[]; state?: 'included' | 'not-included' | 'higher-plan' | 'conditional' };
export type ProviderProfile = {
  id: string;
  name: string;
  website: string;
  affiliateUrl?: string;
  logo?: { src: string; width: number; height: number };
  summary: string;
  features?: string[];
  metrics?: { label: string; display: string; source: string }[];
  accent?: 'orange' | 'green';
  cash?: { name: string; apyLabel: string; apy: ComparisonValue; alternateApy?: ComparisonValue; qualification: string };
  investing?: { name: string; fee: ComparisonValue; minimum: ComparisonValue };
  limitation: ComparisonCell;
};
export type ProviderPair<T> = readonly [T, T];
export type EditorialParagraph = { text: string; sources?: string[] };
export type ComparisonModule = 'savings' | 'membership' | 'fees' | 'contracts' | 'ira-match' | 'business-cost' | 'estimate';
export type GoldBilling = { monthlyCents: number; annualCents: number };
export type TradingContractInputs = { providers: ProviderPair<string>; standardFeesCents: ProviderPair<number>; goldFeeCents: number; billing: GoldBilling };
export type RetirementMatchInputs = { provider: string; standardBasisPoints: number; goldBasisPoints: number; billing: GoldBilling; taxYear: number; irsUrl: string };
export type ComparisonTableData = { rows: string[][]; caption: string };
export type FinancialComparison = {
  slug: string;
  path?: string;
  status: 'draft' | 'published';
  title: string;
  seoTitle: string;
  description: string;
  socialImage?: { url: string; width: number; height: number; alt: string };
  intro: string;
  category?: { name: string; slug: string };
  introDetails?: EditorialParagraph[];
  categoryLabel?: string;
  comparisonName?: string;
  matrixNote?: EditorialParagraph;
  verdictTitle?: string;
  economicNotice?: string;
  author: Omit<EditorialAuthor, 'path' | 'type'> & { path: string; type?: EditorialAuthor['type'] };
  publishedOn?: string;
  reviewedOn?: string;
  updatedOn?: string;
  reviewer?: string;
  reviewerProfile?: EditorialDetails['reviewer'];
  rateReviewDays: number;
  providers: readonly [ProviderProfile, ...ProviderProfile[]];
  sources: Record<string, SourceReference>;
  quickAnswer: EditorialParagraph[];
  matrix: { label: string; cells: readonly ComparisonCell[]; equivalent?: boolean }[];
  useCases: { label: string; explanation: string; sources?: string[] }[];
  sections: { id: string; title: string; navigationLabel?: string; paragraphs: EditorialParagraph[]; markdown?: string; afterModuleMarkdown?: string; tables?: ComparisonTableData[]; blocks?: ({ markdown: string } | ComparisonTableData | { estimator: ComparisonEstimator })[]; module?: ComparisonModule; estimator?: ComparisonEstimator; prosCons?: { benefits: string[]; limitations: string[] }; providerLinks?: ProviderPair<{ label: string; source: string }> }[];
  faqs: readonly [{ question: string; answer: EditorialParagraph }, { question: string; answer: EditorialParagraph }, { question: string; answer: EditorialParagraph }];
  verdict: EditorialParagraph[];
  tools: string[];
  related: { label: string; href: string }[];
  commercial?: CommercialComparison;
  mortgageTool?: 'apr' | 'term' | 'recast' | 'biweekly' | 'invest' | 'broker' | 'insurance' | 'credit-union' | 'equity';
  businessCost?: BusinessCostInputs;
  tradingContracts?: TradingContractInputs;
  retirementMatch?: RetirementMatchInputs;
  membership?: { name: string; provider: 0 | 1; tierApy: { value: number | null; source: string }; cap: ComparisonValue; monthlyFee: ComparisonValue };
};

export function financialComparisonPath(guide: Pick<FinancialComparison, 'slug' | 'path'>) {
  return guide.path ?? `/${guide.slug}/`;
}

export const comparisonDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export type PaymentMethod = { id: string; label: string; basisPoints: number; fixedCents: number; capCents?: number };
export type SubscriptionPlan = { id: string; name: string; monthlyCents: number; annualCents: number };
export type BusinessCostProvider = { name: string; plans: SubscriptionPlan[]; methods: PaymentMethod[]; defaultPlan: string };
export type BusinessCostInputs = ProviderPair<BusinessCostProvider>;

export type EstimateField = { id: string; label: string; unit: 'usd' | 'count' | 'percent'; initial?: number; min?: number; max?: number; presets?: { label: string; value: number }[] };
export type EstimateExpression = number | string | { op: 'sum' | 'subtract' | 'multiply' | 'divide' | 'min' | 'max' | 'round-cents' | 'ceil'; args: EstimateExpression[] };
export type ComparisonEstimator = {
  title: string;
  note: string;
  fields: EstimateField[];
  outputs: { label: string; expression: EstimateExpression; unit?: 'usd' | 'percent' | 'months' | 'count' }[];
  checks?: { required: string; limit: string | number; when?: { field: string; equals: number }; message: string }[];
};
