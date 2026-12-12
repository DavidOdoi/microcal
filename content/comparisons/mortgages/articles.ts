import { davidOdoi } from '@/lib/editorial';
import type { FinancialComparison, ProviderPair, SourceReference } from '@/lib/financial-comparison';
import type { SelectorConfig } from '@/lib/commercial-comparison';
import drafts from './articles.json';

const category = { name: 'Mortgages', slug: 'mortgages' };
const checkedOn = '2026-12-12';

type Option = { id: string; bestFor: string; decision: string; benefits: string[]; drawbacks: string[] };
type Tool = NonNullable<FinancialComparison['mortgageTool']>;
const option = (id: string, bestFor: string, decision: string, benefits: string[], drawbacks: string[]): Option =>
  ({ id, bestFor, decision, benefits, drawbacks });
const choice = (label: string, providerId?: string, note?: string) => ({ label, providerId, note });
const question = (prompt: string, ...choices: SelectorConfig['questions'][number]['choices']) => ({ prompt, choices });

const configs: Record<Tool, { options: ProviderPair<Option>; questions: SelectorConfig['questions']; guidance: string }> = {
  apr: {
    options: [
      option('interest-rate', 'Understanding scheduled payments', 'Monthly affordability and upfront cash are your first concerns.',
        ['Determines scheduled interest and principal-and-interest payments.', 'Makes it easier to compare required payments on similar terms.'], ['Excludes prepaid charges.', 'A low rate can require more cash upfront.']),
      option('apr', 'Comparing annualized financing costs', 'You are comparing similar offers and expect to keep the loan for many years.',
        ['Accounts for applicable finance charges.', 'Provides a standardized point of comparison.'], ['Does not measure the cost of holding a loan for just a few years.', 'Loan structures and excluded costs still matter.']),
    ],
    questions: [
      question('How long might you keep the loan?', choice('Only a few years', 'interest-rate', 'Compare upfront charges plus interest during your shorter holding period.'), choice('Most of the term', 'apr')),
      question('How much cash is available for upfront fees?', choice('Limited', 'interest-rate'), choice('Enough to compare paying points', 'apr')),
      question('What loan structures are you comparing?', choice('Similar fixed-rate loans', 'apr'), choice('Adjustable rates or different structures', undefined, 'Compare reset terms and payment risks separately.')),
      question('What matters most right now?', choice('Required monthly payment', 'interest-rate'), choice('Full-term borrowing expense', 'apr')),
    ],
    guidance: 'Request comparable official Loan Estimates and compare fees, monthly payments and borrowing costs over your own holding period.',
  },
  term: {
    options: [
      option('short-term', 'Faster scheduled payoff', 'The higher required payment fits comfortably alongside savings and other obligations.',
        ['Faster principal repayment at the same rate.', 'Lower scheduled interest when the rates are equal.'], ['Higher contractual payment at the same rate.', 'Less monthly flexibility.']),
      option('long-term', 'Lower required payment', 'A lower required payment gives your household useful cash-flow flexibility.',
        ['Lower scheduled payment at the same rate.', 'Can support voluntary principal payments when permitted.'], ['More lifetime interest at the same rate.', 'Slower scheduled principal repayment.']),
    ],
    questions: [
      question('How would the higher required payment fit your budget?', choice('Comfortably, with savings left over', 'short-term'), choice('It would strain cash flow', 'long-term')),
      question('How stable is your household income?', choice('Relatively stable', 'short-term'), choice('Variable or uncertain', 'long-term')),
      question('Which repayment timeline do you prefer?', choice('A faster scheduled payoff', 'short-term'), choice('A longer contractual term', 'long-term')),
      question('How important is monthly flexibility?', choice('An essential priority', 'long-term'), choice('Less important than faster payoff', 'short-term')),
    ],
    guidance: 'Use actual rates and include insurance, taxes, reserves and other obligations before judging affordability.',
  },
  recast: {
    options: [
      option('recast', 'Keeping the original rate and term', 'You have cash for principal reduction and your servicer confirms eligibility.',
        ['Can lower the required payment while keeping the rate and remaining term.', 'Typically avoids a new loan.'], ['Requires eligible principal reduction and servicer approval.', 'Reduces access to the cash paid toward principal.']),
      option('refinance', 'Changing the rate or loan term', 'A written new offer meaningfully improves the terms after fees.',
        ['May secure a lower rate or a different loan term.', 'Can replace an unsuitable loan structure.'], ['New closing costs and underwriting may apply.', 'Resetting the term can increase total interest.']),
    ],
    questions: [
      question('Does the servicer allow recasting?', choice('Confirmed for this loan', 'recast'), choice('No or unknown', undefined, 'Confirm the servicer’s requirements before assuming a recast.')),
      question('Is cash available for principal reduction?', choice('Yes, after keeping reserves', 'recast'), choice('Limited cash', 'refinance')),
      question('How does the quoted refinancing rate compare?', choice('Meaningfully lower after fees', 'refinance'), choice('Similar or higher', 'recast')),
      question('What is the main goal?', choice('Lower required monthly payments', 'recast'), { ...choice('Faster repayment', 'extra-principal'), weight: 4 }),
    ],
    guidance: 'Confirm recast eligibility and refinance terms in writing. Check your cash reserves and whether extra payments are permitted.',
  },
  biweekly: {
    options: [
      option('biweekly', 'Making an extra annual payment', 'The additional annual principal fits your budget and your servicer applies it as intended.',
        ['Can shorten payoff and reduce interest when more principal is paid.', 'May align with a biweekly payroll cycle.'], ['Requires more total payments each year.', 'Posting rules and program fees can change results.']),
      option('monthly', 'Keeping the required schedule', 'Standard payments leave more room for reserves or occasional extra principal.',
        ['Keeps the contractual monthly schedule.', 'Lets eligible borrowers make voluntary principal payments independently.'], ['No acceleration from timing alone.', 'Voluntary payments require follow-through.']),
    ],
    questions: [
      question('How frequently does your household receive income?', choice('Every two weeks', 'biweekly'), choice('Monthly, irregularly or twice a month', 'monthly')),
      question('Can you afford one extra payment each year?', choice('Yes', 'biweekly'), choice('Not reliably', 'monthly')),
      question('Has your servicer confirmed the arrangement?', choice('Yes', 'biweekly'), choice('No or unknown', 'monthly', 'Confirm partial-payment treatment before changing your schedule.')),
      question('How do you prefer to pay extra?', choice('Automatically under an approved plan', 'biweekly'), choice('Voluntarily when it fits', 'monthly')),
    ],
    guidance: 'Keep making required payments unless your servicer has confirmed an alternative arrangement.',
  },
  invest: {
    options: [
      option('mortgage-first', 'Reducing fixed-rate debt', 'You prefer relatively predictable interest savings and have adequate liquid reserves.',
        ['Reduces outstanding debt directly.', 'Avoids future mortgage interest on principal repaid early.'], ['Ties cash up in home equity.', 'Can give up potential investment growth or applicable tax benefits.']),
      option('invest-first', 'Seeking long-term investment growth', 'You can accept market declines and have a long time horizon.',
        ['Can diversify assets beyond home equity.', 'Offers potential long-term growth.'], ['Returns are uncertain and can be negative.', 'Mortgage payments continue on the scheduled timeline.']),
    ],
    questions: [
      question('What benefit matters more?', choice('Predictable debt reduction', 'mortgage-first'), choice('Potential long-term growth', 'invest-first')),
      question('How long can the additional money stay invested?', choice('Many years', 'invest-first'), choice('I may need it soon', undefined, 'Keep near-term cash available before choosing either strategy.')),
      question('How would you respond to a significant market decline?', choice('I prefer avoiding that exposure', 'mortgage-first'), choice('I can tolerate temporary losses', 'invest-first')),
      question('How important is reducing the mortgage balance soon?', choice('Very important', 'mortgage-first'), choice('Less important than diversification', 'invest-first')),
    ],
    guidance: 'Compare the same monthly budget under multiple returns, keeping liquidity, fees and applicable taxes in view.',
  },
  broker: {
    options: [
      option('broker', 'Shopping participating lenders', 'You want to compare multiple lenders through a single contact.',
        ['May compare programs across participating lenders.', 'Can help explain available options.'], ['A broker’s network does not cover every lender.', 'Compensation and offer terms vary.']),
      option('direct', 'Evaluating one institution directly', 'A bank or credit union you already use can provide a competitive written offer.',
        ['Direct access to that institution’s programs.', 'Lets you evaluate its service and documented terms.'], ['Usually limited to one lender’s products.', 'You need to request other offers separately.']),
    ],
    questions: [
      question('How would you like to shop?', choice('Several participating lenders through one contact', 'broker'), choice('Directly with selected institutions', 'direct')),
      question('Is there a bank or credit union you want to consider?', choice('Yes', 'direct'), choice('No preference', 'broker')),
      question('Do you want help comparing programs for complex circumstances?', choice('Yes', 'broker'), choice('I already know which program I want to evaluate', 'direct')),
      question('Do you have comparable written Loan Estimates?', choice('Yes', undefined, 'Compare the written APR, fees, credits and loan terms.'), choice('Not yet', undefined, 'Request comparable written offers before deciding.')),
    ],
    guidance: 'Compare formal Loan Estimates across channels. No channel guarantees approval, a lower rate or a faster closing.',
  },
  insurance: {
    options: [
      option('mortgage-insurance', 'Financing a purchase with a smaller down payment', 'Check which premiums your loan program requires and when they may end.',
        ['May allow an eligible purchase with a smaller down payment.', 'Some conventional PMI can be canceled.'], ['Adds to financing costs.', 'Protects the lender against some losses.']),
      option('home-insurance', 'Protecting the home and belongings', 'Compare coverage limits, exclusions and deductibles across quotes.',
        ['Can cover insured property damage and personal liability.', 'Can cover some additional living expenses.'], ['Coverage limits, deductibles and exclusions apply.', 'Flood and earthquake risks may require separate coverage.']),
    ],
    questions: [
      question('What risk are you trying to understand?', choice('Losses to the lender after default', 'mortgage-insurance'), choice('Property damage or personal liability', 'home-insurance')),
      question('What cost are you reviewing?', choice('A premium from the lender', 'mortgage-insurance'), choice('A property policy quotation', 'home-insurance')),
    ],
    guidance: 'Review the financing disclosures and insurance policy separately. The same home purchase can require both.',
  },
  'credit-union': {
    options: [
      option('credit-union', 'Eligible members comparing local or specialized offers', 'Review the actual credit union Loan Estimate and membership conditions.',
        ['May offer member programs or locally focused service.', 'Can provide a competitive written offer.'], ['Membership rules apply.', 'Product availability and geographic coverage vary.']),
      option('bank', 'Borrowers evaluating bank programs and relationship benefits', 'Review the actual bank Loan Estimate and relationship requirements.',
        ['May offer broad product selection or relationship benefits.', 'Can provide a competitive written offer.'], ['Fees and rates vary considerably.', 'Relationship benefits may have conditions.']),
    ],
    questions: [
      question('Which program can you access?', choice('A credit union membership offer', 'credit-union'), choice('A specific bank program', 'bank'), choice('Comparable offers from both')),
      question('Which offer is better on your own figures?', choice('The credit union offer', 'credit-union'), choice('The bank offer', 'bank'), choice('I still need written estimates')),
    ],
    guidance: 'Use comparable written terms and evaluate your own holding period, closing deadline and cash to close.',
  },
  equity: {
    options: [
      option('home-equity-loan', 'A known borrowing amount and a scheduled payment', 'A fixed-rate lump-sum loan can suit a defined expense.',
        ['Can provide a fixed repayment schedule.', 'Can preserve the terms of an existing first mortgage.'], ['The home secures the loan.', 'Interest generally applies to the full amount borrowed at closing.']),
      option('second-mortgage', 'Understanding lien priority across products', 'Evaluate the specific product, including whether a HELOC fits uneven spending.',
        ['Can describe a home equity loan, HELOC or another junior lien.', 'May keep an existing first mortgage in place.'], ['Creates a separate secured obligation.', 'Payments can vary by product.']),
    ],
    questions: [
      question('When do you need the funds?', choice('A known amount now', 'home-equity-loan'), choice('As expenses arise', 'second-mortgage')),
      question('Do you already have a mortgage?', choice('Yes', 'second-mortgage'), choice('No', undefined, 'An equity loan may take first-lien position on a home you own outright.')),
    ],
    guidance: 'Compare actual equity products and review their secured repayment obligations. A home equity loan can itself be a second mortgage.',
  },

};

