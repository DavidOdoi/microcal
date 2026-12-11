import Image from 'next/image';
import Link from 'next/link';
import { Check, Minus } from 'lucide-react';
import { EditorialDate } from '@/components/site/EditorialInformation';
import { price, pricingTiers, type CommercialCell, type CommercialProvider, type EvidenceImage } from '@/lib/commercial-comparison';
import type { FinancialComparison, ProviderProfile } from '@/lib/financial-comparison';
import { CommercialProviderLink, type ComparisonDestination } from './CommercialProviderLink';
import styles from './CommercialComparison.module.css';

export type CommercialGuide = FinancialComparison & { commercial: NonNullable<FinancialComparison['commercial']> };
export type DisplayProduct = { profile: ProviderProfile; content: CommercialProvider; destination: ComparisonDestination };

export function displayComparisonProducts({ providers, commercial }: CommercialGuide): DisplayProduct[] {
  return providers.map((profile, index) => ({
    profile,
    content: commercial.providers.find(product => product.id === profile.id)!,
    destination: { id: profile.id, name: profile.name, href: profile.affiliateUrl ?? profile.website, affiliate: Boolean(profile.affiliateUrl), position: index + 1 },
  }));
}

function ProductName({ profile }: { profile: ProviderProfile }) {
  return <>
    {profile.logo && <Image className={styles.logo} {...profile.logo} alt={`${profile.name} logo`} />}
    <span className={styles.productName}>{profile.name}</span>
  </>;
}

function MetricValue({ metric, sources }: { metric?: CommercialCell; sources: FinancialComparison['sources'] }) {
  if (!metric?.value) return null;
  return <>
    <strong className={styles.metricValue}>{metric.value}</strong>
    {metric.note && <span>{metric.note}</span>}
    {metric.source && <a className={styles.source} href={sources[metric.source].url} aria-label={sources[metric.source].title}>Source</a>}
  </>;
}

export function ProductComparisonTable({ guide, products }: { guide: CommercialGuide; products: DisplayProduct[] }) {
  const { commercial, sources, slug } = guide;
  const selectedPlans = pricingTiers.slice(0, 2).map(({ id, label }) => ({
    id, label: id === 'entry' ? 'Starting monthly subscription' : 'Automation subscription',
    cells: products.map(({ content }) => {
      const plan = content.pricing[id];
      return plan && { value: price(plan.monthlyCents), note: `${plan.name} · per month`, source: plan.source };
    }),
  }));
  const metricRows = [...selectedPlans, ...commercial.metrics.map(metric => ({
    ...metric, cells: products.map(({ content }) => content.featureMetrics[metric.id]),
  }))].filter(row => row.cells.some(cell => cell?.value));
  const wide = products.length === 3;

  return <section id="at-a-glance" className={styles.overview} aria-labelledby="comparison-summary">
    <h2 id="comparison-summary">Compare {guide.comparisonName ?? products.map(({ profile }) => profile.name).join(' and ')}</h2>
    {wide && <p className={styles.scrollCue}>Scroll horizontally to compare all three products.</p>}
    <div className={styles.scroller} role="region" aria-labelledby="comparison-summary" tabIndex={0}>
      <table className={styles.overviewTable} data-wide={wide}>
        <caption className={styles.srOnly}>Product features and pricing at a glance</caption>
        <thead>
          <tr>{products.map(({ profile, content }) => <th id={`overview-${profile.id}`} scope="col" key={profile.id}>
            <ProductName profile={profile} />
            <span className={styles.bestFor}>{content.bestFor}</span>
            {content.reviewHref && <Link className={styles.reviewLink} href={content.reviewHref}>Read the {profile.name} review</Link>}
            {content.rating && <Link className={styles.reviewLink} href={content.rating.methodologyHref}>
              {content.rating.score}/{content.rating.maximum} editorial rating · methodology
            </Link>}
          </th>)}</tr>
        </thead>
        <tbody className={styles.ctaRow}><tr>{products.map(({ destination }) => <td key={destination.id} headers={`overview-${destination.id}`}>
          <CommercialProviderLink product={destination} placement="table" slug={slug} />
        </td>)}</tr></tbody>
        {metricRows.map(({ id, label, cells }) => <tbody className={styles.metric} key={id}>
          <tr><th id={`metric-${id}`} scope="rowgroup" colSpan={products.length}>{label}</th></tr>
          <tr>{cells.map((cell, index) => <td key={products[index].profile.id} headers={`metric-${id} overview-${products[index].profile.id}`}>
            <MetricValue metric={cell} sources={sources} />
          </td>)}</tr>
        </tbody>)}
      </table>
    </div>
    <p className={styles.disclaimer}>
      {commercial.research.researchedOn && <>Research dated <EditorialDate date={commercial.research.researchedOn} />. </>}
      {commercial.pricingNote}
    </p>
  </section>;
}

export function QuickVerdict({ products }: { products: DisplayProduct[] }) {
  return <div className={styles.decisionGrid}>{products.map(({ profile, content }) => <div key={profile.id}>
    <h3>Choose {profile.name} if</h3>
    <ul>{content.decision.map(reason => <li key={reason}>{reason}</li>)}</ul>
  </div>)}</div>;
}

