import { batchComparisons } from './batch/articles';
import { dubsadoVsHoneyBook } from './dubsado-vs-honeybook';
import { moomooVsRobinhood } from './moomoo-vs-robinhood';
import { sofiVsWealthfront } from './sofi-vs-wealthfront';

import { accountingComparisons } from './accounting/articles';
import { clusterComparisons } from './cluster/articles';
import { workforceComparisons } from './workforce/articles';
import { payrollComparisons } from './payroll/articles';

import { mortgageComparisons } from './mortgages/articles';

export const comparisonsPath = '/comparisons/';
export const publishedComparisons = [sofiVsWealthfront, moomooVsRobinhood, dubsadoVsHoneyBook, ...batchComparisons, ...payrollComparisons, ...workforceComparisons, ...clusterComparisons, ...accountingComparisons, ...mortgageComparisons]
  .filter(comparison => comparison.status === 'published');
