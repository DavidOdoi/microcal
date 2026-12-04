import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Calculator } from 'lucide-react';
import { calculatorPath } from '@/lib/calculator-path';
import { calculateHouseholdBudget, calculateRetirementBudget, expenseFields, householdExpenseFields } from '@/lib/retirement-budget';
import { formatGuideFigure, guideCurrency } from '@/lib/retirement-destinations';
import type { EditorialSection, GuideFigure, GuideImage, RetirementDestination, RetirementGuide as RetirementGuideData } from '@/lib/retirement-guide-types';
import { publishedRetirementGuides, retirementGuidePath } from '@/lib/retirement-guides';
import type { RelocationGuide } from '@/lib/relocation-guide-types';
import { relocationDirectoryPath, relocationGuidePath, visibleRelocationGuides } from '@/lib/relocation-guides';
import { getCalculator } from '@/lib/site-data';
import { DestinationComparison } from './DestinationComparison';
import { RetirementBudgetCalculator } from './RetirementBudgetCalculator';
import { LoadBudgetPreset, RetirementBudgetPresets } from './RetirementBudgetPresets';
import { RetirementGuideNavigation, RetirementShare } from './RetirementGuideNavigation';
import './retirement-guide.css';

type Guide = RetirementGuideData | RelocationGuide;

const root = 'https://microfinancepost.com';
const guidePath = (guide: Guide) => guide.kind === 'relocation' ? relocationGuidePath(guide) : retirementGuidePath(guide);
const guideTopic = (guide: Guide) => guide.kind === 'relocation'
  ? { label: 'Relocation and Cost of Living', path: relocationDirectoryPath, others: visibleRelocationGuides }
  : { label: 'Retirement Planning', path: '/retirement/', others: publishedRetirementGuides };
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export function retirementMetadata(guide: Guide): Metadata {
  const { seoTitle: title, description, hero } = guide;
  if (guide.status === 'draft') return { title: `Preview | ${title}`, description, robots: { index: false, follow: false } };
  const url = root + guidePath(guide);
  return {
    title, description, alternates: { canonical: url },
    ...(guide.kind === 'relocation' && { twitter: { title, description, card: hero ? 'summary_large_image' : 'summary', ...(hero && { images: [{ url: hero.src, alt: hero.alt }] }) } }),
    openGraph: {
      title, description, url, type: 'article', publishedTime: guide.editorial.publishedOn,
      ...(guide.editorial.verifiedOn && { modifiedTime: guide.editorial.verifiedOn > guide.editorial.publishedOn ? guide.editorial.verifiedOn : guide.editorial.publishedOn }),
      authors: [guide.editorial.author],
      ...(hero && { images: [{ url: hero.src, width: hero.width, height: hero.height, alt: hero.alt }] }),
    },
  };
}

function sectionLinks(guide: Guide) {
  const relocation = guide.kind === 'relocation';
  return [
    ...(guide.figures.some(item => item.figure || item.text) ? [['at-a-glance', 'At a glance'] as const] : []),
    ...(guide.highlights.length > 0 ? [['quick-answer', 'Quick answer'] as const] : []),
    ...(guide.showDestinationComparison !== false ? [['compare', 'Compare destinations'] as const] : []),
    ['affordability', 'Budget calculator'],
    ['destinations', 'Destination profiles'], ['cost', 'Cost scenarios'], ['taxes', relocation ? 'State and local taxes' : 'Retirement taxes'],
    ['healthcare', relocation ? 'Employment, education and healthcare' : 'Healthcare'], ['tradeoffs', 'Pros and cons'], ['methodology', 'Methodology'],
    ['related-tools', 'Related calculators'],
    ...(relocation || guideTopic(guide).others.some(other => other.slug !== guide.slug) ? [['related-guides', 'Other state guides'] as const] : []),
    ['faq', 'Common questions'],
    ...(guide.showSourcesSection !== false ? [['sources', 'Sources'] as const] : []),
  ] as const;
}