export function PricingComparison({ guide, products }: { guide: CommercialGuide; products: DisplayProduct[] }) {
  const tiers = pricingTiers.filter(({ id }) => products.some(({ content }) => content.pricing[id]));
  const barGroups = tiers.filter(({ id }) => id !== 'advanced');
  const max = Math.max(1, ...barGroups.flatMap(({ id }) => products.map(({ content }) => (content.pricing[id]?.monthlyCents ?? 0) * 12)));
  const [left, right] = products.map(({ content }) => content.pricing.automation);
  const annualAutomationDifference = products.length === 2 && left && right
    ? Math.abs(left.monthlyCents - right.monthlyCents) * 12
    : 0;
  return <section id="pricing" className={styles.pricing}>
    <h2>Pricing comparison</h2>
    <p>Compare the plan that supports the work you need to do. A cheaper plan can cost more in practice if it leaves you paying for separate tools.</p>
    <p className={styles.scrollCue}>Scroll horizontally to see all plan prices.</p>
    <div className={styles.scroller} role="region" aria-label="Scrollable subscription prices" tabIndex={0}>
      <table className={styles.pricingTable}>
        <caption>Standard subscription prices</caption>
        <thead><tr><th scope="col">Plan</th>{products.map(({ profile }) => <th scope="col" key={profile.id}>{profile.name}</th>)}</tr></thead>
        <tbody>{tiers.map(({ id, label }) => <tr key={id}>
          <th scope="row">{label}</th>
          {products.map(({ profile, content }) => {
            const plan = content.pricing[id];
            return <td key={profile.id}>{plan && <>
              <strong>{plan.name}</strong>
              <span>{price(plan.monthlyCents)} per month</span>
              {plan.annualCents !== undefined && <span>{price(plan.annualCents)} billed annually</span>}
              {plan.conditions && <span>{plan.conditions}</span>}
              {plan.promotion && <span>{plan.promotion.display}. {plan.promotion.terms} <a href={guide.sources[plan.promotion.source].url}>Promotion details</a></span>}
              <a className={styles.source} href={guide.sources[plan.source].url}>Plan details</a>
            </>}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    {guide.commercial.pricingNotes?.map(note => <p key={note}>{note}</p>)}
    <figure className={styles.costChart}>
      <figcaption>Annual cost with 12 monthly payments</figcaption>
      {barGroups.map(({ id, label }) => <div key={id}>
        <h3>{label}</h3>
        <ul role="list">{products.flatMap(({ profile, content }, index) => {
          const plan = content.pricing[id];
          if (!plan) return [];
          const total = plan.monthlyCents * 12;
          return [<li key={profile.id}>
            <span>{profile.name}</span><strong>{price(total)}</strong>
            <span className={styles.barTrack} aria-hidden="true"><span data-position={index} style={{ width: `${total / max * 100}%` }} /></span>
          </li>];
        })}</ul>
      </div>)}
      {annualAutomationDifference > 0 && <p>The automation plans are {price(annualAutomationDifference)} apart over 12 monthly payments.</p>}
    </figure>
  </section>;
}

export function ProductEvidenceGallery({ images = [], products }: { images?: EvidenceImage[]; products: DisplayProduct[] }) {
  if (!images.length) return null;
  return <section id="evidence">
    <h2>Product screenshots</h2>
    <div className={styles.evidenceGrid}>{images.map(image => {
      const name = products.find(product => product.profile.id === image.providerId)?.profile.name;
      const screenshot = <Image src={image.src} width={image.width} height={image.height} alt={image.alt} />;
      return <figure key={image.src}>
        <figcaption><strong>{name}</strong><br />{image.caption}</figcaption>
        {image.enlarge ? <a href={image.src} aria-label={`Open full-size ${name} screenshot`}>{screenshot}</a> : screenshot}
        <p>{image.kind === 'marketing' ? 'Official marketing screenshot' : 'Screenshot from editorial testing'} · <EditorialDate date={image.capturedOn} /></p>
        <p><strong>Scenario</strong> {image.scenario}</p>
        <p><strong>Observation</strong> {image.observation}</p>
      </figure>;
    })}</div>
  </section>;
}

export function ProsConsComparison({ products }: { products: DisplayProduct[] }) {
  return <section id="pros-and-cons">
    <h2>Pros and cons</h2>
    <div className={styles.decisionGrid}>{products.map(({ profile, content }) => <div key={profile.id} id={`${profile.id}-details`}>
      <h3>{profile.name}</h3>
      {([['Pros', content.benefits, Check], ['Cons', content.drawbacks, Minus]] as const).map(([label, items, Icon]) => items.length > 0 &&
        <div key={label} className={styles.tradeoffs} data-type={label}>
          <h4>{label}</h4>
          <ul>{items.map(item => <li key={item}><Icon size={17} aria-hidden="true" /><span>{item}</span></li>)}</ul>
        </div>,
      )}
    </div>)}</div>
  </section>;
}

export function FinalComparisonCTA({ products, slug }: { products: DisplayProduct[]; slug: string }) {
  return <div className={styles.finalGrid}>{products.map(({ profile, content, destination }) => <div key={profile.id}>
    <h3><ProductName profile={profile} /></h3>
    <p>{content.bestFor}</p>
    <p><strong>{price(content.pricing.entry.monthlyCents)}</strong> per month on {content.pricing.entry.name}</p>
    <CommercialProviderLink product={destination} slug={slug} placement="verdict" />
  </div>)}</div>;
}
