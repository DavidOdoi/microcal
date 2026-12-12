import Image from 'next/image';
import { ArrowRight, Check, ChevronDown, Minus, Plus, Scale } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './ComparisonArticle.module.css';
import reviewStyles from './RoundupReviews.module.css';

type RoundupPick = {
  id: string;
  name: string;
  distinction: string;
  product: string;
  image?: { src: string; width: number; height: number };
  shortName?: string;
  pros: readonly string[];
  cons: readonly string[];
  offer: ReactNode;
  highlights?: { label: string; value: string; href?: string }[];
  eligibility?: string;
  affiliateUrl?: string;
};

export type ReviewPhoto = { src: string; width: number; height: number; alt: string };
export type TopPicksOptions = {
  heading?: string;
  description?: string;
  compareLabel?: string;
  actionLabel?: string;
  actionNote?: string;
};

function ProductMark({ image, shortName }: Pick<RoundupPick, 'image' | 'shortName'>) {
  return (
    <span className={reviewStyles.logo} data-has-image={Boolean(image)} aria-hidden="true">
      {image ? <Image {...image} alt="" /> : <span className={reviewStyles.wordmark}>{shortName}</span>}
    </span>
  );
}

export function ReviewDisclosure({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return (
    <details className={reviewStyles.disclosure} open={open}>
      <summary>{label} <ChevronDown size={20} aria-hidden="true" /></summary>
      <div className={reviewStyles.disclosureBody}>{children}</div>
    </details>
  );
}

export function ReviewTradeoffs({ pros, cons }: Pick<RoundupPick, 'pros' | 'cons'>) {
  return (
    <div className={reviewStyles.tradeoffs}>
      <div>
        <p><strong>Pros</strong></p>
        <ul role="list">
          {pros.map(point => <li key={point}><Plus size={18} aria-hidden="true" /><span>{point}</span></li>)}
        </ul>
      </div>
      <div>
        <p><strong>Cons</strong></p>
        <ul role="list">
          {cons.map(point => <li key={point}><Minus size={18} aria-hidden="true" /><span>{point}</span></li>)}
        </ul>
      </div>
    </div>
  );
}

export function RoundupTopPicks({
  picks, heading = 'Our Top Picks', description, compareLabel = `Compare all ${picks.length}`,
  actionLabel = 'Visit site', actionNote,
}: TopPicksOptions & {
  picks: readonly RoundupPick[];
}) {
  return (
    <section aria-labelledby="top-picks" className={reviewStyles.picks} data-top-picks>
      <div className={reviewStyles.picksHeading}>
        <div>
          <h2 id="top-picks">{heading}</h2>
          {description && <p>{description}</p>}
        </div>
        <a href="#compare"><Scale size={21} aria-hidden="true" /> {compareLabel} <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
      <ol className={reviewStyles.picksList} role="list">
        {picks.map(({ id, name, distinction, product, image, shortName, offer, highlights, eligibility, affiliateUrl, pros }, index) => {
          const brand = shortName ?? name;
          const productName = name.startsWith(`${brand} `) ? name.slice(brand.length + 1) : '';
          const availability = highlights?.length && highlights.every(({ value }) => /^Yes(?:, |$)/i.test(value)) ? highlights : [];
          const features = availability.length ? availability.map(({ label, value }) => value.length > 3 ? `${label} · ${value.slice(5)}` : label) : pros.slice(0, 4);
          const metrics = availability.length ? [] : highlights ?? [];
          return (
            <li key={id} className={reviewStyles.pick} data-featured={index === 0}>
              <div className={reviewStyles.pickRow} data-metrics={metrics.length > 0} data-features={features.length > 0 || Boolean(eligibility)}>
                <div className={reviewStyles.pickBrand}>
                  <span className={reviewStyles.rank}>#{index + 1}{index === 0 && ' Our Pick'}</span>
                  <ProductMark image={image} shortName={brand} />
                </div>
                <div className={reviewStyles.pickInfo}>
                  <h3><a href={`#${id}`} aria-label={productName ? name : undefined}>{productName ? brand : name}</a></h3>
                  {productName && <p className={reviewStyles.pickProduct}>{productName}</p>}
                  <p className={reviewStyles.distinction}>{distinction}</p>
                  <p className={reviewStyles.pickSummary}>{offer}</p>
                </div>
                {metrics.length > 0 && <dl className={reviewStyles.pickFacts}>
                  {metrics.map(({ label, value, href }) => <div key={label}>
                    <dt>{label}</dt>
                    <dd data-rate-range={/^\d+(?:\.\d+)?%\s*[–-]\s*\d+(?:\.\d+)?%$/.test(value)}>
                      {href ? <a href={href} aria-label={`${name} ${label}: ${value}`}>{value}</a> : value}
                    </dd>
                  </div>)}
                </dl>}
                {(features.length > 0 || eligibility) && (
                  <div className={reviewStyles.pickBenefits}>
                    {features.length > 0 && <ul role="list">{features.map(feature => <li key={feature}><Check size={17} aria-hidden="true" /><span>{feature}</span></li>)}</ul>}
                    {eligibility && <p><strong>Eligibility </strong>{eligibility}</p>}
                  </div>
                )}
                <div className={reviewStyles.pickActions}>
                  <a className={reviewStyles.visitLink} href={affiliateUrl ?? product}
                    aria-label={`${actionLabel} for ${name}`} rel={affiliateUrl ? 'sponsored' : undefined}>
                    {actionLabel} <ArrowRight size={19} aria-hidden="true" />
                  </a>
                  {actionNote && <p>{actionNote}</p>}
                  <a className={reviewStyles.reviewLink} href={`#${id}`} aria-label={`Read the full ${name} review`}>
                    Read full review <ChevronDown size={18} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function RoundupReviewHeader({ pick, rank, feature, children }: {
  pick: Pick<RoundupPick, 'id' | 'name' | 'distinction' | 'image' | 'shortName'>;
  rank: number;
  feature?: { photo?: ReviewPhoto };
  children: ReactNode;
}) {
  const { id, name, distinction, image, shortName } = pick;
  return (
    <header className={reviewStyles.header}>
      {(!feature || image) && <ProductMark image={image} shortName={shortName} />}
      <div>
        <h2 id={id} className={reviewStyles.title}>
          <span>{rank}. {name}</span>
          <span className={styles.srOnly}>{' — '}</span>
          <span className={reviewStyles.distinction}>{distinction}</span>
        </h2>
        {feature?.photo && <Image className={reviewStyles.reviewPhoto} {...feature.photo} />}
        {children}
      </div>
    </header>
  );
}
