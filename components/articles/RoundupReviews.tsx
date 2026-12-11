import Image from 'next/image';
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Minus, Plus } from 'lucide-react';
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
  highlights?: { label: string; value: string }[];
  eligibility?: string;
  affiliateUrl?: string;
};

export type ReviewPhoto = { src: string; width: number; height: number; alt: string };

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

export function RoundupTopPicks({ picks, compareLabel, compact }: {
  picks: readonly RoundupPick[];
  compareLabel: string;
  compact?: boolean;
}) {
  return (
    <section aria-labelledby="top-picks" className={reviewStyles.picks}>
      <div className={reviewStyles.picksHeading}>
        <h2 id="top-picks">Our top picks</h2>
        <a href="#compare">{compareLabel} <ArrowDown size={16} aria-hidden="true" /></a>
      </div>
      <ul className={reviewStyles.picksList} data-compact={compact} role="list">
        {picks.map(({ id, name, distinction, product, image, shortName, offer, highlights, eligibility, affiliateUrl }) => {
          const availability = compact && !!highlights?.length && highlights.every(({ value }) => /^Yes(?:, |$)/i.test(value));
          return (
            <li key={id} className={reviewStyles.pick}>
              <div className={compact ? `${reviewStyles.pickRow} ${reviewStyles.compactPickRow}` : reviewStyles.pickRow}>
                {(!compact || image) && <ProductMark image={image} shortName={shortName} />}
                <div className={reviewStyles.pickInfo} data-name-first={compact}>
                  <h3><a href={`#${id}`}>{name}</a></h3>
                  <p className={reviewStyles.distinction}>{distinction}</p>
                </div>
                <div className={reviewStyles.pickOffer}>
                  <p className={reviewStyles.pickPrice}>{offer}</p>
                  {!!highlights?.length && <dl className={reviewStyles.pickFacts} data-availability={Boolean(availability)}>{highlights.map(({ label, value }) => <div key={label}>
                    <dt>{availability && <Check size={16} aria-hidden="true" />}{label}</dt>
                    <dd>{availability
                      ? <><span className={styles.srOnly}>Yes{value.length > 3 ? ', ' : ''}</span>{value.slice(5) && <span className={reviewStyles.qualification}>{value.slice(5)}</span>}</>
                      : value}</dd>
                  </div>)}</dl>}
                  {eligibility && <p className={reviewStyles.eligibility}><strong>Eligibility </strong>{eligibility}</p>}
                  <div className={reviewStyles.pickActions}>
                    <a href={`#${id}`} aria-label={`Read the ${name} review`}>Read review</a>
                    <a className={compact ? reviewStyles.visitLink : styles.productLink} href={affiliateUrl ?? product}
                      aria-label={compact ? `Visit site for ${name}` : undefined} rel={affiliateUrl ? 'sponsored' : undefined}>
                      {compact ? <>Visit site <ArrowUpRight size={16} aria-hidden="true" /></> : `Explore ${shortName ?? name}`}
                    </a>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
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
