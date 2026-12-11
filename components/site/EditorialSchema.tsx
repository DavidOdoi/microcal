import { type EditorialDetails, publisherId, schemaAuthor, siteUrl } from '@/lib/editorial';

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function breadcrumbSchema(crumbs: readonly { label: string; href: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(({ label, href }, index) => ({
      '@type': 'ListItem', position: index + 1, name: label, item: new URL(href, siteUrl).href,
    })),
  };
}

export function ArticleSchema({ title, description, path, category, editorial, image }: {
  title: string;
  description: string;
  path: string;
  category: { label: string; href: string };
  editorial: EditorialDetails;
  image?: string;
}) {
  return <JsonLd data={{
    '@context': 'https://schema.org',
    '@graph': [{
      '@type': 'Article',
      headline: title,
      description,
      mainEntityOfPage: siteUrl + path,
      author: editorial.author && schemaAuthor(editorial.author),
      publisher: { '@id': publisherId, '@type': 'Organization', name: 'MicroFinancePost' },
      datePublished: editorial.publishedOn,
      dateModified: editorial.updatedOn,
      image: image && new URL(image, siteUrl).href,
    }, breadcrumbSchema([{ label: 'Home', href: '/' }, category, { label: title, href: path }])],
  }} />;
}
