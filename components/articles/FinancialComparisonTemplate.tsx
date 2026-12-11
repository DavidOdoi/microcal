import { EditorialInformation, InlineCitation } from '@/components/site/EditorialInformation';
import { ArticleSchema } from '@/components/site/EditorialSchema';
import { type EditorialDetails, publisher } from '@/lib/editorial';
import { CommercialMethodology, comparisonMethodCategory } from './CommercialMethodology';
import { Fragment } from 'react';
import Markdown from 'react-markdown';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, ChevronRight, CircleMinus, Layers } from 'lucide-react';
import { calculatorPath } from '@/lib/calculator-path';
import { getCalculator } from '@/lib/site-data';
import { comparisonDollars, type ComparisonCell, type ComparisonTableData, type EditorialParagraph, type FinancialComparison, type ProviderPair, type ProviderProfile } from '@/lib/financial-comparison';
import { rateReviewStatus } from '@/lib/financial-comparison-calculations';
import { CommercialProductComparison } from './CommercialProductComparison';
import { FinancialComparisonMatrix } from './FinancialComparisonMatrix';
import { ComparisonScorecard, PaymentFeeComparison, displayComparisonProducts, FinalComparisonCTA, PricingComparison, ProductComparisonTable, ProductEvidenceGallery, ProsConsComparison, QuickVerdict } from './CommercialComparison';
import { RecommendationSelector } from './RecommendationSelector';
import styles from './FinancialComparison.module.css';

const SavingsComparisonCalculator = dynamic(() => import('./FinancialComparisonTools').then(module => module.SavingsComparisonCalculator));
const InvestmentFeeComparison = dynamic(() => import('./FinancialComparisonTools').then(module => module.InvestmentFeeComparison));
const MembershipBreakEvenCalculator = dynamic(() => import('./FinancialComparisonTools').then(module => module.MembershipBreakEvenCalculator));

const TradingContractFeeComparison = dynamic(() => import('./FinancialComparisonTools').then(module => module.TradingContractFeeComparison));
const ScenarioComparisonCalculator = dynamic(() => import('./FinancialComparisonTools').then(module => module.ScenarioComparisonCalculator));
const BusinessSoftwareCostComparison = dynamic(() => import('./FinancialComparisonTools').then(module => module.BusinessSoftwareCostComparison));
const RetirementMatchComparison = dynamic(() => import('./FinancialComparisonTools').then(module => module.RetirementMatchComparison));

const investmentCategory = { name: 'Investments', slug: 'investments' };
const site = 'https://microfinancepost.com';
const dollars = (value: number) => comparisonDollars.format(value).replace(/\.00$/, '');
const percent = (value: number) => `${value.toFixed(2)}%`;

export function comparisonMetadata(guide: FinancialComparison): Metadata {
  const url = `${site}/${guide.slug}/`;
  const images = guide.socialImage ? [guide.socialImage] : undefined;
  return { title: guide.seoTitle, description: guide.description, alternates: { canonical: url },
    openGraph: { title: guide.seoTitle, description: guide.description, url, type: 'article', publishedTime: guide.publishedOn, modifiedTime: guide.updatedOn, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: guide.seoTitle, description: guide.description, images },
    ...(guide.status === 'draft' && { robots: { index: false, follow: false } }),
  };
}

function References({ ids = [], guide }: { ids?: string[]; guide: FinancialComparison }) {
  if (!ids.length) return null;
  return <span className={styles.references}>{ids.map(id => {
    const entry = guide.sources[id];
    return entry && <InlineCitation key={id} citation={{
      organization: entry.provider, title: entry.title, url: entry.url,
    }} />;
  })}</span>;
}

function Paragraph({ item, guide }: { item: EditorialParagraph; guide: FinancialComparison }) {
  return <p>{item.text}<References ids={item.sources} guide={guide} /></p>;
}

function ProviderLink({ provider, compact }: { provider: ProviderProfile; compact?: boolean }) {
  return <a className={compact ? styles.inlineLink : styles.providerLink} href={provider.affiliateUrl ?? provider.website} rel={provider.affiliateUrl ? 'sponsored' : undefined}>
    Explore {provider.name}<ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}

