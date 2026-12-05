'use client';

import { useState, type ReactNode } from 'react';
import styles from './FinancialComparison.module.css';

export function FinancialComparisonMatrix({ names, rows, caption = 'Features and terms by provider' }: {
  names: readonly string[];
  caption?: string;
  rows: { label: string; cells: readonly ReactNode[]; equivalent?: boolean }[];
}) {
  const [differences, setDifferences] = useState(false);
  return <>
    {rows.some(row => row.equivalent) && <label className={styles.filter}>
      <input type="checkbox" checked={differences} onChange={event => setDifferences(event.target.checked)} /> Show differences only
    </label>}
    <div className={styles.matrixScroll} role="region" tabIndex={0} aria-label="Scrollable provider comparison">
      <table className={styles.table}>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Feature</th>{names.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody>{rows.filter(row => !differences || !row.equivalent).map(({ label, cells }) =>
          <tr key={label}><th scope="row">{label}</th>{cells.map((cell, index) => <td key={names[index]}>{cell}</td>)}</tr>,
        )}</tbody>
      </table>
    </div>
  </>;
}