function sourceLinks(ids: string[], guide: Guide) {
  const sources = ids.flatMap(id => guide.sources.find(source => source.id === id) ?? []);
  if (sources.length === 0) return null;
  return <p className="retirement-caption">{sources.map((source, index) => <span key={source.id}>
    {index > 0 && ' · '}<a href={source.url}>{source.title}</a>{source.period && ` (${source.period})`}
  </span>)}</p>;
}

function GuidePhoto({ image, hero, sizes }: { image: GuideImage; hero?: boolean; sizes?: string }) {
  return <figure className={`retirement-photo${image.kind === "map" ? " retirement-photo-map" : ""}${hero ? " retirement-hero-photo" : ""}`}>
    <Image src={image.src} alt={image.alt} width={image.width} height={image.height} priority={hero}
      sizes={sizes ?? (hero ? '(max-width: 850px) 100vw, 620px' : '(max-width: 700px) 100vw, 450px')} />
    <figcaption>
      <a href={image.sourceUrl}>{image.title ? `“${image.title}” by ${image.creator}` : image.creator}</a>
      {' · '}<a href={image.licenseUrl}>{image.license}</a>
      {image.modifications && ` · ${image.modifications}`}
    </figcaption>
  </figure>;
}

function GuideFigureValue({ figure, guide }: { figure?: GuideFigure; guide: Guide }) {
  return <>
    <strong className="retirement-stat-value">{formatGuideFigure(figure)}</strong>
    {figure && <><span>{figure.geography} · {figure.period}</span>{figure.assumptions && <span>{figure.assumptions}</span>}{sourceLinks([figure.source], guide)}</>}
  </>;
}