function ProviderComparisonCard({ provider, guide }: { provider: ProviderProfile; guide: FinancialComparison }) {
  const { cash, investing } = provider;
  const metrics = provider.metrics ?? (cash && investing ? [
    { label: cash.apyLabel, display: percent(cash.apy.value), source: cash.apy.source },
    { label: 'Annual advisory fee', display: percent(investing.fee.value), source: investing.fee.source },
    { label: 'Automated investing minimum', display: dollars(investing.minimum.value), source: investing.minimum.source },
  ] : []);
  return <section className={styles.providerCard} data-accent={provider.accent} aria-labelledby={`${provider.id}-name`}>
    <header className={styles.providerHeader}>
      {provider.logo && <Image src={provider.logo.src} width={provider.logo.width} height={provider.logo.height} alt="" />}
      <h2 id={`${provider.id}-name`}>{provider.name}</h2>
    </header>
    {provider.summary && <p>{provider.summary}</p>}
    {metrics.length > 0 && <dl className={styles.metrics} data-count={metrics.length}>{metrics.map(({ label, display, source }) =>
      <div key={label}><dt>{label}</dt><dd><a href={guide.sources[source].url}>{display}</a></dd></div>)}</dl>}
    {provider.features && <ul className={styles.providerFeatures}>{provider.features.map(feature => <li key={feature}>{feature}</li>)}</ul>}
    {cash && <p className={styles.qualification}>{cash.qualification}<References ids={[cash.apy.source]} guide={guide} /></p>}
    <div className={styles.providerFoot}>
      {(provider.limitation.text || Boolean(provider.limitation.sources?.length)) && <p className={styles.qualification}>{provider.limitation.text}<References ids={provider.limitation.sources} guide={guide} /></p>}
      <ProviderLink provider={provider} />
    </div>
  </section>;
}

function UseCaseComparison({ guide }: { guide: FinancialComparison }) {
  return <dl className={styles.useCases}>{guide.useCases.map(useCase => <div key={useCase.label}>
    <dt>{useCase.label}</dt><dd>{useCase.explanation}<References ids={useCase.sources} guide={guide} /></dd>
  </div>)}</dl>;
}

