import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHero } from '@/components/site/PageHero';
import { comparisonsPath, publishedComparisons } from '@/content/comparisons/registry';

const title = 'Financial and Business Software Comparisons';
const description = 'Compare banking, investing, budgeting, payroll, tax and accounting platforms. Use interactive calculators to estimate costs with your own assumptions.';

export const metadata: Metadata = { title, description, alternates: { canonical: comparisonsPath } };

export default function ComparisonsPage() {
  const groups = ['Investments', 'Budgeting', 'Business', 'Taxes'];

  return <>
    <PageHero editorial={{}} eyebrow="Compare platforms" title={title}>{description}</PageHero>
    <div className="container-site category-layout">
      <div>
        {groups.map(group => <section key={group}>
          <h2 className="section-title extra-space">{group}</h2>
          <div className="card-grid">
            {publishedComparisons.filter(article => article.category?.name === group).map(article => (
              <Link key={article.slug} href={`/${article.slug}/`} className="card-interactive">
                <h3>{article.comparisonName ?? article.providers.map(provider => provider.name).join(' vs ')}</h3>
                <p className="mt-2 text-muted-foreground">{article.description}</p>
              </Link>
            ))}
          </div>
        </section>)}
      </div>
    </div>
  </>;
}
