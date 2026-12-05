import Markdown from 'react-markdown';
import type { ReactNode } from 'react';
import { ComparisonArticlePage } from './ComparisonArticlePage';
import { ComparisonTable, type ComparisonTableRow } from './ComparisonTable';
import { ReviewDisclosure, ReviewTradeoffs, RoundupReviewHeader, RoundupTopPicks, type ReviewPhoto } from './RoundupReviews';
import styles from './ComparisonArticle.module.css';
import reviewStyles from './RoundupReviews.module.css';

export type RoundupArticleContent = {
  title: string;
  description: string;
  path: `/${string}/`;
  category: { name: string; slug: string };
  intro: string;
  editorialNote: string;
  editorial?: { updatedOn: string };
  pickGrid?: boolean;
  picks: {
    id: string;
    name: string;
    shortName: string;
    distinction: string;
    product: string | null;
    hideFromTopPicks?: boolean;
    image?: { src: string; width: number; height: number };
    photo?: ReviewPhoto;
    summary: string;
    offer?: string;
    pros: string[];
    cons: string[];
    overview: string;
    bottomLine: string;
    why: string;
    audience: string;
    terms?: string;
    facts: { label: string; value: string | null }[];
  }[];
  comparison: { title: string; rowHeader: string; columns: string[]; rows?: ComparisonTableRow[]; content?: ReactNode; beforeReviews?: boolean };
  sections: {
    id: string;
    title: string;
    body: string;
    table?: { rowHeader: string; columns: string[]; rows: ComparisonTableRow[] };
    afterTable?: string;
    content?: ReactNode;
  }[];
};

export function RoundupArticle({ article }: { article: RoundupArticleContent }) {
  const { title, description, path, category, picks, comparison, sections } = article;
  const featured = picks.filter(pick => !pick.hideFromTopPicks);
  const contents = [
    { id: 'top-picks', label: 'Top picks' },
    ...(comparison.beforeReviews ? [{ id: 'compare', label: 'Compare the picks' }] : []),
    { id: 'detailed-reviews', label: 'Detailed reviews' },
    ...picks.map(({ id, name }) => ({ id, label: name })),
    ...(!comparison.beforeReviews ? [{ id: 'compare', label: 'Compare the picks' }] : []),
    ...sections.map(({ id, title }) => ({ id, label: title })),
  ];
  const comparisonSection = (
    <section className={styles.comparison} aria-labelledby="compare">
        <h2 id="compare">{comparison.title}</h2>
        {comparison.content ?? <ComparisonTable
          headingId="compare"
          caption={comparison.title}
          rowHeader={comparison.rowHeader}
          columns={comparison.rows ? comparison.columns : ['Best for', ...comparison.columns]}
          rows={comparison.rows ?? picks.map(pick => ({
            name: pick.shortName,
            href: `#${pick.id}`,
            values: [pick.distinction, ...comparison.columns.map(column => pick.facts.find(fact => fact.label === column)?.value ?? '—')],
          }))}
        />}
      </section>
  );
  return (
    <ComparisonArticlePage title={title} description={description} path={path} category={category} contents={contents} layout="roundup" editorial={article.editorial}>
      <div className={styles.introduction}><Markdown skipHtml>{article.intro}</Markdown></div>
      {featured.length > 0 ? <RoundupTopPicks
        compareLabel={`Compare all ${featured.length}`}
        picks={featured.map(pick => ({ ...pick, offer: pick.offer ?? pick.summary }))}
        compact
        grid={article.pickGrid}
      /> : <section aria-labelledby="top-picks"><h2 id="top-picks">Our top picks</h2><p>Check back for updated offers. Earlier offers are listed below for reference.</p></section>}
      {comparison.beforeReviews && comparisonSection}
      <header className={reviewStyles.reviewsHeading}>
        <h2 id="detailed-reviews">A closer look at our picks</h2>
        <div className={reviewStyles.editorialNote}><Markdown skipHtml>{article.editorialNote}</Markdown></div>
      </header>
      {picks.map((pick, index) => (
        <section key={pick.id} className={reviewStyles.review} aria-labelledby={pick.id}>
          <RoundupReviewHeader pick={pick} rank={index + 1} feature={{ photo: pick.photo }}>
            <div className={reviewStyles.reviewSummary}><Markdown skipHtml>{pick.overview}</Markdown></div>
          </RoundupReviewHeader>
          <ReviewDisclosure label="Pros & cons" open><ReviewTradeoffs pros={pick.pros} cons={pick.cons} /></ReviewDisclosure>
          <div className={reviewStyles.reviewIntro}><Markdown skipHtml>{`**Bottom line.** ${pick.bottomLine}`}</Markdown></div>
          <ReviewDisclosure label="Why we picked it"><Markdown skipHtml>{pick.why}</Markdown></ReviewDisclosure>
          <ReviewDisclosure label="Who it’s for"><Markdown skipHtml>{pick.audience}</Markdown></ReviewDisclosure>
          <ReviewDisclosure label="Key account features">
            <dl className={reviewStyles.reviewFacts}>
              {pick.facts.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Confirm with the bank'}</dd></div>)}
            </dl>
          </ReviewDisclosure>
          {pick.terms && <ReviewDisclosure label="Account terms and disclosures"><Markdown skipHtml>{pick.terms}</Markdown></ReviewDisclosure>}
          {pick.product && <footer className={reviewStyles.actions}>
            <a className={styles.productLink} href={pick.product}>Visit {pick.shortName}</a>
          </footer>}
        </section>
      ))}
      {!comparison.beforeReviews && comparisonSection}
      {sections.map(({ id, title, body, table, afterTable, content }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{title}</h2>
          <Markdown skipHtml>{body}</Markdown>
          {table && <ComparisonTable headingId={id} caption={title} {...table} />}
          {afterTable && <Markdown skipHtml>{afterTable}</Markdown>}
          {content}
        </section>
      ))}
    </ComparisonArticlePage>
  );
}
