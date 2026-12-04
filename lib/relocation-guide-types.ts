import type { HouseholdBudgetExpenses } from './retirement-budget';
import type { BudgetScenario, EditorialSection, GuideImage, RetirementDestination, RetirementGuide } from './retirement-guide-types';

type HouseholdScenario<Id extends string, Housing extends BudgetScenario['housingStatus']> =
  BudgetScenario & { id: Id; housingStatus: Housing; expenses: HouseholdBudgetExpenses };

export type RelocationScenarios = [
  HouseholdScenario<'single-renter', 'renting'>,
  HouseholdScenario<'couple-renting', 'renting'>,
  HouseholdScenario<'family-of-four', 'renting' | 'mortgage'>,
  HouseholdScenario<'mortgaged-home', 'mortgage'>,
];

type SevenDestinations = [
  RetirementDestination, RetirementDestination, RetirementDestination, RetirementDestination,
  RetirementDestination, RetirementDestination, RetirementDestination,
];

type AsRelocation<Guide> = Guide extends RetirementGuide
  ? Omit<Guide, 'kind' | 'destinations' | 'budgets' | 'highlights'> & {
    kind: 'relocation';
    destinations: SevenDestinations;
    highlights: Array<RetirementGuide['highlights'][number] & { image?: GuideImage }>;
    quickAnswer: string[];
    affordability: EditorialSection;
    costNotes: EditorialSection;
    tradeoffSources?: string[];
    methodologySources?: string[];
    otherStatesIntro: string;
    budgets: RelocationScenarios;
  }
  : never;

export type RelocationGuide = AsRelocation<RetirementGuide>;
