import { InlineCitation } from '@/components/site/EditorialInformation';
import { CommercialMethodology, type CommercialMethod } from './CommercialMethodology';
import type { ReactNode } from 'react';
import Link from 'next/link';
import Markdown from 'react-markdown';
import { ComparisonArticlePage, type CommercialEditorial } from './ComparisonArticlePage';
import { ComparisonTable, type ComparisonTableContent, type ComparisonTableRow } from './ComparisonTable';
import { CommercialProductComparison, type CommercialProduct } from './CommercialProductComparison';
import { ReviewTradeoffs, RoundupReviewHeader, RoundupTopPicks, type ReviewPhoto, type TopPicksOptions } from './RoundupReviews';
import styles from './ComparisonArticle.module.css';
import reviewStyles from './RoundupReviews.module.css';

type RoundupSection = {
  id: string;
  title: string;
  body: string;
  table?: { rowHeader: string; columns: string[]; rows: ComparisonTableRow[] };
  afterTable?: string;
};

type RoundupPick = CommercialProduct & {
  shortName: string;
  distinction: string;
  product: string;
  affiliateUrl?: string;
  image?: { src: string; width: number; height: number };
  photo?: ReviewPhoto;
  summary: string;
  pros: string[];
  cons: string[];
  overview: string;
  bottomLine: string;
  why: string;
  audience: string;
  eligibility?: string;
  additionalFacts?: { label: string; value: string }[];
  highlights: { label: string; value: string }[];
  sources: { label: string; href: string }[];
};

export type RoundupArticleContent = {
  title: string;
  description: string;
  path: `/${string}/`;
  category: { name: string; slug: string };
  editorial: CommercialEditorial;
  intro: string;
  topPicks?: TopPicksOptions;
  editorialNote: string;
  comparisonDetails?: (string | ComparisonTableContent)[];
  methodology: string;
  research?: Omit<CommercialMethod, 'products' | 'affiliate'>;
  picks: RoundupPick[];
  comparison: {
    title: string;
    rowHeader: string;
    attributes: { id: string; label: string }[];
    summaryAttributes: string[];
  };
  buyingGuide: RoundupSection[];
  faq?: RoundupSection;
  verdict: RoundupSection;
  related: { label: string; href: string }[];
};

function ArticleSection({ section }: { section: RoundupSection }) {
  const { id, title, body, table, afterTable } = section;
  return <section aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <Markdown skipHtml>{body}</Markdown>
    {table && <ComparisonTable headingId={id} caption={title} {...table} />}
    {afterTable && <Markdown skipHtml>{afterTable}</Markdown>}
  </section>;
}