function ReadSections({ sections, guide }: { sections: EditorialSection[]; guide: Guide }) {
  return sections.map(section => <div className="retirement-subsection" key={section.title}>
    <h3>{section.title}</h3>
    {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {sourceLinks(section.sources, guide)}
  </div>);
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className="retirement-section" aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`}>{title}</h2>
    {children}
  </section>;
}

function relatedTool(slug: string, label?: string) {
  const tool = getCalculator(slug);
  if (!tool || tool.status !== 'live') return null;
  return <Link href={calculatorPath(tool)}>{label ?? tool.name}</Link>;
}

function Tradeoffs({ advantages, drawbacks, heading: Heading = 'h4' }: { advantages: string[]; drawbacks: string[]; heading?: 'h3' | 'h4' }) {
  if (!advantages.length && !drawbacks.length) return null;
  return <div className="retirement-tradeoffs">
    {advantages.length > 0 && <div><Heading>Advantages</Heading><ul>{advantages.map(item => <li key={item}>{item}</li>)}</ul></div>}
    {drawbacks.length > 0 && <div><Heading>Drawbacks</Heading><ul>{drawbacks.map(item => <li key={item}>{item}</li>)}</ul></div>}
  </div>;
}

const destinationFigures = [
  ['home', 'Median home value'], ['rent', 'Median gross rent'], ['propertyTax', 'Property taxes'],
  ['seniorShare', 'Population age 65+'], ['budget', 'Monthly budget'],
  ['householdIncome', 'Median household income'], ['commute', 'Mean commute time'], ['population', 'Population'],
] as const;

function DestinationProfile({ destination, rank, guide }: { destination: RetirementDestination; rank: number; guide: Guide }) {
  const stateMortgage = guide.tools.find(slug => slug !== 'mortgage-calculator' && slug.endsWith('-mortgage-calculator'));
  const mortgage = relatedTool(stateMortgage ?? 'mortgage-calculator', stateMortgage ? `Estimate a mortgage payment in ${guide.state}` : 'Estimate a mortgage payment')
    ?? (guide.kind === 'relocation' && relatedTool('mortgage-calculator', 'Estimate a mortgage payment'));
  const fullWidthPhoto = destination.image && (guide.kind === 'relocation' || guide.destinationPhotoLayout === 'full-width');
  const photoClass = fullWidthPhoto ? ' retirement-destination-full-photo' : destination.image ? ' retirement-destination-with-image' : '';
  const title = <h3>{(guide.selection === 'ranked' || guide.kind === 'relocation') && `${rank}. `}{destination.name}</h3>;
  return <section id={destination.id} className={`retirement-destination${photoClass}`}>
    {fullWidthPhoto && title}
    {destination.image && <GuidePhoto image={destination.image} sizes={fullWidthPhoto ? '(max-width: 960px) 100vw, 960px' : undefined} />}
    <div className="retirement-destination-content">
      <p className="retirement-label">{guide.state} · {destination.geography}{destination.distinction && ` · ${destination.distinction}`}</p>
      {!fullWidthPhoto && title}
      <p>{destination.summary}</p>
      {destination.additionalOverview?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      <p className="retirement-suitability"><strong>{guide.selection === 'shortlist' ? 'Consider for' : 'Best suited for'}</strong> {destination.bestFor}</p>
      {Object.keys(destination.figures).length > 0 && <dl className="retirement-stat-grid retirement-profile-grid">
        {destinationFigures.filter(([key]) => destination.figures[key]).map(([key, label]) => <div key={key}><dt>{label}</dt><dd><GuideFigureValue figure={destination.figures[key]} guide={guide} /></dd></div>)}
      </dl>}
      <div className="retirement-profile-sections">
        {destination.profile.map(section => <div key={section.title}>
          <h4>{section.title}</h4>{section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {sourceLinks(section.sources, guide)}
        </div>)}
      </div>
      <Tradeoffs advantages={destination.advantages} drawbacks={destination.drawbacks} />
      {sourceLinks(destination.sources, guide)}
      {mortgage && <div className="retirement-housing-action"><Calculator size={20} aria-hidden="true" /><span>{mortgage}</span></div>}
    </div>
  </section>;
}

function BudgetComparison({ guide }: { guide: Guide }) {
  const relocation = guide.kind === 'relocation';
  const fields = relocation ? householdExpenseFields : expenseFields;
  const budgets = guide.budgets.map(scenario => {
    const housingStatus = scenario.housingStatus;
    const expenses = { childcare: 0, debtPayments: 0, ...scenario.expenses };
    const totals = relocation
      ? calculateHouseholdBudget({ ...expenses, housingStatus, monthlyIncome: 0 })
      : calculateRetirementBudget({ ...expenses, housingStatus, socialSecurity: 0, pension: 0, withdrawals: 0, otherIncome: 0 });
    return { scenario, totals, expenses };
  });
  const largest = Math.max(1, ...budgets.map(item => item.totals.monthlyExpenses));
  return <div className="retirement-budget-comparison">{budgets.map(({ scenario, totals, expenses }) => (
    <section key={scenario.id}>
      <h3>{scenario.label}</h3>
      <p className="retirement-scenario-total">{guideCurrency.format(totals.monthlyExpenses)} <span>per month</span></p>
      <span className="retirement-expense-track" aria-hidden="true"><span style={{ width: `${totals.monthlyExpenses / largest * 100}%` }} /></span>
      <p>{guideCurrency.format(totals.annualExpenses)} per year</p>
      <LoadBudgetPreset id={scenario.id} label={scenario.label} />
      <details><summary>View expenses</summary>
        <dl>{fields.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{guideCurrency.format(expenses[key])}</dd></div>)}</dl>
      </details>
    </section>
  ))}</div>;
}

function GuideSchema({ guide }: { guide: Guide }) {
  if (guide.status !== 'published') return null;
  const url = root + guidePath(guide);
  const { author, authorType, authorPath, publishedOn, verifiedOn } = guide.editorial;
  const topic = guideTopic(guide);
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', headline: guide.title, description: guide.description, mainEntityOfPage: url, datePublished: publishedOn,
        ...(verifiedOn && { dateModified: verifiedOn > publishedOn ? verifiedOn : publishedOn }), author: { '@type': authorType ?? 'Person', name: author, ...(authorPath && { url: new URL(authorPath, root).href }) },
        publisher: { '@type': 'Organization', name: 'MicroFinancePost', url: root },
        ...(guide.hero && { image: new URL(guide.hero.src, root).href }) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: root + '/' },
        { '@type': 'ListItem', position: 2, name: topic.label, item: root + topic.path },
        { '@type': 'ListItem', position: 3, name: guide.state, item: url },
      ] },
      { '@type': 'ItemList', name: `${guide.kind === 'relocation' ? 'Places to live' : 'Retirement destinations'} in ${guide.state}`, numberOfItems: guide.destinations.length,
        itemListOrder: guide.selection === 'ranked' ? 'https://schema.org/ItemListOrderAscending' : 'https://schema.org/ItemListUnordered',
        itemListElement: guide.destinations.map((place, index) => ({ '@type': 'ListItem', position: index + 1, name: place.name, url: `${url}#${place.id}` })) },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />;
}

export function RetirementGuide({ guide }: { guide: Guide }) {
  const draft = guide.status === 'draft';
  const relocation = guide.kind === 'relocation';
  const topic = guideTopic(guide);
  const monochrome = relocation || guide.colorScheme === 'monochrome';
  const showComparison = guide.showDestinationComparison !== false;
  const otherGuides = topic.others.filter(item => item.slug !== guide.slug);
  const figures = guide.figures.filter(item => item.figure || item.text);
  const paycheck = guide.tools.find(slug => slug !== 'paycheck-calculator' && slug.endsWith('-paycheck-calculator'));
  const stateMortgage = guide.tools.find(slug => slug !== 'mortgage-calculator' && slug.endsWith('-mortgage-calculator'));
  const stateRetirementGuide = relocation ? publishedRetirementGuides.find(item => item.state === guide.state) : undefined;
  const words = [
    ...guide.intro, ...guide.destinations.flatMap(place => [place.summary, ...(place.additionalOverview ?? []), ...place.profile.flatMap(section => section.paragraphs), ...place.advantages, ...place.drawbacks]),
    ...guide.tax.flatMap(section => section.paragraphs), ...guide.healthcare.flatMap(section => section.paragraphs),
    ...guide.advantages, ...guide.drawbacks, ...guide.methodology.paragraphs, ...guide.faqs.map(faq => faq.answer),
  ].join(' ').trim().split(/\s+/).length;

  return <article className={`retirement-guide container-site${monochrome ? ' retirement-guide-monochrome' : ''}${relocation || guide.uniformBodyText ? ' retirement-guide-uniform-text' : ''}`}>
    <GuideSchema guide={guide} />
    <header className="retirement-editorial">
      <nav aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href={topic.path}>{topic.label}</Link><span aria-hidden="true">/</span><span aria-current="page">{guide.state}</span></nav>
      <div className={`retirement-hero-layout${guide.hero ? " retirement-hero-has-photo" : ""}`}>
      <div className="retirement-editorial-copy">
        <p className="retirement-label">{relocation ? topic.label : 'Retirement planning'}</p>
        <h1>{guide.title}</h1>
        <p className="retirement-deck">{guide.description}</p>
        {draft ? <p className="retirement-preview">Editorial preview · Destinations are unranked. Source research and image licensing are pending.</p> :
          <div className="retirement-byline">
            <p>By {guide.editorial.authorPath ? <Link href={guide.editorial.authorPath}>{guide.editorial.author}</Link> : guide.editorial.author}</p>
            {guide.editorial.reviewer && <p>Reviewed by {guide.editorial.reviewer.url ? <a href={guide.editorial.reviewer.url}>{guide.editorial.reviewer.name}</a> : guide.editorial.reviewer.name}, {guide.editorial.reviewer.credential}</p>}
            <p>Published <time dateTime={guide.editorial.publishedOn}>{date.format(new Date(guide.editorial.publishedOn))}</time>{guide.editorial.verifiedOn && <> · Verified <time dateTime={guide.editorial.verifiedOn}>{date.format(new Date(guide.editorial.verifiedOn))}</time></>}</p>
          </div>}
        <div className="retirement-editorial-actions"><span>{Math.max(1, Math.ceil(words / 220))} min read</span><RetirementShare title={guide.title} /></div>
        <div className="retirement-hero-actions">
          <a href={showComparison ? '#compare' : '#destinations'} className="retirement-action retirement-action-secondary">Explore destinations <ArrowRight size={18} aria-hidden="true" /></a>
          <a href="#affordability" className="retirement-action retirement-action-primary">Calculate your budget</a>
        </div>
      </div>
      {guide.hero && <GuidePhoto image={guide.hero} hero />}
      </div>
    </header>
    {figures.length > 0 && <Section id="at-a-glance" title={`${guide.state} retirement at a glance`}>
      <dl className="retirement-stat-grid">{figures.map(({ label, figure, text }) => <div key={label}><dt>{label}</dt><dd>
        {text ? <><strong className="retirement-stat-value">{text.value}</strong><span>{text.geography} · {text.period}</span>{sourceLinks([text.source], guide)}</> : <GuideFigureValue figure={figure} guide={guide} />}
      </dd></div>)}</dl>
    </Section>}
    <RetirementBudgetPresets>
    <div className="retirement-layout">
      <aside className="retirement-sidebar"><RetirementGuideNavigation sections={sectionLinks(guide)} /></aside>
      <div className="retirement-main">
        <div className="retirement-intro">{guide.intro.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
        {guide.highlights.length > 0 && <Section id="quick-answer" title={relocation ? `Quick Answer: Where Are the Best Places to Live in ${guide.state}?` : 'Where to start'}>
          {relocation && guide.quickAnswer.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <div className="retirement-highlight-grid">{guide.highlights.map(pick => {
            const place = guide.destinations.find(item => item.id === pick.destination);
            if (!place) return null;
            const image = 'image' in pick ? pick.image : relocation ? undefined : place.image;
            const titleAbovePhoto = image && (relocation || guide.destinationPhotoLayout === 'full-width');
            return <article className="retirement-highlight" key={pick.destination}>
              {titleAbovePhoto && <h3>{place.name}</h3>}
              {image && <GuidePhoto image={image} />}
              <div className="retirement-highlight-copy">
                <p className="retirement-label">{pick.label}</p>
                {!titleAbovePhoto && <h3>{place.name}</h3>}
                <p>{pick.reason}</p>
                <a className="retirement-action retirement-action-secondary" href={`#${place.id}`}>Explore {place.name}</a>
              </div>
            </article>;
          })}</div>
        </Section>}
        {showComparison && <Section id="compare" title="Compare retirement destinations">
          {guide.selection === 'shortlist' && <p>Use this shortlist to compare cities and communities by what you want to research.</p>}
          <DestinationComparison destinations={guide.destinations} ranked={guide.selection === 'ranked'} map={guide.map} />
        </Section>}
        <Section id="affordability" title={relocation ? guide.affordability.title : `Can you afford to retire in ${guide.state}?`}>
          {relocation ? <>
            {guide.affordability.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            <p>Estimate take-home pay with the {relatedTool(paycheck ?? 'paycheck-calculator') ?? relatedTool('paycheck-calculator')}. If you plan to buy, estimate your payment with the {relatedTool(stateMortgage ?? 'mortgage-calculator') ?? relatedTool('mortgage-calculator')}.</p>
            {sourceLinks(guide.affordability.sources, guide)}
          </> : <p>Compare the income you expect to receive with your monthly expenses. Replace each illustrative amount with your own estimate. For a longer view, use the {relatedTool('retirement-calculator')} or estimate your housing payment with the {relatedTool('mortgage-calculator')}.</p>}
          <RetirementBudgetCalculator scenarios={guide.budgets} household={relocation} />
        </Section>
        <Section id="destinations" title={relocation ? `Explore the Best Places to Live in ${guide.state}` : `Explore ${guide.state} retirement destinations`}>
          {guide.destinations.map((destination, index) => <DestinationProfile key={destination.id} destination={destination} rank={index + 1} guide={guide} />)}
        </Section>
        <Section id="cost" title={relocation ? guide.costNotes.title : `Cost of retiring in ${guide.state}`}>
          {relocation ? guide.costNotes.paragraphs.slice(0, 2).map(paragraph => <p key={paragraph}>{paragraph}</p>)
            : <p>These hypothetical budgets show how housing arrangements could affect monthly spending. Each total adds the expenses shown. Load a scenario into the budget calculator to edit its amounts.</p>}
          <BudgetComparison guide={guide} />
          {relocation && <>
            {guide.costNotes.paragraphs.slice(2).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            {sourceLinks(guide.costNotes.sources, guide)}
          </>}
        </Section>
        <Section id="taxes" title={relocation ? `${guide.state} State and Local Taxes` : `${guide.state} retirement taxes`}>
          <table className="retirement-tax-table">
            <caption>Use the official guidance for your tax year.</caption>
            <thead><tr><th scope="col">Topic</th><th scope="col">What to check</th></tr></thead>
            <tbody>{guide.tax.map(item => <tr key={item.title}>
              <th scope="row">{item.title}</th>
              <td>{item.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}{sourceLinks(item.sources, guide)}</td>
            </tr>)}</tbody>
          </table>
          {paycheck && !relocation && <p>Still working part time? Estimate what you’ll take home with the {relatedTool(paycheck)}.</p>}
        </Section>
        <Section id="healthcare" title={relocation ? 'Employment, education and healthcare' : 'Healthcare and retirement'}><ReadSections sections={guide.healthcare} guide={guide} /></Section>
        <Section id="tradeoffs" title={`Pros and cons of ${relocation ? 'living' : 'retiring'} in ${guide.state}`}><Tradeoffs advantages={guide.advantages} drawbacks={guide.drawbacks} heading={relocation ? 'h3' : 'h4'} />{relocation && sourceLinks(guide.tradeoffSources ?? [], guide)}</Section>
        <Section id="methodology" title={relocation ? `How We Compare the Best Places to Live in ${guide.state}` : 'How we compare retirement destinations'}>
          {guide.methodology.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {relocation && sourceLinks(guide.methodologySources ?? [], guide)}
          {guide.methodology.factors.length > 0 && <dl className="retirement-methodology">{guide.methodology.factors.map(({ label, weight }) => <div key={label}>
            <dt>{label}</dt><dd>{weight}%</dd>
          </div>)}</dl>}
        </Section>
        <Section id="related-tools" title="Related financial calculators">
          <ul className="retirement-tool-links">{guide.tools.map(slug => {
            const tool = getCalculator(slug);
            if (!tool || tool.status !== 'live') return null;
            return <li key={slug}><Link href={calculatorPath(tool)}><Calculator size={20} aria-hidden="true" />
              <span><strong>{tool.name}</strong><span>{tool.description}</span></span>
            </Link></li>;
          })}</ul>
        </Section>
        {(otherGuides.length > 0 || relocation) && <Section id="related-guides" title={relocation ? 'Other state relocation guides' : 'Compare other states'}>
          {relocation && <p>{guide.otherStatesIntro}</p>}
          <ul className="retirement-state-links">{otherGuides.map(item => <li key={item.slug}><Link href={guidePath(item)}>{item.state}</Link></li>)}</ul>
          {relocation && <p>{stateRetirementGuide ? <Link href={retirementGuidePath(stateRetirementGuide)}>{stateRetirementGuide.title}</Link> : <Link href="/retirement/">Explore retirement planning resources</Link>}</p>}
          <p><Link href={relocation ? relocationDirectoryPath : "/retirement/#retirement-guides"}>{relocation ? 'Browse all state relocation guides' : 'Browse all state retirement guides'}</Link></p>
        </Section>}
        <Section id="faq" title="Frequently asked questions">
          {guide.faqs.map(faq => <details className="retirement-faq" key={faq.question}>
            <summary>{faq.question}</summary><p>{faq.answer}</p>{sourceLinks(faq.sources, guide)}
          </details>)}
        </Section>
        {guide.showSourcesSection !== false && <Section id="sources" title="Sources and planning resources">
          <ul className="retirement-source-list">{guide.sources.map(source => <li key={source.id} id={`source-${source.id}`}>
            <strong>{source.organization}</strong><p><a href={source.url}>{source.title}</a></p>
            {(source.period || source.verifiedOn) && <p className="retirement-caption">
              {[source.period, source.verifiedOn && `Verified ${date.format(new Date(source.verifiedOn))}`].filter(Boolean).join(' · ')}
            </p>}
            <p>{source.notes}</p>
          </li>)}</ul>
          <p className="retirement-caption">This guide and calculator are for education. Check costs, tax treatment and coverage for your situation before making {relocation ? 'moving' : 'retirement'} decisions.</p>
        </Section>}
      </div>
    </div>
    </RetirementBudgetPresets>
  </article>;
}
