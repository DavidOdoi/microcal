import { adaptCommercialComparison, type SelectorConfig } from '@/lib/commercial-comparison';
import { davidOdoi } from '@/lib/editorial';
import type { FinancialComparison, SourceReference } from '@/lib/financial-comparison';
import { deelCore, gustoPayroll, onPayPayroll, paychexStarting, type PayrollProvider } from '@/lib/payroll-comparison';
import adp from './adp.json';
import paychex from './paychex.json';
import onpay from './onpay.json';
import rippling from './rippling.json';
import deel from './deel.json';

const drafts = { adp, paychex, onpay, rippling, deel };
const publicationDates: Record<PayrollProvider, string> = {
  adp: '2026-12-12',
  paychex: '2026-12-12',
  onpay: '2026-12-12',
  rippling: '2026-12-12',
  deel: '2026-12-12',
};
const researchDate = '2026-12-12';
const gustoPricing = 'https://gusto.com/product/pricing';
const gustoContractors = 'https://support.gusto.com/article/106622337100000/add-and-pay-non-us-international-contractors';
const gustoEor = 'https://support.gusto.com/article/231027160926237/add-and-pay-non-us-employees-with-employer-of-record-eor-powered-by-remote';
const source = (provider: string, title: string, url: string, claim: string): SourceReference => ({
  provider, title, url, product: provider, claim, researchedOn: researchDate,
});

const providers = {
  adp: {
    name: 'RUN Powered by ADP', url: 'https://www.adp.com/what-we-offer/products/run-powered-by-adp',
    pricing: 'https://www.adp.com/what-we-offer/payroll/payroll-for-1-49-employees/payroll-packages',
    docs: [['ADP RUN support and product features', 'https://www.adp.com/what-we-offer/products/run-powered-by-adp', 'Live support and small-business payroll features'], ['ADP’s comparison with Gusto', 'https://www.adp.com/compare/adp-vs-gusto', 'Multi-state payroll and package differences']],
    plan: { name: 'RUN packages', priceLabel: 'Request an ADP quote' },
  },
  paychex: {
    name: 'Paychex', url: 'https://www.paychex.com/',
    pricing: 'https://www.paychex.com/payroll/compare-payroll-solutions',
    docs: [['Paychex small-business payroll', 'https://www.paychex.com/payroll/small-business-payroll', 'Current package names and service scope'], ['Paychex time and attendance', 'https://www.paychex.com/time-attendance', 'Time tracking and scheduling'], ['Paychex QuickBooks integration', 'https://marketplace.paychex.com/en-US/apps/450748/', 'Accounting integration'], ['Paychex client support', 'https://www.paychex.com/support/client-support', 'Support channels']],
    plan: { name: 'Advertised starting estimate', monthlyCents: paychexStarting.base, perEmployeeCents: paychexStarting.perEmployee },
  },
  onpay: {
    name: 'OnPay', url: 'https://onpay.com/',
    pricing: 'https://onpay.com/payroll/software/costs-pricing/',
    docs: [['OnPay pricing documentation', 'https://help.onpay.com/hc/en-us/articles/200108067-OnPay-Pricing', 'Payroll inclusions and year-end documents'], ['OnPay agricultural payroll', 'https://onpay.com/payroll/software/industries/farm-ag-payroll/', 'Form 943 and seasonal payroll']],
    plan: { name: 'Payroll Essentials', monthlyCents: onPayPayroll.base, perEmployeeCents: onPayPayroll.perEmployee },
  },
  rippling: {
    name: 'Rippling', url: 'https://www.rippling.com/',
    pricing: 'https://www.rippling.com/pricing',
    docs: [['Rippling payroll product', 'https://www.rippling.com/products/payroll', 'Payroll administration, permissions, reporting and integrations']],
    plan: { name: 'Rippling payroll', priceLabel: 'Request a full payroll quote' },
  },
  deel: {
    name: 'Deel', url: 'https://www.deel.com/',
    pricing: 'https://www.deel.com/solutions/payroll/self-serve/',
    docs: [['Deel published service pricing', 'https://www.deel.com/pricing/', 'Contractor, EOR and PEO starting prices'], ['Deel employer of record', 'https://www.deel.com/solutions/payroll/eor/', 'International employment services']],
    plan: { name: 'HR + US Payroll Core', perEmployeeCents: deelCore.perEmployee },
  },
};