const tools: Tool[] = ['apr', 'term', 'recast', 'biweekly', 'invest', 'broker', 'insurance', 'credit-union', 'equity'];
const exampleMetrics: Partial<Record<Tool, { label: string; values: ProviderPair<string> }>> = {
  term: { label: 'Illustrative monthly principal and interest on $300,000 at 6%', values: ['$2,149.29', '$1,798.65'] },
  recast: { label: 'Illustrative monthly principal and interest after a $50,000 contribution', values: ['$1,688.02', '$1,535.22'] },
  biweekly: { label: 'Illustrative lifetime interest on $300,000 at 6%', values: ['$273,849.21', '$347,514.57'] },
  invest: { label: 'Illustrative investment balances after 30 years at 6% effective annual return', values: ['$496,830.39', '$487,256.49'] },
  broker: { label: 'Illustrative costs over five years', values: ['$96,082.16', '$92,840.82'] },
};
const labels = ['Mortgage APR vs Interest Rate', '20-Year vs 30-Year Mortgage', 'Mortgage Recast vs Refinance', 'Biweekly vs Monthly Mortgage Payments', 'Pay Off Mortgage vs Invest Calculator', 'Mortgage Broker vs Loan Officer', 'Mortgage Insurance vs Home Insurance', 'Credit Union vs Bank Mortgage', 'Home Equity Loan vs Second Mortgage'];

