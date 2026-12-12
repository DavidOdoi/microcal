import Image from 'next/image';
import Link from 'next/link';
import { Check, Minus } from 'lucide-react';
import { EditorialDate } from '@/components/site/EditorialInformation';
import { monthlyPlanPrice, price, pricingTiers, type CategoryVerdict, type CommercialPaymentFees, type CommercialCell, type CommercialProvider, type EvidenceImage } from '@/lib/commercial-comparison';
import type { FinancialComparison, ProviderProfile } from '@/lib/financial-comparison';
import { ComparisonCostBars } from './ComparisonCostBars';
import { CommercialProviderLink, type ComparisonDestination } from './CommercialProviderLink';
import styles from './CommercialComparison.module.css';

export type CommercialGuide = FinancialComparison & { commercial: NonNullable<FinancialComparison['commercial']> };
export type DisplayProduct = { profile: ProviderProfile; content: CommercialProvider; destination: ComparisonDestination };

export function displayComparisonProducts({ providers, commercial }: CommercialGuide): DisplayProduct[] {
  return providers.map((profile, index) => {
    const content = commercial.providers.find(product => product.id === profile.id)!;
    return { profile, content, destination: { label: content.ctaLabel, id: profile.id, name: profile.name, href: profile.affiliateUrl ?? profile.website, affiliate: Boolean(profile.affiliateUrl), position: index + 1 } };
  });
}

function ProductName({ profile }: { profile: ProviderProfile }) {
  return <>
    {profile.logo && <Image className={styles.logo} {...profile.logo} alt={`${profile.name} logo`} />}
    <span className={styles.productName}>{profile.name}</span>
  </>;
}

function MetricValue({ metric, sources }: { metric?: CommercialCell; sources: CommercialGuide['sources'] }) {
  if (!metric?.value) return null;
  const href = metric.source && sources[metric.source]?.url;
  return <>
    <strong className={styles.metricValue}>{href ? <a className={styles.source} href={href}>{metric.value}</a> : metric.value}</strong>
    {metric.note && <span>{metric.note}</span>}
  </>;
}

