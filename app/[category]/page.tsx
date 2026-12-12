import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { RoundupArticle } from '@/components/articles/RoundupArticle';
import { bestRoundups, bestRoundupMetadata, getBestRoundup } from '@/lib/best-roundups';
import { CalculatorCard } from '@/components/site/CalculatorCard';
import { PageHero } from '@/components/site/PageHero';
import { articleLabels, categoryArticlePath, categoryArticles } from '@/lib/category-articles';
import { calculatorsIn, categories, getCategory } from '@/lib/site-data';
import type { Metadata } from 'next';
import { RetirementGuideDirectory } from '@/components/retirement/RetirementGuideDirectory';
import { RetirementGuide, retirementMetadata } from '@/components/retirement/RetirementGuide';
import { getRelocationGuide, publishedRelocationGuides, relocationDirectoryPath } from '@/lib/relocation-guides';
import { comparisonsPath, publishedComparisons } from '@/content/comparisons/registry';
import { getAccountingComparison } from '@/content/comparisons/accounting/articles';
import { getClusterComparison } from '@/content/comparisons/cluster/articles';
import { getWorkforceComparison } from '@/content/comparisons/workforce/articles';
import { getPayrollComparison } from '@/content/comparisons/payroll/articles';
import { financialComparisonPath } from '@/lib/financial-comparison';
import { getMortgageComparison } from '@/content/comparisons/mortgages/articles';
import { getBatchComparison } from '@/content/comparisons/batch/articles';
import { comparisonMetadata, FinancialComparisonTemplate } from '@/components/articles/FinancialComparisonTemplate';
import { getRetirementGuide, publishedRetirementGuides, retirementGuidePath } from '@/lib/retirement-guides';

export function generateStaticParams() {
  return bestRoundups.map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const guide = getRetirementGuide(category) ?? getRelocationGuide(category);
  if (guide) return retirementMetadata(guide);
  const comparison = getMortgageComparison(category) ?? getBatchComparison(category) ?? getPayrollComparison(category) ?? getWorkforceComparison(category) ?? getClusterComparison(category) ?? getAccountingComparison(category);
  if (comparison && financialComparisonPath(comparison) === `/${category}/`) return comparisonMetadata(comparison);
  const roundup = getBestRoundup(category);
  if (roundup) return bestRoundupMetadata(roundup);
  const found = getCategory(category);
  if (!found) return { title: 'Topic not found — MicroFinancePost', robots: { index: false } };
  const title = `${found.name} Calculators & Guides — MicroFinancePost`;
  return { title, description: found.description, alternates: { canonical: `/${found.slug}/` }, openGraph: { title, description: found.description } };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const guide = getRetirementGuide(category) ?? getRelocationGuide(category);
  if (guide) return <RetirementGuide guide={guide} />;
  const comparison = getMortgageComparison(category) ?? getBatchComparison(category) ?? getPayrollComparison(category) ?? getWorkforceComparison(category) ?? getClusterComparison(category) ?? getAccountingComparison(category);
  if (comparison && financialComparisonPath(comparison) === `/${category}/`) return <FinancialComparisonTemplate guide={comparison} />;
  const roundup = getBestRoundup(category);
  if (roundup) return <RoundupArticle article={roundup} />;
  const found = getCategory(category);

  if (!found) {
    notFound();
  }

  const items = calculatorsIn(category);
  const comparisons = publishedComparisons.filter(item => item.category?.slug === category);
  const articles = categoryArticles.filter((article) => article.category === category);

  return (
    <>
      <PageHero editorial={{}} eyebrow={`${found.name} tools`} title={found.tagline} crumbs={
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={16} />
          <span>{found.name}</span>
        </nav>
      }>
        {found.description}
      </PageHero>

      <div className="container-site category-layout">
        <div>
          <h2 className="section-title">{found.name} calculators</h2>
          <div className="card-grid">
            {items.map((calc) => (
              <CalculatorCard key={calc.slug} calc={calc} />
            ))}
          </div>

          {comparisons.length > 0 && (
            <section>
              <h2 className="section-title extra-space">{found.name} comparisons</h2>
              <p><Link href={comparisonsPath} className="text-link">Browse all comparisons</Link></p>
              <div className="card-grid">
                {comparisons.map(article => <Link key={article.slug} href={financialComparisonPath(article)} className="card-interactive">
                  <h3>{article.title}</h3>
                  <p className="mt-2 text-muted-foreground">{article.description}</p>
                </Link>)}
              </div>
            </section>
          )}
          {articles.length > 0 && (
            <section>
              <h2 className="section-title extra-space">{found.name} articles</h2>
              <div className="card-grid">
                {articles.map((article) => (
                  <Link key={article.slug} href={categoryArticlePath(article)} className="card-interactive">
                    <span className="type-small text-muted-foreground">{articleLabels[article.kind]}</span>
                    <h3 className="mt-4 text-foreground">{article.title}</h3>
                    <p className="mt-2 text-muted-foreground">{article.description}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {category === 'retirement' && publishedRetirementGuides.length > 0 && (
            <section id="retirement-guides">
              <h2 className="section-title extra-space">Retirement destination guides</h2>
              <RetirementGuideDirectory guides={publishedRetirementGuides.map(guide => ({
                state: guide.state, title: guide.title, description: guide.description, href: retirementGuidePath(guide),
              }))} />
            </section>
          )}
          {category === 'budgeting' && publishedRelocationGuides.length > 0 && (
            <p className="extra-space"><Link href={relocationDirectoryPath}>Relocation and Cost of Living</Link></p>
          )}
          <h2 className="section-title extra-space">Key topics</h2>
          <div className="topics-grid">
            {found.topics.map((topic, index) => (
              <div key={topic} className="topic-box">
                <span>{String(index + 1).padStart(2, '0')}</span>
                <p>{topic}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="side-column">
          <div className="side-card">
            <h3>Other topics</h3>
            <ul>
              {categories.filter((item) => item.slug !== category).map((item) => (
                <li key={item.slug}>
                  <Link href={`/${item.slug}`}>{item.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="side-highlight">
            <p>Looking for something specific?</p>
            <Link href="/calculators" className="primary-button">
              See all calculators
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
