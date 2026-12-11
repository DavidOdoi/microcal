import { EditorialDate, EditorialSources } from '@/components/site/EditorialInformation';
import type { SourceCitation } from '@/lib/editorial';

const categoryCriteria = {
  banking: 'Account fees, deposit requirements, access, and account features.',
  'credit-unions': 'Membership eligibility, account fees and minimums, branch and ATM access, and account features.',
  loans: 'Interest rates, fees, repayment terms, and eligibility.',
  investments: 'Platform costs, account types, investment features, and restrictions.',
  software: 'Pricing, product features, integrations, and limitations for the workflows covered.',
  general: 'The terms, features, costs, and restrictions covered in the comparison.',
};

export type CommercialMethod = {
  category: keyof typeof categoryCriteria;
  products: readonly string[];
  criteria?: string;
  evaluation: string;
  recommendations: string;
  limitations: string;
  sources?: readonly SourceCitation[];
  verifiedOn?: string;
  affiliate?: boolean;
};

export function CommercialMethodology({ method }: { method: CommercialMethod }) {
  return <>
    <dl className="calculator-method">
      <dt>Products considered</dt><dd>{method.products.join(', ')}.</dd>
      <dt>Selection criteria</dt><dd>{method.criteria ?? categoryCriteria[method.category]}</dd>
      <dt>Evaluation process</dt><dd>{method.evaluation}</dd>
      <dt>How recommendations are determined</dt><dd>{method.recommendations}</dd>
      <dt>Limitations</dt><dd>{method.limitations}</dd>
      <dt>Commercial relationships</dt><dd>{method.affiliate ? 'This article identifies affiliate links. Selection follows the criteria above.' : 'The article uses direct provider links. Selection follows the criteria above.'} <a href="/affiliate-disclosure/">Affiliate disclosure</a></dd>
      {method.verifiedOn && <><dt>Financial terms verification</dt><dd>Recorded verification <EditorialDate date={method.verifiedOn} />. See the source entries for scope.</dd></>}
    </dl>
    {method.sources?.length ? <><h3>Sources</h3><EditorialSources sources={method.sources} /></> : null}
  </>;
}

export function comparisonMethodCategory(category: string): CommercialMethod['category'] {
  if (category === 'investments' || category === 'retirement') return 'investments';
  if (category === 'savings') return 'banking';
  if (['loans', 'mortgages', 'student-loans', 'auto-loans', 'home-equity'].includes(category)) return 'loans';
  if (['business', 'budgeting', 'taxes'].includes(category)) return 'software';
  return 'general';
}
