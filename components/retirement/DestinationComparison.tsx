'use client';

import { useState, type ReactNode } from 'react';
import { compareRetirementDestinations, formatGuideFigure, type DestinationSort } from '@/lib/retirement-destinations';
import { DestinationMap } from './DestinationMap';
import type { DestinationMapData, RetirementDestination } from '@/lib/retirement-guide-types';

const figureColumns = [
  ['home', 'Home value'], ['rent', 'Median rent'], ['propertyTax', 'Property tax'],
  ['seniorShare', 'Age 65+'], ['budget', 'Monthly budget'],
] as const;

function ComparisonCell({ label, value }: { label: string; value: ReactNode }) {
  return <td role="cell"><span className="retirement-cell-label" aria-hidden="true">{label}</span>{value}</td>;
}

export function DestinationComparison({ destinations, ranked, map }: { destinations: RetirementDestination[]; ranked: boolean; map?: DestinationMapData }) {
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState<DestinationSort>('default');
  const [descending, setDescending] = useState(false);
  const [pin, setPin] = useState(destinations[0]?.id);
  const [selected, setSelected] = useState<string[]>([]);
  const priorities = Array.from(new Set(destinations.flatMap(destination => destination.priorities))).sort();
  const columns = figureColumns.filter(([key]) => destinations.some(destination => destination.figures[key] !== undefined));
  const planning = !ranked && columns.length === 0;
  const hasCareData = destinations.some(destination => destination.healthcareAccess !== undefined);
  const matches = compareRetirementDestinations(destinations, query, priority, sort, descending);

  const visible = matches.map(({ destination }) => destination);
  const active = visible.find(place => place.id === pin) ?? visible[0];
  const compared = selected.flatMap(id => destinations.find(place => place.id === id) ?? []);
  const limit = selected.length >= 3;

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
    {map && <DestinationMap map={map} destinations={visible} active={active} onSelect={setPin} />}
    {matches.length > 0 ? <div className="retirement-table-wrap">
      <table className={`retirement-comparison${planning ? " retirement-comparison-planning" : ""}`} role="table" aria-label="Retirement destination comparison">
        <thead role="rowgroup"><tr role="row">
          {ranked && <th scope="col" role="columnheader">Rank</th>}
          <th scope="col" role="columnheader">Destination</th>
          {columns.map(([key, label]) => <th key={key} scope="col" role="columnheader" aria-sort={key === sort ? (descending ? 'descending' : 'ascending') : undefined}>{label}</th>)}
          {hasCareData && <th scope="col" role="columnheader">Healthcare access</th>}
          <th scope="col" role="columnheader">{ranked ? 'Best suited for' : 'Research focus'}</th>
          {planning && <th scope="col" role="columnheader">What to check</th>}
          <th scope="col" role="columnheader">Compare</th>
        </tr></thead>
        <tbody role="rowgroup">{matches.map(({ destination, rank }) => <tr key={destination.id} role="row" data-active={!!map && destination.id === active?.id}>
          {ranked && <ComparisonCell label="Rank" value={rank} />}
          <th scope="row" role="rowheader"><a href={`#${destination.id}`}>{destination.name}</a>
            {map?.points[destination.id] && <button type="button" className="retirement-locate" onClick={() => setPin(destination.id)} aria-pressed={destination.id === active?.id}>Show on map<span className="retirement-sr-only"> for {destination.name}</span></button>}
          </th>
          {columns.map(([key, label]) => <ComparisonCell key={key} label={label} value={formatGuideFigure(destination.figures[key])} />)}
          {hasCareData && <ComparisonCell label="Healthcare access" value={destination.healthcareAccess ?? 'Data unavailable'} />}
          <ComparisonCell label={ranked ? 'Best suited for' : 'Research focus'} value={destination.bestFor} />
          {planning && <ComparisonCell label="What to check" value={destination.summary} />}
          <ComparisonCell label="Compare" value={<label className="retirement-compare-choice">
            <input type="checkbox" aria-label={`Compare ${destination.name}`} checked={selected.includes(destination.id)}
              disabled={limit && !selected.includes(destination.id)} onChange={event => {
                setSelected(previous => event.target.checked ? [...previous, destination.id] : previous.filter(id => id !== destination.id));
              }} />
            <span>{selected.includes(destination.id) ? 'Added' : 'Add'}</span>
          </label>} />
        </tr>)}</tbody>
      </table>
    </div> : <p>No destinations match. Try another city or priority.</p>}
    <p className="retirement-caption" role="status">{selected.length} of 3 destinations selected</p>
    {compared.length > 0 && <section aria-labelledby="retirement-selected-heading">
      <h3 id="retirement-selected-heading">Your comparison</h3>
      <div className="retirement-selected-list">{compared.map(destination => <article key={destination.id} className="retirement-selected-card">
        <h4><a href={`#${destination.id}`}>{destination.name}</a></h4>
        <p>{destination.bestFor}</p>
        {columns.length > 0 && <dl>{columns.map(([key, label]) => <div key={key}>
          <dt>{label}</dt><dd>{formatGuideFigure(destination.figures[key])}</dd>
        </div>)}</dl>}
        <p>{destination.summary}</p>
        <button type="button" aria-label={`Remove ${destination.name} from comparison`}
          onClick={() => setSelected(previous => previous.filter(id => id !== destination.id))}>Remove</button>
      </article>)}</div>
    </section>}
  </>;
}
