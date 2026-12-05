import { notFound } from 'next/navigation';
import { comparisonMetadata, FinancialComparisonTemplate } from '@/components/articles/FinancialComparisonTemplate';
import { dubsadoVsHoneyBook } from '@/content/comparisons/dubsado-vs-honeybook';

// Refresh published rate-review notices as their verification dates age.
export const revalidate = 3600;

export const metadata = comparisonMetadata(dubsadoVsHoneyBook);

export default function ComparisonPage() {
  if (dubsadoVsHoneyBook.status === 'draft' && process.env.NODE_ENV !== 'development') notFound();
  return <FinancialComparisonTemplate guide={dubsadoVsHoneyBook} />;
}