export function ProductComparisonTable({ guide, products }: { guide: CommercialGuide; products: DisplayProduct[] }) {
  const { commercial, sources, slug } = guide;
  const selectedPlans = pricingTiers.slice(0, 2).map(({ id, label }) => ({
    id, label: id === 'entry' ? 'Starting price' : 'Automation plan',
    cells: products.map(({ content }) => {
      const plan = content.pricing[id];
      return plan && { value: (plan.monthlyCents === undefined || plan.perEmployeeCents !== undefined || plan.priceLabel ? monthlyPlanPrice(plan) : `${price(plan.monthlyCents)}/mo`), note: plan.name, source: plan.source };
    }),
  }));
  const feeMetrics = commercial.paymentFees ? [
    { id: 'annual-starter', label: 'Annual starter subscription', cells: products.map(({ content }) => {
      const plan = content.pricing.entry;
      return plan.annualCents === undefined ? undefined : { value: price(plan.annualCents), note: 'Annual billing', source: plan.source };
    }) },
    { id: 'ach', label: 'U.S. bank transfer fees', cells: products.map(({ profile }) => {
      const method = commercial.paymentFees?.fees[profile.id]?.find(fee => fee.id === 'ach');
      return method && { value: paymentRate(method), note: method.capCents === undefined ? method.conditions : `Maximum ${price(method.capCents)} per payment`, source: method.source };
    }) },
  ] : [];
  const metricRows = commercial.overview ?? [...selectedPlans, ...feeMetrics, ...commercial.metrics.map(metric => ({
    ...metric, cells: products.map(({ content }) => content.featureMetrics[metric.id]),
  }))].filter(row => row.cells.some(cell => cell?.value));
  const wide = products.length >= 3;

  return <section id="at-a-glance" className={styles.overview} aria-labelledby="comparison-summary">
    <h2 id="comparison-summary">{guide.comparisonName ?? products.map(({ profile }) => profile.name).join(' vs ')} at a glance</h2>
    {wide && <p className={styles.scrollCue}>Scroll horizontally to compare all products.</p>}
    <div className={styles.scroller} role="region" aria-labelledby="comparison-summary" tabIndex={0}>
      <table className={styles.overviewTable} data-wide={wide} data-count={products.length}>
        <caption className={styles.srOnly}>{guide.mortgageTool ? 'Mortgage options at a glance' : 'Product features and pricing at a glance'}</caption>
        <thead>
          <tr>{products.map(({ profile, content }) => <th id={`overview-${profile.id}`} scope="col" key={profile.id}>
            <ProductName profile={profile} />
            <span className={styles.bestFor}>{content.bestFor}</span>
            {content.detailId && <a className={styles.reviewLink} href={`#${content.detailId}`}>Read the {profile.name} assessment</a>}
            {content.reviewHref && <Link className={styles.reviewLink} href={content.reviewHref}>Read the {profile.name} review</Link>}
            {content.rating && <Link className={styles.reviewLink} href={content.rating.methodologyHref}>
              {content.rating.score}/{content.rating.maximum} editorial rating · methodology
            </Link>}
          </th>)}</tr>
        </thead>
        {!guide.mortgageTool && <tbody className={styles.ctaRow}><tr>{products.map(({ destination }) => <td key={destination.id} headers={`overview-${destination.id}`}>
          <CommercialProviderLink product={destination} placement="table" slug={slug} />
        </td>)}</tr></tbody>}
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
    {commercial.expandableSources && <details className={styles.researchSources}>
      <summary>Sources for payroll pricing and features</summary>
      <ul>{Object.entries(sources).map(([id, entry]) => <li key={id}><a className={styles.source} href={entry.url}>{entry.title}</a></li>)}</ul>
    </details>}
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
  const namedTiers = guide.commercial.accountingCalculator || guide.commercial.workforceCalculator
    ? tiers.map((tier, index) => ({ ...tier, label: ['First option', 'Second option', 'Third option'][index] }))
    : tiers;
  const barGroups = tiers.filter(({ id }) => id !== 'advanced');
  const max = Math.max(1, ...barGroups.flatMap(({ id }) => products.map(({ content }) => (content.pricing[id]?.monthlyCents ?? 0) * 12)));
  const [left, right] = products.map(({ content }) => content.pricing.automation);
  const annualAutomationDifference = products.length === 2 && left?.monthlyCents !== undefined && right?.monthlyCents !== undefined
    ? Math.abs(left.monthlyCents - right.monthlyCents) * 12
    : 0;
  return <section id="pricing" className={styles.pricing}>
    <h2>{guide.commercial.pricingHeading ?? 'Pricing comparison'}</h2>
    {guide.commercial.workforceCalculator
      ? <p>These employer-of-record fees exclude salaries, benefits, mandatory contributions and other employment costs.</p>
      : <p>Compare the plan that supports the work you need to do. A cheaper plan can cost more in practice if it leaves you paying for separate tools.</p>}
    <p className={styles.scrollCue}>Scroll horizontally to see all plan prices.</p>
    <div className={styles.scroller} role="region" aria-label="Scrollable subscription prices" tabIndex={0}>
      <table className={styles.pricingTable}>
        <caption>{(guide.commercial.workforceCalculator || guide.commercial.clusterCalculator === 'review') ? 'Published EOR management fees' : 'Standard subscription prices'}</caption>
        <thead><tr><th scope="col">{(guide.commercial.workforceCalculator || guide.commercial.clusterCalculator === 'review') ? 'EOR plan' : 'Plan'}</th>{products.map(({ profile }) => <th scope="col" key={profile.id}>{profile.name}</th>)}</tr></thead>
        <tbody>{namedTiers.map(({ id, label }) => <tr key={id}>
          <th scope="row">{label}</th>
          {products.map(({ profile, content }) => {
            const plan = content.pricing[id];
            return <td key={profile.id}>{plan && <>
              <strong><a className={styles.source} href={guide.sources[plan.source].url}>{plan.name}</a></strong>
              <span>{monthlyPlanPrice(plan)}</span>
              {plan.annualCents !== undefined && <span>{price(plan.annualCents)} billed annually</span>}
              {plan.conditions && <span>{plan.conditions}</span>}
              {plan.promotion && <span><a className={styles.source} href={guide.sources[plan.promotion.source].url}>{plan.promotion.display}</a>. {plan.promotion.terms}</span>}
            </>}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    {guide.commercial.pricingNotes?.map(note => <p key={note}>{note}</p>)}
    {!guide.commercial.payrollCalculator && !guide.commercial.workforceCalculator && !guide.commercial.clusterCalculator && !guide.commercial.accountingCalculator && <figure className={styles.costChart}>
      <figcaption>Annual cost with 12 monthly payments</figcaption>
      {barGroups.map(({ id, label }) => <div key={id}>
        <h3>{label}</h3>
        <ComparisonCostBars maximum={max} rows={products.flatMap(({ profile, content }, position) => {
          const plan = content.pricing[id];
          return plan?.monthlyCents === undefined ? [] : [{ label: profile.name, total: plan.monthlyCents * 12, position }];
        })} />
      </div>)}
      {annualAutomationDifference > 0 && <p>The automation plans are {price(annualAutomationDifference)} apart over 12 monthly payments.</p>}
    </figure>}
    {!guide.commercial.paymentFees?.comparisonRows.length && <PricingActions products={products} slug={guide.slug} />}
  </section>;
}

export function ProductEvidenceGallery({ images = [], products, sectionId }: {
  images?: EvidenceImage[]; products: DisplayProduct[]; sectionId?: string;
}) {
  const localImages = images.filter(image => image.sectionId === sectionId);
  if (!localImages.length) return null;
  const Heading = sectionId ? 'h3' : 'h2';
  return <section id={sectionId ? `${sectionId}-evidence` : 'evidence'}>
    <Heading>Product screenshots</Heading>
    <div className={styles.evidenceGrid}>{localImages.map(image => {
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

export function ProsConsComparison({ products, slug, showLinks = true }: { products: DisplayProduct[]; slug: string; showLinks?: boolean }) {
  return <section id="pros-and-cons">
    <h2>Pros and cons</h2>
    <div className={`${styles.decisionGrid} ${styles.prosCards}`}>{products.map(({ profile, content, destination }) => <div key={profile.id} id={`${profile.id}-details`}>
      <h3>{profile.name}</h3>
      {([['Pros', content.benefits, Check], ['Cons', content.drawbacks, Minus]] as const).map(([label, items, Icon]) => items.length > 0 &&
        <div key={label} className={styles.tradeoffs} data-type={label}>
          <h4>{label}</h4>
          <ul>{items.map(item => <li key={item}><Icon size={17} aria-hidden="true" /><span>{item}</span></li>)}</ul>
        </div>,
      )}
      {showLinks && <CommercialProviderLink product={destination} slug={slug} placement="pros-cons" />}
    </div>)}</div>
  </section>;
}

export function PricingActions({ products, slug }: { products: DisplayProduct[]; slug: string }) {
  return <div className={styles.pricingActions}>{products.map(({ destination }) =>
    <CommercialProviderLink key={destination.id} product={destination} slug={slug} placement="pricing" />,
  )}</div>;
}

export function FinalComparisonCTA({ products, slug }: { products: DisplayProduct[]; slug: string }) {
  return <div className={styles.finalGrid}>{products.map(({ profile, content, destination }) => <div key={profile.id}>
    <h3><ProductName profile={profile} /></h3>
    <p>{content.bestFor}</p>
    <p><strong>{monthlyPlanPrice(content.pricing.entry)}</strong> · {content.pricing.entry.name}</p>
    <CommercialProviderLink product={destination} slug={slug} placement="verdict" />
  </div>)}</div>;
}

export function ComparisonScorecard({ items, products, mortgage }: {
  items: CategoryVerdict[];
  products: DisplayProduct[];
  mortgage?: boolean;
}) {
  const outcomes = {
    winner: 'Category pick',
    assessment: 'Editorial assessment',
    conditional: 'Depends on your needs',
    tie: 'Both',
    'insufficient-evidence': 'Needs hands-on testing',
  };
  return <section id="scorecard" aria-labelledby="scorecard-heading">
    <h2 id="scorecard-heading">{mortgage ? 'Mortgage comparison scorecard' : products.length === 2 ? 'Which platform has the edge?' : 'Editorial assessments'}</h2>
    <p>{mortgage ? 'Compare what each option changes and which costs matter for your decision.' : 'Editorial judgments based on the cited plan information and supplied pricing figures.'}</p>
    <dl className={styles.scorecard}>{items.map(item => {
      const name = 'providerId' in item
        ? products.find(({ profile }) => profile.id === item.providerId)?.profile.name
        : undefined;
      return <div key={item.category}>
        <dt>{item.category}</dt>
        <dd><strong>{name ?? outcomes[item.state]}</strong>
          {item.state === 'conditional' && name && <span className={styles.scorecardStatus}>{outcomes.conditional}</span>}
          <p>{item.reason}</p>
        </dd>
      </div>;
    })}</dl>
  </section>;
}

function paymentRate(method: CommercialPaymentFees['fees'][string][number]) {
  return `${method.basisPoints / 100}%${method.fixedCents ? ` + ${price(method.fixedCents)}` : ''}`;
}

export function PaymentFeeComparison({ guide, products }: { guide: CommercialGuide; products: DisplayProduct[] }) {
  const model = guide.commercial.paymentFees;
  if (!model?.comparisonRows.length) return null;
  return <section id="payment-processing" className={styles.paymentFees}>
    <h2>Payment processing fees</h2>
    <p>A cap limits the charge on each qualifying payment. For a photographer taking a few large deposits, check each planned deposit against the per-payment cap and compare payout timing.</p>
    <p className={styles.scrollCue}>Scroll horizontally to see all fee assumptions.</p>
    <div className={styles.scroller} role="region" aria-label="Scrollable payment fee comparison" tabIndex={0}>
      <table className={styles.pricingTable}>
        <caption>U.S. payment fee assumptions</caption>
        <thead><tr><th scope="col">Payment method</th>{products.map(({ profile }) => <th scope="col" key={profile.id}>{profile.name}</th>)}</tr></thead>
        <tbody>{model.comparisonRows.map(({ methodId, label }) => <tr key={methodId}>
          <th scope="row">{label}</th>
          {products.map(({ profile }) => {
            const method = model.fees[profile.id]?.find(fee => fee.id === methodId);
            return <td key={profile.id}>{method && <>
              <strong><a className={styles.source} href={guide.sources[method.source].url}>{paymentRate(method)}</a></strong>
              {method.capCents !== undefined && <span>Maximum {price(method.capCents)} per payment</span>}
              {method.conditions && <span>{method.conditions}</span>}
            </>}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <PricingActions products={products} slug={guide.slug} />
  </section>;
}
