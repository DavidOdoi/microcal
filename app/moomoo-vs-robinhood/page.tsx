import { notFound } from 'next/navigation';
import { comparisonMetadata, FinancialComparisonTemplate } from '@/components/articles/FinancialComparisonTemplate';
import { moomooVsRobinhood } from '@/content/comparisons/moomoo-vs-robinhood';

// Refresh published rate-review notices as their verification dates age.
export const revalidate = 3600;

export const metadata = comparisonMetadata(moomooVsRobinhood);

export default function ComparisonPage() {
  if (moomooVsRobinhood.status === 'draft' && process.env.NODE_ENV !== 'development') notFound();
  return <FinancialComparisonTemplate guide={moomooVsRobinhood} />;
}
