import { CalculatorEditorialInformation } from '@/components/site/EditorialInformation';
import { JsonLd } from '@/components/site/EditorialSchema';
import { publisherId, schemaAuthor, type EditorialAuthor } from '@/lib/editorial';
import Image from 'next/image';
import Link from 'next/link';
import stateMapData from '@/content/paycheck-map-cities.json';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const stateMaps: Readonly<Record<string, { state: string; cities: readonly string[] }>> = stateMapData;

function getStatePaycheckMap(slug: string) {
  const map = Object.hasOwn(stateMaps, slug) ? stateMaps[slug] : undefined;
  if (!map) return undefined;
  const [first, second, third] = map.cities;
  return {
    src: `/images/paycheck/${slug.replace('-paycheck-calculator', '')}-state-cities.webp`,
    alt: `Map of ${map.state}${slug === 'washington-paycheck-calculator' ? ' state' : ''} marking ${first}, ${second}, and ${third}.`,
    width: 1200,
    height: 630,
  };
}

export function calculatorArticleMetadata(slug: string, title: string, description: string): Metadata {
  const canonical = `https://microfinancepost.com/calculators/${slug}/`;
  const map = getStatePaycheckMap(slug);
  return {
    title, description, alternates: { canonical },
    openGraph: {
      title, description, url: canonical, type: 'website',
      ...(map ? { images: [{ url: `https://microfinancepost.com${map.src}`, width: map.width, height: map.height, alt: map.alt }] } : {}),
    },
  };
}

export function CalculatorArticlePage({ slug, name, heading, category, categoryName, intro, description, calculator, article, pageDetails, author }: {
  slug: string; name: string; heading?: string; category: string; categoryName: string; intro: string | readonly string[]; description: string; calculator: ReactNode; article: ReactNode; author?: EditorialAuthor; pageDetails?: { dateModified: string; publisher: string };
}) {
  const canonical = `https://microfinancepost.com/calculators/${slug}/`;
  const map = getStatePaycheckMap(slug);
  const schema = { '@context': 'https://schema.org', '@graph': [
    ...(pageDetails ? [{ '@type': 'WebPage', name, description, url: canonical, dateModified: pageDetails.dateModified, publisher: { '@id': publisherId, '@type': 'Organization', name: pageDetails.publisher } }] : []),
    { '@type': 'WebApplication', author: schemaAuthor(author), name, description, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', url: canonical, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://microfinancepost.com/' },
      { '@type': 'ListItem', position: 2, name: categoryName, item: `https://microfinancepost.com/${category}/` },
      { '@type': 'ListItem', position: 3, name, item: canonical },
    ] },
  ] };
  return <>
    <JsonLd data={schema} />
    <header className="finance-page-heading"><div className="container-site"><nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>›</span><Link href={`/${category}/`}>{categoryName}</Link><span>›</span><span>{name}</span></nav><h1>{heading ?? name}</h1>{typeof intro === 'string' ? <p>{intro}</p> : intro.map(paragraph => <p key={paragraph}>{paragraph}</p>)}<CalculatorEditorialInformation author={author} updatedOn={pageDetails?.dateModified} /></div></header>
    <div className="finance-page container-site">
      {calculator}
      <article className="finance-article">
        {map && <figure className="finance-state-map">
          <Image {...map} sizes="(max-width: 900px) 100vw, 850px" />
          <figcaption>
            <a href="https://github.com/topojson/us-atlas">U.S. Census Bureau boundary data, via us-atlas</a>
            {slug !== 'washington-paycheck-calculator' && <>
              {' · '}<a href="https://www.geonames.org/">City coordinates from GeoNames</a>
              {' ('}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>{')'}
            </>}
          </figcaption>
        </figure>}
        {article}
      </article>
    </div>
  </>;
}
