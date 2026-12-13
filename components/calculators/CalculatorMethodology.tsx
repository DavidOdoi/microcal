import Link from 'next/link';
import { getCalculator } from '@/lib/site-data';
import { getCalculatorMethodology } from '@/lib/calculator-methodology';

export function CalculatorMethodology({ slug }: { slug: string }) {
  const method = getCalculatorMethodology(slug, getCalculator(slug)?.category);
  if (!method) return null;

  const reference = method.sources?.[0];
  return <section className="container-site section-block narrow-content calculator-method" aria-labelledby="calculation-methodology">
    <h2 id="calculation-methodology">Calculation methodology</h2>
    <dl>
      <dt>Formula and assumptions</dt><dd>{method.formula}</dd>
      <dt>Variables</dt><dd>{method.variables}</dd>
      <dt>Worked example</dt><dd>{method.example}</dd>
      <dt>Limitations</dt><dd>{method.limits}</dd>
      <dt>Data period</dt><dd>{method.period ?? "Uses the dates and assumptions you enter."}</dd>
    </dl>
    {reference ? <p>For the applicable rules, see <a href={reference.url}>{reference.title}</a> from {reference.organization}.</p>
      : <p>Use the rates, amounts and dates from your own statements or quotes for a personalized scenario.</p>}
    <p><strong>Validation</strong> Use the worked example to check the calculation. See <Link href="/calculator-methodology/">our calculator validation practices</Link> and <Link href="/corrections-policy/">how to report an issue</Link>.</p>
  </section>;
}