type Choice = [label: string, providerId?: string, weight?: number, required?: boolean];
type Question = [prompt: string, ...choices: Choice[]];
type Questions = [Question, Question, Question, Question];
const questions: Record<PayrollProvider, Questions> = {
  adp: [
    ['Where do your employees work?', ['One state', 'gusto'], ['Multiple states', 'adp']],
    ['Which pricing approach do you prefer?', ['Public subscription pricing', 'gusto'], ['A customized quote', 'adp']],
    ['When might you need live payroll assistance?', ['Regular business hours'], ['Nights or weekends', 'adp']],
    ['What are your primary requirements?', ['Straightforward payroll with predictable costs', 'gusto'], ['Advanced hiring, HR or workforce administration', 'adp']],
  ],
  paychex: [
    ['What is your primary payroll requirement?', ['Straightforward payroll with predictable pricing', 'gusto'], ['Customized payroll and HR services', 'paychex']],
    ['Are you considering a PEO?', ['Yes, I’m considering a PEO', 'paychex', 2, true], ['No']],
    ['Do you frequently process off-cycle payroll?', ['Yes, off-cycle runs are frequent', 'gusto'], ['No']],
    ['How do you prefer to purchase payroll software?', ['Compare published subscription prices', 'gusto'], ['Receive a customized service proposal', 'paychex']],
  ],
  onpay: [
    ['Where do your employees work?', ['One state'], ['Multiple U.S. states', 'onpay', 2]],
    ['Does your business require agricultural Form 943 filing?', ['Yes, we need Form 943 filing', 'onpay', 2, true], ['No']],
    ['Do you pay international contractors?', ['Yes, we pay international contractors', 'gusto', 2, true], ['No']],
    ['Which matters most?', ['Multi-state payroll without upgrading', 'onpay'], ['Integrated scheduling and faster payment options', 'gusto']],
  ],
  rippling: [
    ['What is your primary requirement?', ['Domestic payroll', 'gusto'], ['Connected workforce administration', 'rippling']],
    ['Do you need integrated IT and device management?', ['Yes, we need integrated IT and device management', 'rippling', 2, true], ['No']],
    ['How do you prefer to compare pricing?', ['Published subscription prices', 'gusto'], ['Customized product proposals']],
    ['Do you employ people internationally?', ['Yes, we employ people internationally', 'rippling', 2, true], ['No']],
  ],
  deel: [
    ['Where are your permanent employees located?', ['United States only', 'gusto'], ['Multiple countries', 'deel', 2]],
    ['Do you need to employ someone abroad without your own local entity?', ['Yes, we need to employ someone abroad without a local entity', 'deel', 2, true], ['No']],
    ['What international contractor service do you require?', ['Primarily payment transfers', 'gusto'], ['Ongoing contracts, invoices and workforce administration', 'deel'], ['None']],
    ['What is your main priority?', ['Predictable domestic payroll expenses', 'gusto'], ['Centralized international workforce management', 'deel']],
  ],
};

const ties = {
  adp: 'Compare equivalent packages and request a written ADP quote.',
  paychex: 'Compare equivalent services and written proposals, including payroll frequency and renewal terms.',
  onpay: 'Compare the plans that cover your states and required services, including the cost of add-ons.',
  rippling: 'Price equivalent payroll and workforce tools, then request an itemized Rippling quote.',
  deel: 'Compare equivalent services separately for domestic payroll, contractor administration and international employment.',
};

function selector(id: PayrollProvider): SelectorConfig {
  const tie = ties[id];
  const [gustoDecision, otherDecision] = drafts[id].decisions;
  const conflicts: SelectorConfig['conflicts'] = id === 'onpay'
    ? [{ answers: [[1, 0], [2, 0]], message: 'You may need separate services. Confirm OnPay’s Form 943 coverage and compare international contractor payments separately.' }]
    : undefined;
  return {
    questions: questions[id].map(([prompt, ...choices]) => ({ prompt, choices: choices.map(([label, providerId, weight, required]) => ({ label, providerId, weight, required })) })),
    recommendations: { gusto: gustoDecision[0] + ' ' + tie, [id]: otherDecision[0] + ' ' + tie },
    tie, conflicts,
  };
}

function evidence(id: PayrollProvider, label: string): [string, string] {
  const term = label.toLowerCase();
  const gusto = term.includes('international contractor') ? 'gusto-contractors'
    : term.includes('employer of record') || term === 'eor' ? 'gusto-eor' : 'gusto-pricing';
  let opponent = 'competitor-pricing';
  if (id === 'adp' && term.includes('support')) opponent = 'competitor-doc-0';
  if (id === 'adp' && term.includes('multi-state')) opponent = 'competitor-doc-1';
  if (id === 'paychex' && term.includes('time tracking')) opponent = 'competitor-doc-1';
  if (id === 'paychex' && term.includes('integration')) opponent = 'competitor-doc-2';
  if (id === 'paychex' && term.includes('support')) opponent = 'competitor-doc-3';
  if (id === 'onpay' && (term.includes('farm') || term.includes('943'))) opponent = 'competitor-doc-1';
  if (id === 'rippling' && !term.includes('price') && !term.includes('pricing')) opponent = 'competitor-doc-0';
  if (id === 'deel' && /contractor|employer of record|eor|global payroll/.test(term)) opponent = 'competitor-doc-0';
  return [gusto, opponent];
}

