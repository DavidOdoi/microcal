import Image from 'next/image';
import Link from 'next/link';
import Markdown from 'react-markdown';
import { paycheckGuideDescription, paycheckGuides, type PaycheckGuide } from '@/lib/paycheck-guides';
import { CalculatorArticlePage, calculatorArticleMetadata } from './CalculatorArticlePage';
import { NationalPaycheckCalculator } from './NationalPaycheckCalculator';

type GuideContent = {
  title: string;
  metaDescription?: string;
  heading: string;
  featuredImage?: { src: string; width: number; height: number; alt: string; source: string; credit: string };
  parts: ({ markdown: string } | { caption: string; columns: string[]; rows: string[][] })[];
};

export function createStatePaystubGuidePage(guide: PaycheckGuide, content: GuideContent) {
  const description = paycheckGuideDescription(guide);
  const metadata = calculatorArticleMetadata(guide.slug, content.title, content.metaDescription ?? description);
  if (content.featuredImage) {
    const { src, width, height, alt } = content.featuredImage;
    metadata.openGraph = { ...metadata.openGraph, images: [{ url: `https://microfinancepost.com${src}`, width, height, alt }] };
  }
  return {
    category: 'taxes',
    metadata,
    Component: function StatePaystubGuidePage() {
      return <CalculatorArticlePage
        slug={guide.slug}
        name={content.heading}
        category="taxes"
        categoryName="Taxes"
        description={description}
        intro={description}
        calculator={<NationalPaycheckCalculator paystubState={{ name: guide.state, localTax: guide.localTax, noStateIncomeTax: guide.noStateIncomeTax, combinedStateAndLocal: guide.combinedStateAndLocal }} />}
        article={<StatePaystubGuideArticle content={content} guide={guide} />}
      />;
    },
  };
}

export function StatePaystubGuideArticle({ content, guide }: { content: GuideContent; guide?: PaycheckGuide }) {
  const nearby = guide ? paycheckGuides.filter(other =>
    guide.relatedStates?.includes(other.slug) || other.relatedStates?.includes(guide.slug),
  ).sort((first, second) => first.state.localeCompare(second.state)) : [];

  const featured = content.featuredImage;
  return <>
    {featured && <figure style={{ margin: '0 0 1.75rem' }}>
      <Image src={featured.src} alt={featured.alt} width={featured.width} height={featured.height}
        sizes="(max-width: 900px) 100vw, 850px" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: '1rem' }} />
      <figcaption style={{ marginTop: '.5rem', fontSize: '.8rem' }}>
        <a href={featured.source}>{featured.credit}</a>
      </figcaption>
    </figure>}
    {content.parts.map((part, index) => 'markdown' in part ? (
      <Markdown key={index} skipHtml>{part.markdown}</Markdown>
    ) : (
      <div key={index} className="finance-table-wrap">
        <table>
          <caption>{part.caption}</caption>
          <thead><tr>{part.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{part.rows.map(([label, ...values]) => (
            <tr key={label}><th scope="row">{label}</th>{values.map((value, cell) => <td key={cell}>{value}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    ))}
    {nearby.length > 0 && <nav className="finance-article-section" aria-label="Neighboring state paycheck calculators">
      <h2>Compare Paychecks in Nearby States</h2>
      <ul>{nearby.map(other => <li key={other.slug}>
        <Link href={`/calculators/${other.slug}/`}>{other.state} Paycheck Calculator</Link>
      </li>)}</ul>
    </nav>}
    <p><Link href="/calculators/paycheck-calculator/">US Paycheck Calculator and state directory</Link></p>
  </>;
}
