'use client';

import type { SourceCitation } from '@/lib/editorial';
import { useState } from 'react';
import styles from './CommercialProductComparison.module.css';

export type ComparisonFact = {
  value: string;
  source?: string;
  conditions?: string;
  reportedOn?: string;
  citation?: SourceCitation;
};

export type CommercialProduct = {
  id: string;
  name: string;
  facts: Partial<Record<string, ComparisonFact>>;
};

export function CommercialProductComparison({ products, attributes, id = 'compare-products' }: {
  products: readonly CommercialProduct[];
  attributes: readonly { id: string; label: string }[];
  id?: string;
}) {
  const [selection, setSelection] = useState([products[0]?.id ?? '', products[1]?.id ?? '', '']);
  const selected = selection.flatMap(productId => products.find(product => product.id === productId) ?? []);
  const visibleAttributes = attributes.filter(({ id }) => selected.some(product => product.facts[id]?.value.trim()));
  if (products.length < 2 || !attributes.length) return null;

  return <section className={styles.comparison} aria-labelledby={id}>
    <h2 id={id}>Compare side by side</h2>
    {products.length > 2 && <fieldset className={styles.selectors}>
      <legend>Choose two or three products</legend>
      {selection.map((productId, index) => (
        <div key={index}>
          <label htmlFor={`${id}-select-${index}`}>{index === 2 ? 'Product 3 (optional)' : `Product ${index + 1}`}</label>
          <select id={`${id}-select-${index}`} value={productId} onChange={event => {
            const value = event.target.value;
            setSelection(current => current.map((previous, position) => position === index ? value : previous));
          }}>
            {index === 2 && <option value="">No third product</option>}
            {products.map(product => <option key={product.id} value={product.id} disabled={product.id !== productId && selection.includes(product.id)}>
              {product.name}
            </option>)}
          </select>
        </div>
      ))}
    </fieldset>}
    <p className={styles.srOnly} role="status">Comparing {selected.map(product => product.name).join(', ')}</p>
    {visibleAttributes.length > 0 && <div className={styles.scroll} role="region" aria-labelledby={id} tabIndex={0}>
      <table className={styles.table} data-count={selected.length}>
        <caption className={styles.srOnly}>Financial details for selected products</caption>
        <thead><tr><th scope="col">Feature</th>{selected.map(product => <th scope="col" key={product.id}>{product.name}</th>)}</tr></thead>
        <tbody>
          {visibleAttributes.map(attribute => <tr key={attribute.id}>
            <th scope="row">{attribute.label}</th>
            {selected.map(product => {
              const fact = product.facts[attribute.id];
              return <td key={product.id}>{fact?.value.trim() && <>
                <span>{fact.value}</span>
                {fact.conditions && <small>{fact.conditions}</small>}
                {fact.reportedOn && <small>Reported <time dateTime={fact.reportedOn}>{fact.reportedOn}</time></small>}
                {fact.citation && <a href={fact.citation.url} aria-label={`Source for ${product.name}: ${attribute.label}`}>{fact.citation.title}</a>}
                {fact.source && <a href={fact.source} aria-label={`Official source for ${product.name}: ${attribute.label}`}>Official source</a>}
              </>}</td>;
            })}
          </tr>)}
        </tbody>
      </table>
    </div>}
  </section>;
}