function EditorialTable({ table }: { table: ComparisonTableData }) {
  const [head, ...rows] = table.rows;
  const visibleRows = rows.filter(([, ...values]) => values.some(value => value.trim()));
  if (!visibleRows.length) return null;
  return <div className={styles.matrixScroll} role="region" tabIndex={0} aria-label={table.caption}>
    <table className={styles.table}>
      <caption>{table.caption}</caption>
      <thead><tr>{head.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{visibleRows.map(([label, ...values]) => <tr key={label}>
        <th scope="row">{label}</th>{values.map((value, index) => <td key={head[index + 1]}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function RelatedComparisons({ guide }: { guide: FinancialComparison }) {
  const tools = guide.tools.flatMap(slug => {
    const entry = getCalculator(slug);
    return entry?.status === 'live' ? [{ label: entry.name, href: calculatorPath(entry) }] : [];
  });
  return <nav aria-label="Related tools and guides" className={styles.related}>
    {[...guide.related, ...tools, ...(guide.status === 'published' ? [{ label: 'Browse all comparisons', href: '/comparisons/' }] : [])].map(item => <Link href={item.href} key={item.href}>{item.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}
  </nav>;
}

export function FinancialComparisonTemplate({ guide }: { guide: FinancialComparison }) {
  const pair = <T,>(get: (provider: ProviderProfile) => T): ProviderPair<T> => [get(guide.providers[0]), get(guide.providers[1])];
  const category = guide.category ?? investmentCategory;
  const affiliate = guide.providers.some(provider => provider.affiliateUrl);
  const editorial: EditorialDetails = {
    author: { ...guide.author, type: guide.author.name === publisher.name ? 'Organization' : (guide.author.type ?? 'Person') },
    publishedOn: guide.publishedOn, updatedOn: guide.updatedOn, verifiedOn: guide.reviewedOn,
    reviewer: guide.reviewerProfile ?? (guide.reviewer ? { name: guide.reviewer } : undefined), methodologyHref: '#methodology', affiliate,
  };
  const commercial = guide.commercial && { ...guide, commercial: guide.commercial };
  const products = commercial ? displayComparisonProducts(commercial) : [];
  const names = guide.providers.map(provider => provider.name);
  const comparisonName = guide.comparisonName ?? names.join(' vs ');
  const [cashA, cashB] = pair(({ name, cash }) => cash && ({ name, apy: cash.apy.value, alternateApy: cash.alternateApy?.value }));
  const [feeA, feeB] = pair(({ name, investing }) => investing && ({ name, fee: investing.fee.value }));
  const cash = cashA && cashB ? [cashA, cashB] as const : undefined;
  const fee = feeA && feeB ? [feeA, feeB] as const : undefined;
  const membership = guide.membership && { name: guide.membership.name, provider: guide.membership.provider, apy: guide.membership.tierApy.value, cap: guide.membership.cap.value, fee: guide.membership.monthlyFee.value };
  const rateSources = [...guide.providers.flatMap(provider => [provider.cash?.apy.source, provider.cash?.alternateApy?.source]),
    guide.membership?.tierApy.source].filter((source): source is string => Boolean(source));
  const today = new Date().toISOString().slice(0, 10);
  const rateStatuses = rateSources.map(id => rateReviewStatus(guide.sources[id].verifiedOn, guide.rateReviewDays, today));
  const rateNotice = rateStatuses.includes('unverified') ? 'Rates shown are illustrative assumptions from the research snapshot. Check each provider for its current rate and eligibility requirements.'
    : rateStatuses.includes('stale') ? 'Some rates have passed their review interval. Check current provider terms before relying on them.' : undefined;
  const words = [guide.intro, ...(guide.introDetails ?? []).map(item => item.text), ...guide.sections.flatMap(section => [section.markdown, section.afterModuleMarkdown, ...(section.blocks ?? []).flatMap(block => 'markdown' in block ? [block.markdown] : []), ...section.paragraphs.map(item => item.text)]), ...guide.quickAnswer.map(item => item.text), ...guide.faqs.map(item => item.answer.text), ...guide.verdict.map(item => item.text)].join(' ').split(/\s+/).length;
  const hasProductSelector = !commercial && guide.providers.length > 2;
  const matrix = guide.matrix.filter(row => row.cells.some(cell => cell.text.trim()));
  const comparisonAttributes = matrix.map((row, index) => ({ id: String(index), label: row.label }));
  const sections = [
    ...(commercial ? [
      { id: 'at-a-glance', title: 'Comparison table' },
      ...(commercial.commercial.scorecard?.length ? [{ id: 'scorecard', title: 'Category scorecard' }] : []),
      { id: 'quick-answer', title: 'Quick verdict' },
      { id: 'pros-and-cons', title: 'Pros and cons' },
      { id: 'pricing', title: 'Pricing' },
      ...(commercial.commercial.paymentFees?.comparisonRows.length ? [{ id: 'payment-processing', title: 'Payment processing' }] : []),
      { id: 'features', title: 'Features' },
    ] : [{ id: 'quick-answer', title: 'Quick answer' }, { id: 'at-a-glance', title: 'At a glance' }]),
    ...(hasProductSelector ? [{ id: 'compare-products', title: 'Compare side by side' }] : []),
    ...(commercial ? guide.sections.filter(section => section.navigationLabel).map(section => ({ id: section.id, title: section.navigationLabel! }))
      : guide.sections.length ? [{ id: guide.sections[0].id, title: 'Detailed comparison' }] : []),
    ...(commercial ? [
      ...(commercial.commercial.evidence?.some(image => !image.sectionId) ? [{ id: 'evidence', title: 'Product screenshots' }] : []),
      ...(commercial.commercial.selector ? [{ id: 'recommendation', title: 'Find your fit' }] : []),
    ] : []),
    { id: 'methodology', title: 'Methodology and sources' },
    { id: 'faq', title: 'FAQs' },
    { id: 'verdict', title: 'Final verdict' },
  ];
  const nav = <ul>{sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ul>;
  const renderCell = (cell: ComparisonCell, key: string) => {
    if (!cell.text.trim()) return null;
    const icon = cell.state && { included: Check, 'not-included': CircleMinus, 'higher-plan': Layers, conditional: undefined }[cell.state];
    const Icon = commercial ? icon : undefined;
    return <Fragment key={key}>
      {Icon && <Icon className={styles.featureMarker} size={17} aria-hidden="true" />}
      {cell.text}<References ids={cell.sources} guide={guide} />
    </Fragment>;
  };
  const paragraphs = (items: EditorialParagraph[]) => items.map(item => <Paragraph key={item.text} item={item} guide={guide} />);

  return <article className={commercial ? `container-site ${styles.page} ${styles.premium}` : styles.page} aria-labelledby="financial-comparison-title">
    <ArticleSchema title={guide.title} description={guide.description} path={`/${guide.slug}/`} category={{ label: category.name, href: `/${category.slug}/` }} editorial={editorial} image={guide.socialImage?.url} />
    <header className={styles.hero}>
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={14} aria-hidden="true" /><Link href={`/${category.slug}/`}>{category.name}</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{comparisonName}</span></nav>
      <p className={styles.eyebrow}>{guide.categoryLabel ?? 'Financial platform comparison'}</p>
      <h1 id="financial-comparison-title">{guide.title}</h1>
      {!commercial && <p className={styles.intro}>{guide.description}</p>}
      <EditorialInformation {...editorial} />
      {!commercial && <div className={styles.byline}>
        <span>{Math.ceil(words / 220)} min read</span>
        {guide.status === 'draft' && <span className={styles.draft}>Editorial preview</span>}
      </div>}
    </header>
    {affiliate && <p className={styles.notice}>MicroFinancePost may earn a commission through affiliate links on this page.</p>}
    {(guide.economicNotice ?? rateNotice) && <p className={styles.notice}>{guide.economicNotice ?? rateNotice}</p>}
    <p className={styles.intro}>{guide.intro}</p>
    {!commercial && guide.introDetails?.map(item => <Paragraph item={item} guide={guide} key={item.text} />)}
    {commercial
      ? <ProductComparisonTable guide={commercial} products={products} />
      : <div className={styles.providerGrid} data-count={guide.providers.length}>{guide.providers.map(provider => <ProviderComparisonCard key={provider.id} provider={provider} guide={guide} />)}</div>}
    <div className={styles.layout}>
      <div className={styles.body}>
        <details className={styles.mobileToc}><summary>On this page</summary><nav aria-label="Table of contents">{nav}</nav></details>
        {commercial?.commercial.scorecard?.length ? <ComparisonScorecard items={commercial.commercial.scorecard} products={products} /> : null}
        <section id="quick-answer" className={styles.quick}>
          <h2>{commercial ? 'Which should you choose?' : `${comparisonName}: The Quick Answer`}</h2>
          {commercial && <QuickVerdict products={products} />}
          {paragraphs(guide.quickAnswer)}
        </section>
        {commercial && <ProsConsComparison products={products} slug={guide.slug} />}
        {commercial && <>
          <PricingComparison guide={commercial} products={products} />
          <PaymentFeeComparison guide={commercial} products={products} />
        </>}
        <section id={commercial ? 'features' : 'at-a-glance'}><h2>{commercial ? 'Features compared' : `${comparisonName} at a Glance`}</h2>
          {commercial && <p className={styles.featureScrollCue}>Scroll horizontally to see all product features.</p>}
          <FinancialComparisonMatrix names={names} rows={matrix.map(row => ({ label: row.label, equivalent: row.equivalent, cells: row.cells.map((cell, index) => renderCell(cell, names[index])) }))} />
          {guide.matrixNote && <Paragraph item={guide.matrixNote} guide={guide} />}
        </section>
        {hasProductSelector && <CommercialProductComparison attributes={comparisonAttributes} products={guide.providers.map((provider, productIndex) => ({
          id: provider.id,
          name: provider.name,
          facts: Object.fromEntries(matrix.map((row, index) => {
            const cell = row.cells[productIndex];
            const source = cell?.sources?.map(id => guide.sources[id]).find(entry => entry);
            return [String(index), cell?.text.trim() ? {
              value: cell.text,
              source: source?.url,
              conditions: source?.qualifications,
              reportedOn: source?.verifiedOn ?? source?.researchedOn,
            } : undefined];
          })),
        }))} />}
        {!commercial && guide.useCases.length > 0 && <section id="best-fit"><h2>Best Fit by Reader Priority</h2><UseCaseComparison guide={guide} /></section>}
        {guide.sections.map(section => <section key={section.id} id={section.id}>
          <h2>{section.title}</h2>
          {paragraphs(section.paragraphs)}
          {section.markdown && <Markdown skipHtml>{section.markdown}</Markdown>}
          {section.blocks?.map(block => {
            if ('markdown' in block) return <Markdown key={block.markdown} skipHtml>{block.markdown}</Markdown>;
            if ('estimator' in block) return <ScenarioComparisonCalculator key={block.estimator.title} config={block.estimator} />;
            return <EditorialTable key={block.caption} table={block} />;
          })}
          {section.tables?.map(table => <EditorialTable key={table.caption} table={table} />)}
          {section.prosCons && <div className={styles.prosCons}>
            {([['Advantages', section.prosCons.benefits], ['Limitations', section.prosCons.limitations]] as const).map(([label, list]) => <div key={label}><h3>{label}</h3><ul>{list.map(item => <li key={item}>{item}</li>)}</ul></div>)}
          </div>}
          {section.module === 'savings' && cash && <SavingsComparisonCalculator providers={cash} membership={membership} />}
          {section.module === 'membership' && cash && membership && <MembershipBreakEvenCalculator providers={cash} membership={membership} />}
          {section.module === 'fees' && fee && <InvestmentFeeComparison providers={fee} />}
          {section.module === 'contracts' && guide.tradingContracts && <TradingContractFeeComparison config={guide.tradingContracts} />}
          {section.module === 'ira-match' && guide.retirementMatch && <RetirementMatchComparison config={guide.retirementMatch} />}
          {section.module === 'business-cost' && guide.businessCost && <BusinessSoftwareCostComparison providers={guide.businessCost} />}
          {section.module === 'estimate' && section.estimator && <ScenarioComparisonCalculator config={section.estimator} />}
          {section.afterModuleMarkdown && <Markdown skipHtml>{section.afterModuleMarkdown}</Markdown>}
          {commercial && <ProductEvidenceGallery products={products} images={commercial.commercial.evidence} sectionId={section.id} />}
          {section.providerLinks && <div className={styles.verdictLinks}>{section.providerLinks.map(link =>
            <a key={link.source} href={guide.sources[link.source].url} className={styles.inlineLink}>{link.label}<ArrowUpRight size={16} aria-hidden="true" /></a>)}</div>}
        </section>)}
        {commercial && <>
          <ProductEvidenceGallery products={products} images={commercial.commercial.evidence} />
          {guide.useCases.length > 0 && <section id="best-fit"><h2>Best fit by business type</h2><UseCaseComparison guide={guide} /></section>}
          {commercial.commercial.selector && <RecommendationSelector config={commercial.commercial.selector} products={products.map(({ destination }) => destination)} slug={guide.slug} />}
        </>}
        <section id="methodology"><h2>Research methodology and sources</h2>
          {commercial?.commercial.research.firsthandTesting && <p>{commercial.commercial.research.firsthandTesting}</p>}
          <CommercialMethodology method={{
            category: comparisonMethodCategory(category.slug), products: names,
            criteria: matrix.length ? matrix.map(row => row.label).join(', ') + '.' : undefined,
            evaluation: commercial?.commercial.research.evaluation ?? 'The comparison uses the cited product information and the scenarios described in the guide. Calculator outputs depend on the inputs shown.',
            recommendations: 'The guide identifies the better fit by comparing the trade-offs for the reader priorities and scenarios it discusses.',
            limitations: commercial?.commercial.research.limitations ?? guide.economicNotice ?? rateNotice ?? 'Features, pricing and eligibility can change. Review the date and conditions recorded for each source.',
            affiliate, verifiedOn: guide.reviewedOn,
            sources: Object.values(guide.sources).map(entry => ({
              organization: entry.provider, title: entry.title, url: entry.url,
              claim: `${entry.product} · ${entry.claim}`, conditions: entry.qualifications,
              accessedOn: entry.accessedOn, verifiedOn: entry.verifiedOn, researchDate: entry.researchedOn,
              effectiveOn: entry.effectiveOn,
            })),
          }} />
        </section>
        <section id="faq"><h2>Frequently Asked Questions</h2>
          {guide.faqs.map(faq => <details className={styles.faq} key={faq.question}><summary>{faq.question}</summary><Paragraph item={faq.answer} guide={guide} /></details>)}
        </section>
        <section id="verdict" className={styles.final}><h2>{guide.verdictTitle ?? 'Final Verdict'}</h2>
          {paragraphs(guide.verdict)}
          {commercial
            ? <FinalComparisonCTA products={products} slug={guide.slug} />
            : <div className={styles.verdictLinks}>{guide.providers.map(provider => <ProviderLink key={provider.id} provider={provider} compact />)}</div>}
          <h3>Related comparisons and calculators</h3>
          <RelatedComparisons guide={guide} />
        </section>
      </div>
      <aside className={styles.toc}><nav aria-label="Table of contents"><p>On this page</p>{nav}</nav></aside>
    </div>
  </article>;
}