export function RoundupArticle({ article, tool }: { article: RoundupArticleContent; tool?: ReactNode }) {
  const { title, description, path, category, picks, comparison } = article;
  const summary = comparison.attributes.filter(attribute => comparison.summaryAttributes.includes(attribute.id));
  const columns = summary.map(attribute => attribute.label);
  const contents = [
    { id: 'top-picks', label: 'Top picks' },
    { id: 'compare', label: 'Comparison table' },
    { id: 'compare-products', label: 'Compare side by side' },
    { id: 'detailed-reviews', label: 'Detailed reviews' },
    ...article.buyingGuide.slice(0, 1).map(({ id }) => ({ id, label: 'Buying guide' })),
    { id: 'methodology', label: 'Methodology and sources' },
    ...(article.faq ? [{ id: article.faq.id, label: 'FAQs' }] : []),
    { id: article.verdict.id, label: 'Final verdict' },
  ];
  return (
    <ComparisonArticlePage title={title} description={description} path={path} category={category} contents={contents} layout="roundup" editorial={{ ...article.editorial, affiliate: picks.some(pick => pick.affiliateUrl) }}>
      {picks.some(pick => pick.affiliateUrl) && <p className={styles.editorialNote}>MicroFinancePost may earn a commission through affiliate links on this page.</p>}
      <div className={styles.introduction}><Markdown skipHtml>{article.intro}</Markdown></div>
      <RoundupTopPicks {...article.topPicks} picks={picks.map(pick => ({
        ...pick,
        offer: pick.summary,
        highlights: pick.highlights.map(highlight => {
          const attribute = comparison.attributes.find(({ label }) => label === highlight.label);
          const fact = attribute ? pick.facts[attribute.id] : undefined;
          return { ...highlight, href: fact?.value === highlight.value ? fact.citation?.url : undefined };
        }),
      }))} />
      <section className={styles.comparison} aria-labelledby="compare">
        <h2 id="compare">{comparison.title}</h2>
        <ComparisonTable headingId="compare" caption={comparison.title} rowHeader={comparison.rowHeader} scrollOnMobile columns={['Best for', ...columns]}
          rows={picks.map(pick => ({
            name: pick.shortName,
            href: `#${pick.id}`,
            values: [pick.distinction, ...summary.map(({ id }) => {
              const fact = pick.facts[id];
              return fact?.conditions ? `${fact.value} (${fact.conditions})` : fact?.value ?? '';
            })],
          }))} />
        <Markdown skipHtml>{article.editorialNote}</Markdown>
        {article.comparisonDetails?.map((detail, index) => {
          const headingId = `comparison-detail-${index + 1}`;
          return typeof detail === 'string' ? <Markdown key={headingId} skipHtml>{detail}</Markdown> : (
            <div key={headingId}>
              <h3 id={headingId}>{detail.caption}</h3>
              <ComparisonTable {...detail} headingId={headingId} scrollOnMobile />
            </div>
          );
        })}
      </section>
      <CommercialProductComparison products={picks.map(({ id, name, facts }) => ({ id, name, facts }))} attributes={comparison.attributes} />
      <header className={reviewStyles.reviewsHeading}>
        <h2 id="detailed-reviews">A closer look at our picks</h2>
      </header>
      {picks.map((pick, index) => (
        <section key={pick.id} className={reviewStyles.review} aria-labelledby={pick.id}>
          <RoundupReviewHeader pick={pick} rank={index + 1} feature={{ photo: pick.photo }}>
            <div className={reviewStyles.reviewSummary}><Markdown skipHtml>{`**Bottom line.** ${pick.bottomLine}`}</Markdown></div>
          </RoundupReviewHeader>
          {(!!pick.additionalFacts?.length || comparison.attributes.some(({ id }) => pick.facts[id]?.value.trim())) && <dl className={reviewStyles.reviewFacts}>
            {comparison.attributes.flatMap(({ id, label }) => {
              const fact = pick.facts[id];
              return fact?.value.trim() ? <div key={id}>
                <dt>{label}</dt><dd>{fact.value}{fact.conditions && ` (${fact.conditions})`}{fact.citation && <InlineCitation citation={fact.citation} />}</dd>
              </div> : [];
            })}
            {pick.additionalFacts?.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>}
          <Markdown skipHtml>{pick.overview}</Markdown>
          {pick.why && <><h3>Why we picked it</h3><Markdown skipHtml>{pick.why}</Markdown></>}
          {pick.audience && <><h3>Who it’s for</h3><Markdown skipHtml>{pick.audience}</Markdown></>}
          {(pick.pros.length > 0 || pick.cons.length > 0) && <><h3>Pros and cons</h3><ReviewTradeoffs pros={pick.pros} cons={pick.cons} /></>}
          <h3>Official sources</h3>
          <ul>{pick.sources.map(source => <li key={source.href}><a href={source.href}>{source.label}</a></li>)}</ul>
          <footer className={reviewStyles.actions}>
            <a className={styles.productLink} href={pick.affiliateUrl ?? pick.product} rel={pick.affiliateUrl ? 'sponsored' : undefined}>Explore {pick.shortName}</a>
          </footer>
        </section>
      ))}
      {tool && <section aria-labelledby="fee-savings">
        <h2 id="fee-savings">Fee-free banking savings calculator</h2>
        {tool}
      </section>}
      {article.buyingGuide.map(section => <ArticleSection key={section.id} section={section} />)}
      <section aria-labelledby="methodology">
        <h2 id="methodology">Research methodology and sources</h2>
        <Markdown skipHtml>{article.methodology}</Markdown>
        {article.research && <CommercialMethodology method={{
          ...article.research, products: picks.map(pick => pick.name), affiliate: picks.some(pick => pick.affiliateUrl),
          sources: [...article.research.sources ?? [], ...picks.flatMap(pick => Object.values(pick.facts).flatMap(fact => fact?.citation ?? []))],
        }} />}
        <ul>{picks.map(pick => <li key={pick.id}><a href={pick.product}>{pick.name} official site</a></li>)}</ul>
      </section>
      {article.faq && <ArticleSection section={article.faq} />}
      <ArticleSection section={article.verdict} />
      <section aria-labelledby="related-guides">
        <h2 id="related-guides">Related calculators and guides</h2>
        <ul>{article.related.map(item => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul>
      </section>
    </ComparisonArticlePage>
  );
}