export const mortgageComparisons: FinancialComparison[] = drafts.map((draft, index) => {
  const tool = tools[index];
  const { options, questions, guidance } = configs[tool];
  const [[, left, right], ...matrix] = draft.matrix;
  const sources = Object.fromEntries(draft.references.map((item, referenceIndex): [string, SourceReference] => [
    String(referenceIndex + 1), { ...item, provider: new URL(item.url).hostname.replace(/^www\./, ''), product: draft.title },
  ]));
  const profiles = options.map((item, i) => ({
    id: item.id, name: [left, right][i], website: draft.references[0].url, summary: item.bestFor,
    limitation: { text: item.drawbacks[0] },
  }));
  const scorecardRows = draft.scorecard.length ? draft.scorecard : [
    ['Scheduled monthly mortgage payment', 'The contractual interest rate determines the scheduled payment.'],
    ['Annualized financing expense', 'APR accounts for eligible financing charges.'],
    ['Short holding period', 'Compare upfront fees plus interest through the same payoff month.'],
  ];
  const articles = drafts.filter(item => item.slug !== draft.slug);
  const example = exampleMetrics[tool];
  const research = 'Illustrative assumptions for educational comparison. Source notes and calculation methods are listed below.';
  const commercial: NonNullable<FinancialComparison['commercial']> = {
    providers: options.map(item => ({ ...item, bestFor: item.bestFor, decision: [item.decision], pricing: { entry: {
      name: item.bestFor, priceLabel: 'Illustrative scenario', source: '1',
    } }, featureMetrics: {} })),
    metrics: [],
    pricingNote: research,
    research: { researchedOn: checkedOn, evaluation: 'Supplied editorial research and modeled numerical examples.', limitations: 'No lender quotations or individualized eligibility checks.' },
    overview: [
      ...(example ? [{ id: 'illustrative-cost', label: example.label, cells: example.values.map(value => ({ value })) }] : []),
      ...matrix.map(([label, ...cells], rowIndex) => ({ id: String(rowIndex), label, cells: cells.map(value => ({ value })) })),
    ],
    scorecard: scorecardRows.map(([title, reason]) => ({ category: title, state: 'assessment', reason })),
    selector: {
      questions,
      recommendations: {
        ...Object.fromEntries(options.map(item => [item.id, item.decision])),
        ...(tool === 'recast' ? { 'extra-principal': 'Ask your servicer how to allocate extra principal and compare keeping the existing payment with the recast and refinance alternatives.' } : {}),
      },
      tie: 'Compare the relevant scenarios using the same assumptions, then check your written loan terms.',
      guidance,
      ...(tool === 'recast' ? { conflicts: [{
        answers: [[0, 1], [3, 0]], heading: 'Confirm your recast options',
        message: 'A recast may be unavailable. Ask the servicer before relying on a lower recast payment, and compare any written refinance offer.',
      }] } : {}),
    },
  };
  return {
    ...draft, path: draft.path, comparisonName: labels[index], status: 'published', category, categoryLabel: 'Mortgage comparison',
    author: davidOdoi, publishedOn: checkedOn, rateReviewDays: 90, mortgageTool: tool,
    providers: [profiles[0], profiles[1]], matrix: [], sources, commercial, useCases: [],
    sections: draft.sections.map(section => index < 6 && section.id === 'calculation-methodology' ? {
      ...section,
      paragraphs: [{ text: `The illustrative calculation examples were checked on ${checkedOn} using the shared mortgage amortization model.` }],
    } : section),
    faqs: [draft.faqs[0], draft.faqs[1], draft.faqs[2]],
    tools: ['mortgage-calculator', 'refinance-calculator', 'mortgage-extra-payment-calculator', 'debt-to-income-ratio-calculator',
      ...(tool === 'invest' ? ['compound-interest-calculator', 'investment-return-calculator'] : [])],
    related: [
      ...articles.map(item => ({ label: labels[drafts.indexOf(item)], href: item.path })),
      { label: 'State mortgage calculators', href: '/mortgages/' },
    ],
  };
});

export function getMortgageComparison(slug: string) {
  return mortgageComparisons.find(article => article.slug === slug);
}
