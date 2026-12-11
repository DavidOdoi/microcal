import { Fragment } from 'react';
import Markdown from 'react-markdown';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import { calculatorPath } from '@/lib/calculator-path';
import { getCalculator } from '@/lib/site-data';
import { comparisonDollars, type ComparisonTableData, type EditorialParagraph, type FinancialComparison, type ProviderPair, type ProviderProfile } from '@/lib/financial-comparison';
import { rateReviewStatus } from '@/lib/financial-comparison-calculations';
import { CommercialProductComparison } from './CommercialProductComparison';
import { FinancialComparisonMatrix } from './FinancialComparisonMatrix';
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
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const dollars = (value: number) => comparisonDollars.format(value).replace(/\.00$/, '');
const percent = (value: number) => `${value.toFixed(2)}%`;

export function comparisonMetadata(guide: FinancialComparison): Metadata {
  const url = `${site}/${guide.slug}/`;
  return { title: guide.seoTitle, description: guide.description, alternates: { canonical: url },
    openGraph: { title: guide.seoTitle, description: guide.description, url, type: 'article', publishedTime: guide.publishedOn },
    twitter: { card: 'summary', title: guide.seoTitle, description: guide.description },
    ...(guide.status === 'draft' && { robots: { index: false, follow: false } }),
  };
}

