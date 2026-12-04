import type { GuideFigure, RetirementDestination } from './retirement-guide-types';

export type DestinationSort = 'default' | 'home' | 'rent' | 'propertyTax' | 'seniorShare' | 'budget';

export function compareRetirementDestinations(destinations: RetirementDestination[], query: string, priority: string, sort: DestinationSort, descending: boolean) {
  const search = query.trim().toLowerCase();
  const matches = destinations
    .map((destination, index) => ({ destination, rank: index + 1 }))
    .filter(({ destination }) => destination.name.toLowerCase().includes(search) &&
      (!priority || destination.priorities.includes(priority)));

  if (sort === 'default') return matches;
  return matches.sort((first, second) => {
    const a = first.destination.figures[sort]?.value;
    const b = second.destination.figures[sort]?.value;
    if (a === undefined) return b === undefined ? 0 : 1;
    if (b === undefined) return -1;
    return descending ? b - a : a - b;
  });
}

export const guideCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const guideCount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function formatGuideFigure(figure?: GuideFigure) {
  if (!figure) return 'Data unavailable';
  if (figure.unit === 'usd/month') return `${guideCurrency.format(figure.value)}/mo`;
  if (figure.unit === 'usd') return guideCurrency.format(figure.value);
  if (figure.unit === 'minutes') return `${guideCount.format(figure.value)} min`;
  if (figure.unit === 'percent') return `${guideCount.format(figure.value)}%`;
  return guideCount.format(figure.value);
}
