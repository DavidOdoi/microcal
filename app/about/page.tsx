import { PageHero } from '@/components/site/PageHero';
import { davidOdoi, editorialDestinations } from '@/lib/editorial';
import Link from 'next/link';

const principles = [
  ['Our mission', 'We build free tools that help people understand loans, savings, investing, taxes and more, without jargon or sales pressure.'],
  ['How we build calculators', 'Our calculators explain the formulas, assumptions and data periods used in their estimates. See the calculator methodology for how to interpret and check the results.'],
  ['Editorial independence', 'Our tools are never influenced by lenders or advertisers. Results are estimates for educational purposes, not financial advice.'],
];

export const metadata = {
  title: 'About & Methodology — MicroFinancePost',
  description: 'How MicroFinancePost builds free, transparent and unbiased personal finance tools.',
  alternates: { canonical: '/about/' },
};

export default function AboutPage() {
  return (
    <>
      <PageHero editorial={{}} eyebrow="About us" title="Clear numbers for confident decisions.">
        MicroFinancePost exists to make the math behind everyday money decisions simple and honest.
      </PageHero>
      <div className="container-site section-block narrow-content about-principles">
        {principles.map(([title, description]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
          </section>
        ))}
        <section>
          <h2>Founder</h2>
          <p><Link href={davidOdoi.path}>{davidOdoi.name}</Link> is the founder and software developer behind MicroFinancePost.</p>
        </section>
        <section>
          <h2>Editorial policies and methodology</h2>
          <ul>{editorialDestinations.slice(1).map(item => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul>
        </section>
        <section>
          <h2>Report a correction</h2>
          <p>If you find an error in an estimate or article, <Link href="/contact/">contact us</Link> with the page and the details you checked. See the <Link href="/corrections-policy/">corrections policy</Link> for what to include.</p>
        </section>
      </div>
    </>
  );
}
