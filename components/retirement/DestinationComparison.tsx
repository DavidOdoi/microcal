'use client';

import { useState } from 'react';
import { compareRetirementDestinations, formatGuideFigure, type DestinationSort } from '@/lib/retirement-destinations';
import type { RetirementDestination } from '@/lib/retirement-guide-types';

const figureColumns = [
  ['home', 'Home value'], ['rent', 'Median rent'], ['propertyTax', 'Property tax'],
  ['seniorShare', 'Age 65+'], ['budget', 'Monthly budget'],
] as const;

function ComparisonCell({ label, value }: { label: string; value: string | number }) {
  return <td role="cell"><span className="retirement-cell-label" aria-hidden="true">{label}</span>{value}</td>;
}

export function DestinationComparison({ destinations, ranked }: { destinations: RetirementDestination[]; ranked: boolean }) {
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState<DestinationSort>('default');
  const [descending, setDescending] = useState(false);
  const priorities = Array.from(new Set(destinations.flatMap(destination => destination.priorities))).sort();
  const columns = figureColumns.filter(([key]) => destinations.some(destination => destination.figures[key] !== undefined));
  const planning = !ranked && columns.length === 0;
  const hasCareData = destinations.some(destination => destination.healthcareAccess !== undefined);
  const matches = compareRetirementDestinations(destinations, query, priority, sort, descending);

  return <>
    <div className="retirement-compare-controls">
      <label>Search destinations<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Enter a city or community" /></label>
      <label>Priority<select value={priority} onChange={event => setPriority(event.target.value)}>
        <option value="">All priorities</option>
        {priorities.map(option => <option key={option}>{option}</option>)}
      </select></label>
      {(ranked || columns.length > 0) && <label>Sort by<select value={sort} onChange={event => setSort(event.target.value as DestinationSort)}>
        <option value="default">{ranked ? 'Rank' : 'Editorial order'}</option>
        {columns.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>}
      {columns.length > 0 && <label>Order<select value={descending ? 'desc' : 'asc'} disabled={sort === 'default'} onChange={event => setDescending(event.target.value === 'desc')}>
        <option value="asc">Low to high</option><option value="desc">High to low</option>
      </select></label>}
    </div>
    <p className="retirement-caption" role="status">{matches.length} {matches.length === 1 ? 'destination' : 'destinations'} shown</p>
    {matches.length > 0 ? <div className="retirement-table-wrap">
      <table className={`retirement-comparison${planning ? " retirement-comparison-planning" : ""}`} role="table" aria-label="Retirement destination comparison">
        <thead role="rowgroup"><tr role="row">
          {ranked && <th scope="col" role="columnheader">Rank</th>}
          <th scope="col" role="columnheader">Destination</th>
          {columns.map(([key, label]) => <th key={key} scope="col" role="columnheader" aria-sort={key === sort ? (descending ? 'descending' : 'ascending') : undefined}>{label}</th>)}
          {hasCareData && <th scope="col" role="columnheader">Healthcare access</th>}
          <th scope="col" role="columnheader">{ranked ? 'Best suited for' : 'Research focus'}</th>
          {planning && <th scope="col" role="columnheader">What to check</th>}
        </tr></thead>
        <tbody role="rowgroup">{matches.map(({ destination, rank }) => <tr key={destination.id} role="row">
          {ranked && <ComparisonCell label="Rank" value={rank} />}
          <th scope="row" role="rowheader"><a href={`#${destination.id}`}>{destination.name}</a></th>
          {columns.map(([key, label]) => <ComparisonCell key={key} label={label} value={formatGuideFigure(destination.figures[key])} />)}
          {hasCareData && <ComparisonCell label="Healthcare access" value={destination.healthcareAccess ?? 'Data unavailable'} />}
          <ComparisonCell label={ranked ? 'Best suited for' : 'Research focus'} value={destination.bestFor} />
          {planning && <ComparisonCell label="What to check" value={destination.summary} />}
        </tr>)}</tbody>
      </table>
    </div> : <p>No destinations match. Try another city or priority.</p>}
  </>;
}
