import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

export function GET() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 78, background: '#14271d', color: '#f6faf4' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, color: '#d8f67a', fontSize: 30, fontWeight: 700 }}>
        <span style={{ width: 24, height: 24, borderRadius: 12, background: '#d8f67a' }} />
        MicroFinancePost
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 48, fontSize: 76, fontWeight: 700 }}>
        Dubsado <span style={{ fontSize: 42, color: '#d8f67a' }}>vs</span> HoneyBook
      </div>
      <div style={{ display: 'flex', borderTop: '2px solid #6c8572', paddingTop: 30, marginTop: 34, fontSize: 32, color: '#e0ecdf' }}>
        Pricing, payment fees and client workflows
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
