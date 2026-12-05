import type { ComparisonTableData, FinancialComparison } from '@/lib/financial-comparison';
import { batchEstimators } from './estimators';
import article4 from './monarch-money-vs-rocket-money.json';
import article5 from './stock-rover-vs-finviz.json';
import article6 from './monarch-money-vs-copilot.json';
import article7 from './quickbooks-online-vs-enterprise.json';
import article8 from './gusto-vs-quickbooks-payroll.json';
import article9 from './honeybook-vs-quickbooks.json';
import article10 from './wave-vs-freshbooks.json';
import article11 from './wave-vs-xero.json';
import article12 from './quicken-simplifi-vs-monarch.json';
import article13 from './hr-block-vs-turbotax.json';
import article14 from './tradingview-vs-thinkorswim.json';
import article15 from './zoho-books-vs-xero.json';
import article16 from './gusto-vs-rippling-vs-deel.json';
import article17 from './moneydance-vs-quicken.json';
import article18 from './copilot-vs-rocket-money.json';
import article19 from './intuit-enterprise-suite-vs-quickbooks-online.json';
import article20 from './motley-fool-vs-seeking-alpha.json';
import article21 from './odoo-vs-quickbooks.json';

type ImportedBlock = { markdown: string } | ComparisonTableData | { estimateId: string };
type ImportedArticle = Omit<FinancialComparison, 'sections' | 'status' | 'providers' | 'faqs'> & {
  number: number;
  status: string;
  providers: FinancialComparison['providers'][number][];
  faqs: FinancialComparison['faqs'][number][];
  sections: (Omit<FinancialComparison['sections'][number], 'blocks'> & { blocks: ImportedBlock[] })[];
};

const workflows: Record<string, string> = {
  integration: '### How an integrated payment flows\n\n1. Create the proposal and invoice in HoneyBook.\n2. The client pays through HoneyBook.\n3. Sync the invoice and transaction to QuickBooks for bookkeeping. Reconcile the net deposit and the processing fee there.',
  arrangements: '### Which employment arrangement are you pricing?\n\n- **Domestic payroll** pays employees of your own company.\n- **Employer of record (EOR)** employs workers through the provider where eligible.\n- **Contractor management** supports payments and administration for independent contractors.\n- **Contractor of record** and **PEO** have separate scopes and pricing. Confirm the service before comparing quotes.',
};

function importArticle(entry: ImportedArticle): FinancialComparison {
  const [first, second, ...rest] = entry.providers;
  const [faq1, faq2, faq3] = entry.faqs;
  const { number, ...article } = entry;
  return {
    ...article,
    status: entry.status === 'published' ? 'published' : 'draft',
    providers: [first, second, ...rest],
    faqs: [faq1, faq2, faq3],
    sections: entry.sections.map(section => ({
      ...section,
      blocks: section.blocks.map(block => {
        if (!('estimateId' in block)) return block;
        const markdown = workflows[block.estimateId];
        if (markdown) return { markdown };
        const estimator = batchEstimators[number]?.[block.estimateId];
        if (!estimator) throw new Error(`Missing comparison estimator for ${entry.slug}: ${block.estimateId}`);
        return { estimator };
      }),
    })),
  };
}

// Article copy and source lists are kept separate from editable cost assumptions.
export const batchComparisons = [article4, article5, article6, article7, article8, article9, article10, article11, article12, article13, article14, article15, article16, article17, article18, article19, article20, article21].map(importArticle);

export function getBatchComparison(slug: string) {
  return batchComparisons.find(article => article.slug === slug && (article.status === 'published' || process.env.NODE_ENV === 'development'));
}
