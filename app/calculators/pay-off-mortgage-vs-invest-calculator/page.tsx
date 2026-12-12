import { comparisonMetadata, FinancialComparisonTemplate } from '@/components/articles/FinancialComparisonTemplate';
import { getMortgageComparison } from '@/content/comparisons/mortgages/articles';

const guide = getMortgageComparison('pay-off-mortgage-vs-invest-calculator')!;

export const metadata = comparisonMetadata(guide);

export default function Page() {
  return <FinancialComparisonTemplate guide={guide} />;
}
