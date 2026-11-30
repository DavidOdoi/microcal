'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { formatGuideFigure } from '@/lib/retirement-destinations';
import type { DestinationMapData, RetirementDestination } from '@/lib/retirement-guide-types';

const fullSize = 320;
const fullCenter = [160, 160] as const;

export function DestinationMap({ map, destinations, active, onSelect }: {
  map: DestinationMapData;
  destinations: RetirementDestination[];
  active?: RetirementDestination;
  onSelect: (id: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<readonly [number, number]>(fullCenter);
  const drag = useRef<{ x: number; y: number; center: readonly [number, number]; scale: number } | null>(null);
  const size = fullSize / zoom;
  const constrain = (value: number) => Math.max(size / 2, Math.min(fullSize - size / 2, value));
  const x = constrain(center[0]) - size / 2;
  const y = constrain(center[1]) - size / 2;
  const places = destinations.filter(place => map.points[place.id]);
  const activePoint = active && map.points[active.id];
  useEffect(() => {
    if (activePoint) setCenter(activePoint);
  }, [activePoint]);

  function select(id: string) {
    onSelect(id);
    if (zoom > 1) setCenter(map.points[id]);
  }

  return <div className="retirement-destination-map">
    <div className="retirement-map-area">
      <div className="retirement-map-controls" role="group" aria-label="Map zoom">
        <button type="button" aria-label="Zoom in" disabled={zoom === 4} onClick={() => {
          setZoom(Math.min(4, zoom + 1));
          if (zoom === 1 && active && map.points[active.id]) setCenter(map.points[active.id]);
        }}><Plus size={19} aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(Math.max(1, zoom - 1))}><Minus size={19} aria-hidden="true" /></button>
        <button type="button" aria-label="Reset map view" disabled={zoom === 1} onClick={() => { setZoom(1); setCenter(fullCenter); }}><RotateCcw size={17} aria-hidden="true" /></button>
      </div>
      <svg className={zoom > 1 ? 'retirement-map-zoomed' : ''} role="group" aria-label="Interactive destination map" viewBox={`${x} ${y} ${size} ${size}`}
        onPointerDown={event => {
          if (zoom === 1 || (event.target as Element).closest('[role="button"]')) return;
          const scale = size / event.currentTarget.getBoundingClientRect().width;
          drag.current = { x: event.clientX, y: event.clientY, center: [constrain(center[0]), constrain(center[1])], scale };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (!drag.current) return;
          const { x, y, center, scale } = drag.current;
          setCenter([constrain(center[0] - (event.clientX - x) * scale), constrain(center[1] - (event.clientY - y) * scale)]);
        }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <path className="retirement-map-outline" d={map.outline} aria-hidden="true" vectorEffect="non-scaling-stroke" fillRule="evenodd" />
        {places.map(place => {
          const [cx, cy] = map.points[place.id];
          return <g key={place.id} className="retirement-map-pin" role="button" tabIndex={0} aria-label={place.name} aria-pressed={place.id === active?.id}
            onFocus={() => { if (zoom > 1) setCenter(map.points[place.id]); }}
            onClick={() => select(place.id)}
            onKeyDown={event => {
              if (event.key !== ' ' && event.key !== 'Enter') return;
              event.preventDefault();
              select(place.id);
            }}>
            <circle cx={cx} cy={cy} r={11 / zoom} fill="transparent" />
            <circle className="retirement-map-dot" cx={cx} cy={cy} r={5 / zoom} vectorEffect="non-scaling-stroke" />
          </g>;
        })}
      </svg>
    </div>
    <div className="retirement-map-preview">
      <p className="retirement-caption">Select a pin or a destination in the table. Zoom in to drag the map.</p>
      <div aria-live="polite">
        {active ? <>
          <h3>{active.name}</h3>
          <p>{active.bestFor}</p>
          {active.figures.home && <p>Median home value {formatGuideFigure(active.figures.home)}</p>}
          {active.figures.rent && <p>Median rent {formatGuideFigure(active.figures.rent)}</p>}
        </> : <p>No destinations match the current filters.</p>}
      </div>
      {active && <a className="retirement-action retirement-action-secondary" href={`#${active.id}`}>View {active.name} profile</a>}
      <p className="retirement-caption"><a href="/images/retirement/interactive-map-sources.txt">Map data and attribution</a></p>
    </div>
  </div>;
}
