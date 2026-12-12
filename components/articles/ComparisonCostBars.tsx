import { price } from '@/lib/commercial-comparison';
import styles from './CommercialComparison.module.css';

export function ComparisonCostBars({ rows, maximum }: {
  rows: { label: string; total: number; position: number }[];
  maximum: number;
}) {
  return <ul role="list">{rows.map(({ label, total, position }) => <li key={label}>
    <span>{label}</span><strong>{price(total)}</strong>
    <span className={styles.barTrack} aria-hidden="true"><span data-position={position} style={{ width: `${total / maximum * 100}%` }} /></span>
  </li>)}</ul>;
}
