import type { BudgetExpenses, HousingStatus } from './retirement-budget';

export type GuideSource = {
  id: string;
  organization: string;
  title: string;
  url: string;
  period?: string;
  verifiedOn?: string;
  notes: string;
};

export type GuideFigure = {
  value: number;
  unit: 'usd' | 'usd/month' | 'percent' | 'count' | 'minutes';
  geography: string;
  period: string;
  source: string;
  verifiedOn: string;
  assumptions?: string;
};

export type GuideImage = {
  kind?: 'photo' | 'map';
  src: string;
  alt: string;
  width: number;
  height: number;
  title?: string;
  creator: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  modifications?: string;
};

export type EditorialSection = { title: string; paragraphs: string[]; sources: string[] };

export type RetirementDestination = {
  id: string;
  name: string;
  geography: string;
  summary: string;
  additionalOverview?: string[];
  image?: GuideImage;
  figures: { home?: GuideFigure; rent?: GuideFigure; propertyTax?: GuideFigure; seniorShare?: GuideFigure; budget?: GuideFigure; householdIncome?: GuideFigure; commute?: GuideFigure; population?: GuideFigure };
  healthcareAccess?: string;
  distinction?: string;
  priorities: string[];
  profile: EditorialSection[];
  advantages: string[];
  drawbacks: string[];
  bestFor: string;
  sources: string[];
};

export type DestinationMapData = {
  outline: string;
  points: Record<string, readonly [number, number]>;
};

export type BudgetScenario = {
  id: string;
  label: string;
  housingStatus: HousingStatus;
  expenses: BudgetExpenses;
  monthlyIncome?: number;
};

type GuideEditorial =
  | { status: 'draft'; editorial?: never }
  | { status: 'published'; editorial: { author: string; authorType?: 'Person' | 'Organization'; authorPath?: string; publishedOn: string; updatedOn?: string; verifiedOn?: string; reviewer?: { name: string; credential: string; url?: string } } };

export type RetirementGuide = GuideEditorial & {
  kind?: 'retirement';
  slug: string;
  state: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string[];
  hero?: GuideImage;
  colorScheme?: 'monochrome';
  uniformBodyText?: boolean;
  destinationPhotoLayout?: 'full-width';
  showDestinationComparison?: boolean;
  map?: DestinationMapData;
  highlights: { destination: string; label: string; reason: string }[];
  figures: { label: string; figure?: GuideFigure; text?: { value: string; geography: string; period: string; source: string; verifiedOn: string } }[];
  selection: 'shortlist' | 'ranked';
  destinations: RetirementDestination[];
  budgets: BudgetScenario[];
  tax: EditorialSection[];
  healthcare: EditorialSection[];
  advantages: string[];
  drawbacks: string[];
  methodology: { factors: { label: string; weight: number }[]; paragraphs: string[] };
  faqs: [Faq, Faq, Faq];
  tools: string[];
  showSourcesSection?: boolean;
  sources: GuideSource[];
};

type Faq = { question: string; answer: string; sources: string[] };
