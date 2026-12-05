import type { ReactNode } from 'react';
import roundup from '@/content/checking-accounts.json';
import noFeeRoundup from '@/content/no-fee-checking-accounts.json';
import { CheckingAccountCostCalculator, CheckingAccountSavingsCalculator } from './CheckingAccountCostCalculator';
import { RoundupArticle, type RoundupArticleContent } from './RoundupArticle';

function withAccountComparison(article: RoundupArticleContent, calculatorId: string, calculator: ReactNode): RoundupArticleContent {
  const { picks, comparison, sections } = article;
  const accountFeatures = picks[0].facts.map(fact => fact.label);
  return {
    ...article,
    comparison: {
      ...comparison,
      rows: [
        { name: 'Best for', values: picks.map(pick => pick.distinction) },
        ...accountFeatures.map(label => ({
          name: label,
          values: picks.map(pick => pick.facts.find(fact => fact.label === label)?.value ?? 'Confirm with the bank'),
        })),
      ],
    },
    sections: sections.map(section => section.id === calculatorId ? { ...section, content: calculator } : section),
  };
}

export const checkingAccountsContent = withAccountComparison(
  { ...roundup, path: '/best-banks-for-checking-accounts/', pickGrid: true },
  'checking-cost-calculator',
  <CheckingAccountCostCalculator />,
);
export const noFeeCheckingContent = withAccountComparison(
  { ...noFeeRoundup, path: '/best-banks-for-checking-accounts-with-no-fees/' },
  'checking-savings-calculator',
  <CheckingAccountSavingsCalculator />,
);

export function CheckingAccountComparison() {
  return <RoundupArticle article={checkingAccountsContent} />;
}

export function NoFeeCheckingAccountComparison() {
  return <RoundupArticle article={noFeeCheckingContent} />;
}
