import { batchComparisons } from './batch/articles';
import { dubsadoVsHoneyBook } from './dubsado-vs-honeybook';
import { moomooVsRobinhood } from './moomoo-vs-robinhood';
import { sofiVsWealthfront } from './sofi-vs-wealthfront';

export const comparisonsPath = '/comparisons/';
export const publishedComparisons = [sofiVsWealthfront, moomooVsRobinhood, dubsadoVsHoneyBook, ...batchComparisons]
  .filter(comparison => comparison.status === 'published');