function outcome([category, selection, reason]: string[], id: PayrollProvider) {
  const normalized = selection.toLowerCase();
  if (normalized === 'gusto') return { category, reason, state: 'winner' as const, providerId: 'gusto' };
  if (normalized === id || normalized === providers[id].name.toLowerCase()) return { category, reason, state: 'winner' as const, providerId: id };
  if (/both|tie/.test(normalized)) return { category, reason, state: 'tie' as const };
  if (/test/.test(normalized)) return { category, reason, state: 'insufficient-evidence' as const };
  return { category, reason, state: 'conditional' as const };
}

export const payrollComparisons = (Object.keys(drafts) as PayrollProvider[]).map(id => {
  const copy = drafts[id];
  const competitor = providers[id];
  const slug = `gusto-vs-${id}`;
  const publishedOn = publicationDates[id];
  const sources = {
    'gusto-pricing': source('Gusto', 'Gusto payroll plans', gustoPricing, 'Published payroll prices and plan features'),
    'gusto-contractors': source('Gusto', 'International contractor payment terms', gustoContractors, 'Fees and eligibility by payment method'),
    'gusto-eor': source('Gusto', 'International employment through Remote', gustoEor, 'The updated international employment arrangement'),
    'competitor-pricing': source(competitor.name, `${competitor.name} pricing and payroll packages`, competitor.pricing, 'Provider pricing and plan information'),
    ...Object.fromEntries(competitor.docs.map(([title, url, claim], index) => [`competitor-doc-${index}`, source(competitor.name, title, url, claim)])),
  };
  const bestFor = copy.overview.find(([label]) => label === 'Best for')!.slice(1);
  const [faq1, faq2, faq3] = copy.faqs;
  const article: FinancialComparison = {
    slug, status: publishedOn ? 'published' : 'draft', publishedOn, title: copy.title, seoTitle: copy.seoTitle, description: copy.description,
    comparisonName: `Gusto vs ${id === 'adp' ? 'ADP' : competitor.name}`,
    intro: copy.introduction.join('\n\n'), category: { slug: 'business', name: 'Business' }, categoryLabel: 'Payroll software',
    author: davidOdoi, rateReviewDays: 7, sources,
    socialImage: { url: `/${slug}/social-card/`, width: 1200, height: 630, alt: copy.title },
    providers: [
      { id: 'gusto', name: 'Gusto', website: 'https://gusto.com/', summary: bestFor[0], limitation: { text: 'Gusto Simple is intended for single-state payroll.' } },
      { id, name: competitor.name, website: competitor.url, summary: bestFor[1], limitation: { text: '' } },
    ],
    sections: copy.sections, quickAnswer: [], useCases: [], faqs: [faq1, faq2, faq3], verdict: copy.verdict,
    matrix: copy.matrix.map(([label, ...values]) => ({
      label,
      cells: values.map((text, index) => ({ text, sources: [evidence(id, label)[index]] })),
    })),
    tools: [],
    related: copy.related.filter(({ href }) => {
      const linkedDraft = (Object.keys(drafts) as PayrollProvider[]).find(provider => href === `/gusto-vs-${provider}/`);
      return process.env.NODE_ENV === 'development' || !linkedDraft || Boolean(publicationDates[linkedDraft]);
    }),
  };

  const gustoPlans = gustoPayroll.map(({ name, base, perEmployee }) => ({ name, monthlyCents: base, perEmployeeCents: perEmployee, source: 'gusto-pricing' }));
  return adaptCommercialComparison(article, {
    payrollCalculator: id, expandableSources: true,
    pricingNote: 'Figures use the supplied U.S. research. Confirm current prices, package availability and renewal terms with each provider.',
    overview: copy.overview.filter(([label]) => label !== 'Best for').map(([label, ...values], index) => ({
      id: `payroll-${index}`, label,
      cells: values.map((value, position) => ({ value, source: evidence(id, label)[position] })),
    })),
    metrics: [], research: { researchedOn: researchDate, evaluation: 'Comparison of documented product terms.', limitations: 'Live payroll and support response times were not tested.' },
    scorecard: copy.scorecard.map(row => outcome(row, id)),
    providers: [
      { id: 'gusto', bestFor: bestFor[0], decision: copy.decisions[0], benefits: copy.tradeoffs[0][0], drawbacks: copy.tradeoffs[0][1],
        pricing: { entry: gustoPlans[0], automation: gustoPlans[1], advanced: gustoPlans[2] }, featureMetrics: {} },
      { id, bestFor: bestFor[1], decision: copy.decisions[1], benefits: copy.tradeoffs[1][0], drawbacks: copy.tradeoffs[1][1],
        pricing: { entry: { ...competitor.plan, source: 'competitor-pricing' } }, featureMetrics: {} },
    ],
    selector: selector(id),
  });
});

export function getPayrollComparison(slug: string) {
  return payrollComparisons.find(article => article.slug === slug && (article.status === 'published' || process.env.NODE_ENV === 'development'));
}
