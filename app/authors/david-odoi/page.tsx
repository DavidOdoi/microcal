import { batchFourPages } from '@/lib/batch-four-pages';
import { batchTwoPages } from '@/lib/batch-two-pages';
import { financialPages } from '@/lib/financial-pages';
import Image from 'next/image';
import Link from 'next/link';
import { JsonLd } from '@/components/site/EditorialSchema';
import { PageHero } from '@/components/site/PageHero';
import { davidOdoi as author, publisherId, schemaAuthor, siteUrl } from '@/lib/editorial';

const creditedCalculators = Object.entries({ ...financialPages, ...batchTwoPages, ...batchFourPages })
  .map(([slug, page]) => ({ label: page.name, href: `/${page.category}/${slug}/` }));

export const metadata = {
  title: `${author.name} — MicroFinancePost`,
  description: author.biography,
  alternates: { canonical: author.path },
};

export default function AuthorPage() {
  return <>
    <JsonLd data={{
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: siteUrl + author.path,
      mainEntity: {
        ...schemaAuthor(author), jobTitle: author.title, description: author.biography,
        worksFor: { '@id': publisherId }, knowsAbout: author.expertise,
        image: author.photo && new URL(author.photo.src, siteUrl).href,
        sameAs: author.profiles?.map(profile => profile.url),
      },
    }} />
    <PageHero eyebrow={author.title} title={author.name}>{author.biography}</PageHero>
    <article className="container-site section-block narrow-content legal-content">
      {author.photo && <Image {...author.photo} alt={author.name} />}
      {author.qualifications && <section><h2>Background</h2><ul>{author.qualifications.map(item => <li key={item}>{item}</li>)}</ul></section>}
      {author.expertise && <section><h2>Areas of focus</h2><ul>{author.expertise.map(item => <li key={item}>{item}</li>)}</ul></section>}
      {author.profiles?.length ? <section><h2>Professional profiles</h2><ul>{author.profiles.map(item => <li key={item.url}><a href={item.url}>{item.label}</a></li>)}</ul></section> : null}
      {author.articles?.length ? <section><h2>Published articles</h2><ul>{author.articles.map(item => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul></section> : null}
      <section><h2>Published calculator guides</h2>
        <ul>{creditedCalculators.map(item => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul>
      </section>
      <p><Link href="/about/">About MicroFinancePost</Link> · <Link href="/editorial-policy/">Editorial policy</Link></p>
    </article>
  </>;
}
