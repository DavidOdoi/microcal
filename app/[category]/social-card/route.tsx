import { ImageResponse } from 'next/og';
import { getPayrollComparison } from '@/content/comparisons/payroll/articles';

export async function GET(_request: Request, { params }: { params: Promise<{ category: string }> }) {
  const article = getPayrollComparison((await params).category);
  if (!article) return new Response(null, { status: 404 });

  const [first, second] = article.providers;
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 78, background: '#14271d', color: '#f6faf4' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, color: '#d8f67a', fontSize: 30, fontWeight: 700 }}>
        <span style={{ width: 24, height: 24, borderRadius: 12, background: '#d8f67a' }} />MicroFinancePost
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 48, fontSize: 56, fontWeight: 700 }}>
        {first.name} <span style={{ fontSize: 36, color: '#d8f67a' }}>vs</span> {second.name}
      </div>
      <div style={{ display: 'flex', borderTop: '2px solid #6c8572', paddingTop: 30, marginTop: 34, fontSize: 30, color: '#e0ecdf' }}>
        Payroll pricing, features and trade-offs
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