function References({ ids = [], guide }: { ids?: string[]; guide: FinancialComparison }) {
  if (!ids.length) return null;
  return <span className={styles.references}>{ids.map(id => {
    const entry = guide.sources[id];
    return <a key={id} href={entry.url}>{entry.title}</a>;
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

function ComparisonSchema({ guide }: { guide: FinancialComparison }) {
  const url = `${site}/${guide.slug}/`;
  const category = guide.category ?? investmentCategory;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', headline: guide.title, description: guide.description, mainEntityOfPage: url,
        author: { '@type': 'Organization', name: guide.author.name, url: site + guide.author.path },
        publisher: { '@type': 'Organization', name: 'MicroFinancePost', url: site },
        ...(guide.publishedOn && { datePublished: guide.publishedOn }),
        ...(guide.reviewedOn && { dateModified: guide.reviewedOn }) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' },
        { '@type': 'ListItem', position: 2, name: category.name, item: `${site}/${category.slug}/` },
        { '@type': 'ListItem', position: 3, name: guide.title, item: url },
      ] },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />;
}

function ComparisonSources({ guide }: { guide: FinancialComparison }) {
  return <details className={styles.sourceList}>
    <summary>Sources and verification status</summary>
    <ul>{Object.entries(guide.sources).map(([id, entry]) => <li key={id}>
      <a href={entry.url}>{entry.provider} · {entry.title}</a>
      <p>{entry.product} · {entry.claim}</p>
      <p>{entry.verifiedOn ? `Verified ${date.format(new Date(entry.verifiedOn))}` : 'Independent verification pending'}
        {entry.researchedOn && ` · Supplied research date ${date.format(new Date(entry.researchedOn))}`}
        {entry.effectiveOn && ` · Supplied effective date ${date.format(new Date(entry.effectiveOn))}`}</p>
      {entry.qualifications && <p>{entry.qualifications}</p>}
    </li>)}</ul>
  </details>;
}

function EditorialTable({ table }: { table: ComparisonTableData }) {
  const [head, ...rows] = table.rows;
  return <div className={styles.matrixScroll} role="region" tabIndex={0} aria-label={table.caption}>
    <table className={styles.table}>
      <caption>{table.caption}</caption>
      <thead><tr>{head.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.map(([label, ...values]) => <tr key={label}>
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
  const hasProductSelector = guide.providers.length > 2;
  const comparisonAttributes = guide.matrix.map((row, index) => ({ id: String(index), label: row.label }));
  const sections = [
    { id: 'quick-answer', title: 'Quick answer' },
    { id: 'at-a-glance', title: 'At a glance' },
    ...(hasProductSelector ? [{ id: 'compare-products', title: 'Compare side by side' }] : []),
    ...(guide.sections.length ? [{ id: guide.sections[0].id, title: 'Detailed comparison' }] : []),
    { id: 'methodology', title: 'Methodology and sources' },
    { id: 'faq', title: 'FAQs' },
    { id: 'verdict', title: 'Final verdict' },
  ];
  const nav = <ul>{sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ul>;
  const renderCell = (cell: EditorialParagraph, key: string) => <Fragment key={key}>{cell.text}<References ids={cell.sources} guide={guide} /></Fragment>;
  const paragraphs = (items: EditorialParagraph[]) => items.map(item => <Paragraph key={item.text} item={item} guide={guide} />);

  return <article className={styles.page} aria-labelledby="financial-comparison-title">
    <ComparisonSchema guide={guide} />
    <header className={styles.hero}>
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={14} aria-hidden="true" /><Link href={`/${category.slug}/`}>{category.name}</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{comparisonName}</span></nav>
      <p className={styles.eyebrow}>{guide.categoryLabel ?? 'Financial platform comparison'}</p>
      <h1 id="financial-comparison-title">{guide.title}</h1>
      <p className={styles.intro}>{guide.description}</p>
      <div className={styles.byline}>
        <span>By <Link href={guide.author.path}>{guide.author.name}</Link></span>
        {guide.publishedOn && <span>Published <time dateTime={guide.publishedOn}>{date.format(new Date(guide.publishedOn))}</time></span>}
        {guide.reviewedOn && <span>Verified <time dateTime={guide.reviewedOn}>{date.format(new Date(guide.reviewedOn))}</time></span>}
        {guide.reviewer && <span>Reviewed by {guide.reviewer}</span>}
        <span>{Math.ceil(words / 220)} min read</span>
        {guide.status === 'draft' && <span className={styles.draft}>Editorial preview</span>}
      </div>
      <div className={styles.editorialLinks}>
        <a href="#methodology">How we compare providers</a>
        {guide.providers.some(provider => provider.affiliateUrl) && <Link href="/terms-of-service/#third-parties">Affiliate policy</Link>}
      </div>
    </header>
    {guide.providers.some(provider => provider.affiliateUrl) && <p className={styles.notice}>MicroFinancePost may earn a commission through affiliate links on this page.</p>}
    {(guide.economicNotice ?? rateNotice) && <p className={styles.notice}>{guide.economicNotice ?? rateNotice}</p>}
    <p className={styles.intro}>{guide.intro}</p>
    {guide.introDetails?.map(item => <Paragraph item={item} guide={guide} key={item.text} />)}
    <div className={styles.providerGrid} data-count={guide.providers.length}>{guide.providers.map(provider => <ProviderComparisonCard key={provider.id} provider={provider} guide={guide} />)}</div>
    <div className={styles.layout}>
      <div className={styles.body}>
        <details className={styles.mobileToc}><summary>On this page</summary><nav aria-label="Table of contents">{nav}</nav></details>
        <section id="quick-answer" className={styles.quick}><h2>{comparisonName}: The Quick Answer</h2>{paragraphs(guide.quickAnswer)}</section>
        <section id="at-a-glance"><h2>{comparisonName} at a Glance</h2>
          <FinancialComparisonMatrix names={names} rows={guide.matrix.map(row => ({ label: row.label, equivalent: row.equivalent, cells: row.cells.map((cell, index) => renderCell(cell, names[index])) }))} />
          {guide.matrixNote && <Paragraph item={guide.matrixNote} guide={guide} />}
        </section>
        {hasProductSelector && <CommercialProductComparison attributes={comparisonAttributes} products={guide.providers.map((provider, productIndex) => ({
          id: provider.id,
          name: provider.name,
          facts: Object.fromEntries(guide.matrix.map((row, index) => {
            const cell = row.cells[productIndex];
            const source = cell?.sources?.map(id => guide.sources[id]).find(entry => entry);
            return [String(index), cell && {
              value: cell.text,
              source: source?.url,
              conditions: source?.qualifications,
              reportedOn: source?.verifiedOn ?? source?.researchedOn,
            }];
          })),
        }))} />}
        {guide.useCases.length > 0 && <section id="best-fit"><h2>Best Fit by Reader Priority</h2><UseCaseComparison guide={guide} /></section>}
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
          {section.providerLinks && <div className={styles.verdictLinks}>{section.providerLinks.map(link =>
            <a key={link.source} href={guide.sources[link.source].url} className={styles.inlineLink}>{link.label}<ArrowUpRight size={16} aria-hidden="true" /></a>)}</div>}
        </section>)}
        <section id="methodology"><h2>Research methodology and sources</h2>
          <p>We compare the available product terms, costs and eligibility that matter to the decision. The references below identify the documentation and any recorded research or verification dates.</p>
          <ComparisonSources guide={guide} />
        </section>
        <section id="faq"><h2>Frequently Asked Questions</h2>
          {guide.faqs.map(faq => <details className={styles.faq} key={faq.question}><summary>{faq.question}</summary><Paragraph item={faq.answer} guide={guide} /></details>)}
        </section>
        <section id="verdict" className={styles.final}><h2>{guide.verdictTitle ?? 'Final Verdict'}</h2>
          {paragraphs(guide.verdict)}
          <div className={styles.verdictLinks}>{guide.providers.map(provider => <ProviderLink key={provider.id} provider={provider} compact />)}</div>
          <h3>Related comparisons and calculators</h3>
          <RelatedComparisons guide={guide} />
        </section>
      </div>
      <aside className={styles.toc}><nav aria-label="Table of contents"><p>On this page</p>{nav}</nav></aside>
    </div>
  </article>;
}
