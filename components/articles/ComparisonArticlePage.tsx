import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './ComparisonArticle.module.css';

const site = 'https://microfinancepost.com';
const editorialDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export type CommercialEditorial = {
  label: string;
  author: { name: string; path: string; type: 'Organization' | 'Person' };
  publishedOn?: string;
  updatedOn?: string;
  methodologyHref: string;
  disclosure?: { href: string; text: string };
};

export function ComparisonArticlePage({ title, description, path, category, contents, layout, editorial, children }: {
  title: string;
  description: string;
  path: string;
  category: { name: string; slug: string };
  contents: readonly { id: string; label: string }[];
  layout?: 'roundup';
  editorial?: CommercialEditorial;
  children: ReactNode;
}) {
  const canonical = `${site}${path}`;
  const categoryPath = `/${category.slug}/`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: title,
        description,
        mainEntityOfPage: canonical,
        ...(editorial && {
          author: { '@type': editorial.author.type, name: editorial.author.name, url: site + editorial.author.path },
          datePublished: editorial.publishedOn,
          dateModified: editorial.updatedOn,
        }),
        publisher: { '@type': 'Organization', name: 'MicroFinancePost', url: `${site}/` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${site}/` },
          { '@type': 'ListItem', position: 2, name: category.name, item: `${site}${categoryPath}` },
          { '@type': 'ListItem', position: 3, name: title, item: canonical },
        ],
      },
    ],
  };
  const contentsList = <ul className={styles.contentsList}>
    {contents.map(({ id, label }) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
  </ul>;
  const contentsNav = <nav className={styles.contents} aria-labelledby="contents-title">
    <h2 id="contents-title">Table of contents</h2>
    {contentsList}
  </nav>;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <article aria-labelledby="comparison-title" className={layout === 'roundup' ? styles.roundup : undefined}>
        <header className={styles.hero}>
          <div className={styles.heroInner}>
            <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <Link href={categoryPath}>{category.name}</Link>
            </nav>
            {editorial && <p className={styles.eyebrow}>{editorial.label}</p>}
            <h1 id="comparison-title">{title}</h1>
            {editorial && <>
              <p className={styles.dek}>{description}</p>
              <div className={styles.byline}>
                <span>By <Link href={editorial.author.path}>{editorial.author.name}</Link></span>
                {editorial.publishedOn && <span>Published <time dateTime={editorial.publishedOn}>{editorialDate.format(new Date(editorial.publishedOn))}</time></span>}
                {editorial.updatedOn && <span>Updated <time dateTime={editorial.updatedOn}>{editorialDate.format(new Date(editorial.updatedOn))}</time></span>}
              </div>
              <div className={styles.editorialLinks}>
                <a href={editorial.methodologyHref}>How we chose our picks</a>
                {editorial.disclosure && <Link href={editorial.disclosure.href}>{editorial.disclosure.text}</Link>}
              </div>
            </>}
          </div>
        </header>
        <div className={layout === 'roundup' ? styles.roundupLayout : undefined}>
          {layout === 'roundup' && <div className={styles.contentsRail}>
            {contentsNav}
            <details className={styles.mobileContents}>
              <summary>On this page</summary>
              <nav aria-label="Table of contents">{contentsList}</nav>
            </details>
          </div>}
          <div className={styles.article}>
            {layout !== 'roundup' && contentsNav}
            {children}
          </div>
        </div>
      </article>
    </>
  );
}
