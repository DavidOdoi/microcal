import { notFound } from 'next/navigation';
import { comparisonMetadata, FinancialComparisonTemplate } from '@/components/articles/FinancialComparisonTemplate';
import { sofiVsWealthfront } from '@/content/comparisons/sofi-vs-wealthfront';

// Refresh published rate-review notices as their verification dates age.
export const revalidate = 3600;

export const metadata = comparisonMetadata(sofiVsWealthfront);

export default function SoFiVsWealthfrontPage() {
  if (sofiVsWealthfront.status === 'draft' && process.env.NODE_ENV !== 'development') notFound();
  return <FinancialComparisonTemplate guide={sofiVsWealthfront} />;
}
