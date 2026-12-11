import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './ComparisonArticle.module.css';

import { EditorialInformation } from '@/components/site/EditorialInformation';
import { ArticleSchema } from '@/components/site/EditorialSchema';
import { type EditorialDetails, publisher } from '@/lib/editorial';

export type CommercialEditorial = EditorialDetails & { label: string };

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
  const categoryPath = `/${category.slug}/`;
  const attribution = editorial ?? { author: publisher };
  const contentsList = <ul className={styles.contentsList}>
    {contents.map(({ id, label }) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
  </ul>;
  const contentsNav = <nav className={styles.contents} aria-labelledby="contents-title">
    <h2 id="contents-title">Table of contents</h2>
    {contentsList}
  </nav>;

  return (
    <>
      <ArticleSchema title={title} description={description} path={path} category={{ label: category.name, href: categoryPath }} editorial={attribution} />
      <article aria-labelledby="comparison-title" className={layout === 'roundup' ? styles.roundup : undefined}>
        <header className={styles.hero}>
          <div className={layout === 'roundup' ? `container-site ${styles.roundupHeroInner}` : styles.heroInner}>
            <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <Link href={categoryPath}>{category.name}</Link>
            </nav>
            {editorial && <p className={styles.eyebrow}>{editorial.label}</p>}
            <h1 id="comparison-title">{title}</h1>
            {editorial && <p className={styles.dek}>{description}</p>}
            <EditorialInformation {...attribution} />
          </div>
        </header>
        <div className={layout === 'roundup' ? `container-site ${styles.roundupLayout}` : undefined}>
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
