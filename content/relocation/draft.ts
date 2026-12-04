import type { RelocationGuide, RelocationScenarios } from '@/lib/relocation-guide-types';
import type { GuideSource } from '@/lib/retirement-guide-types';

type PresetRow = readonly [housing: number, propertyTax: number, insurance: number, hoa: number,
  healthcare: number, utilities: number, groceries: number, transportation: number,
  entertainment: number, childcare: number, debtPayments: number, otherExpenses: number];

function expenses(row: PresetRow) {
  const [housing, propertyTax, insurance, hoa, healthcare, utilities, groceries, transportation, entertainment, childcare, debtPayments, otherExpenses] = row;
  return { housing, propertyTax, insurance, hoa, healthcare, utilities, groceries, transportation, entertainment, childcare, debtPayments, otherExpenses };
}

export function relocationBudgets(income: readonly [number, number, number, number], rows: readonly [PresetRow, PresetRow, PresetRow, PresetRow]): RelocationScenarios {
  return [
    { id: 'single-renter', label: 'Single renter', housingStatus: 'renting', monthlyIncome: income[0], expenses: expenses(rows[0]) },
    { id: 'couple-renting', label: 'Couple renting', housingStatus: 'renting', monthlyIncome: income[1], expenses: expenses(rows[1]) },
    { id: 'family-of-four', label: 'Family of four', housingStatus: 'renting', monthlyIncome: income[2], expenses: expenses(rows[2]) },
    { id: 'mortgaged-home', label: 'Homeowner with a mortgage', housingStatus: 'mortgage', monthlyIncome: income[3], expenses: expenses(rows[3]) },
  ];
}

export function reference(id: string, title: string, url: string): GuideSource {
  return { id, organization: title, title, url, notes: '' };
}

export function createRelocationDraft(data: Omit<Extract<RelocationGuide, { status: 'draft' }>, 'status' | 'kind' | 'selection' | 'showDestinationComparison' | 'showSourcesSection' | 'figures' | 'tools'>) {
  const stateSlug = data.state.toLowerCase();
  return {
    ...data,
    status: 'draft', kind: 'relocation', selection: 'shortlist',
    showDestinationComparison: false, showSourcesSection: false, figures: [],
    tools: [
      `${stateSlug}-paycheck-calculator`, `${stateSlug}-mortgage-calculator`, 'home-affordability-calculator',
      'budget-calculator', 'emergency-fund-calculator', 'rent-vs-buy-calculator', 'debt-to-income-ratio-calculator',
    ],
  } satisfies RelocationGuide;
}

export type DraftDestination = {
  id: string;
  name: string;
  distinction: string;
  overview: string[];
  bestFor: string;
  topic: string;
  details: string[];
  advantages: string[];
  drawbacks: string[];
  sources: string[];
};

export function relocationProfile({ id, name, distinction, overview, bestFor, topic, details, advantages, drawbacks, sources }: DraftDestination) {
  const [summary, ...additionalOverview] = overview;
  return {
    id, name, geography: 'city', distinction, summary, additionalOverview, bestFor, advantages, drawbacks, sources,
    priorities: [distinction], figures: {}, profile: [{ title: topic, paragraphs: details, sources: [] }],
  };
}
