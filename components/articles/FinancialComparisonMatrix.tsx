import type { FinancialComparison } from '@/lib/financial-comparison';
import styles from './FinancialComparison.module.css';

export function FinancialComparisonMatrix({ names, rows, sources }: {
  names: readonly string[];
  rows: FinancialComparison['matrix'];
  sources: FinancialComparison['sources'];
}) {
  return <div className={styles.matrixScroll} role="region" tabIndex={0} aria-label="Scrollable provider comparison">
    <table className={styles.table}>
      <caption>Features and terms by provider</caption>
      <thead><tr><th scope="col">Feature</th>{names.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>{rows.map(({ label, cells }) =>
        <tr key={label}>
          <th scope="row">{label}</th>
          {cells.map(({ text, sources: sourceIds }, index) => {
            const source = sourceIds?.map(id => sources[id]).find(Boolean);
            return <td key={names[index]}>{source && text.trim() ? <a href={source.url}>{text}</a> : text}</td>;
          })}
        </tr>,
      )}</tbody>
    </table>
  </div>;
}
