import Link from 'next/link';
import { CalculatorsDirectory } from './CalculatorsDirectory';

export const metadata = {
  title: 'Financial Calculator Directory — MicroFinancePost',
  description: 'Browse free calculators for mortgages, loans, savings, retirement, taxes, debt payoff and more. Filter by topic or calculator name.',
  alternates: { canonical: '/calculators/' },
};

export default function CalculatorsDirectoryPage() {
  return <>
    <CalculatorsDirectory />
    <section className="container-site section-block" aria-label="Mortgage comparison tools">
      <Link href="/calculators/pay-off-mortgage-vs-invest-calculator/" className="text-link">Pay Off Mortgage vs Invest Calculator</Link>
    </section>
  </>;
}
