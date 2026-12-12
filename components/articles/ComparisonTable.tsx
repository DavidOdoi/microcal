import styles from './ComparisonArticle.module.css';

export type ComparisonTableRow = {
  href?: string;
  name: string;
  values: string[];
  links?: Record<string, string>;
};

export type ComparisonTableContent = {
  caption: string;
  rowHeader: string;
  columns: string[];
  rows: ComparisonTableRow[];
  numericColumns?: string[];
};

export function ComparisonTable({ headingId, caption, rowHeader, columns, rows, numericColumns = [], emphasizedColumn, scrollOnMobile }: ComparisonTableContent & {
  headingId?: string;
  emphasizedColumn?: string;
  scrollOnMobile?: boolean;
}) {
  const visibleColumns = columns.flatMap((column, index) =>
    rows.some(({ values }) => values[index]?.trim()) ? [{ column, index }] : [],
  );
  const frameClass = numericColumns.length ? `${styles.tableFrame} ${styles.valueTableFrame}` : styles.tableFrame;
  return (
    <div className={frameClass} role="region" aria-labelledby={headingId} aria-label={headingId ? undefined : caption} tabIndex={0}>
      <table className={scrollOnMobile ? `${styles.table} ${styles.scrollTable}` : styles.table} role="table">
        <caption className={styles.srOnly}>{caption}</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">{rowHeader}</th>
            {visibleColumns.map(({ column }) => <th key={column} scope="col" role="columnheader" className={numericColumns.includes(column) ? styles.numericColumn : undefined}>{column}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({ href, name, values, links }) => (
            <tr key={name} role="row">
              <th scope="row" role="rowheader">{href ? <a href={href}>{name}</a> : name}</th>
              {visibleColumns.map(({ column, index }) => (
                <td key={column} role="cell" className={[
                  numericColumns.includes(column) && styles.numericColumn,
                  column === emphasizedColumn && styles.emphasizedValue,
                ].filter(Boolean).join(' ') || undefined}>
                  {values[index]?.trim() && <><span className={styles.cellLabel} aria-hidden="true">{column}</span>
                  <span>{links?.[column]
                    ? <a href={links[column]} aria-label={`${name}: ${values[index]}`}>{values[index]}</a>
                    : values[index]}
                  </span></>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
