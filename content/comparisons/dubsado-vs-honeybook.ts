import type { BusinessCostInputs, FinancialComparison, PaymentMethod, ProviderProfile, SourceReference, SubscriptionPlan } from '@/lib/financial-comparison';
import { businessSoftwareCost, paymentCostCents } from '@/lib/financial-comparison-calculations';
import { dubsadoCopy } from './dubsado-vs-honeybook-article';

const researchedOn = '2026-12-05';
const official = (provider: string, title: string, url: string, product: string, claim: string, qualifications?: string, effectiveOn?: string): SourceReference =>
  ({ provider, title, url, product, claim, researchedOn, qualifications, effectiveOn });

const sources = {
  'dubsado-pricing': official('Dubsado', 'Dubsado pricing', 'https://www.dubsado.com/pricing', 'Starter and Premier', 'Standard monthly and annual subscriptions, team and brand terms', 'The supplied new-subscriber pricing took effect on December 1, 2025. Verify how user counts apply before modeling team add-ons.', '2025-12-01'),
  'dubsado-plans': official('Dubsado', 'Dubsado plan details', 'https://www.dubsado.com/llm-info', 'US software plans', 'Client management, automation, forms and integrations'),
  'dubsado-payments': official('Dubsado', 'Dubsado Payments processing fees', 'https://help.dubsado.com/en/articles/15920643-dubsado-payments-processing-fees', 'US Dubsado Payments', 'Domestic and international card fees, ACH cap and separate service charges'),
  'dubsado-processors': official('Dubsado', 'Supported payment processors', 'https://help.dubsado.com/en/articles/15920623-connect-a-payment-processor-with-dubsado-payments-square-or-paypal', 'Payment processor options', 'Dubsado Payments, Square and PayPal availability'),
  'honeybook-pricing': official('HoneyBook', 'HoneyBook pricing', 'https://www.honeybook.com/pricing', 'Starter, Essentials and Premium', 'Standard renewal subscription rates and plan features', 'Confirm checkout and renewal amounts. Some promotional pages and older team or scheduling documentation differ.'),
  'honeybook-fees': official('HoneyBook', 'HoneyBook payment fees', 'https://www.honeybook.com/blog/honeybook-payment-fees', 'US HoneyBook payment processing', 'Standard online card, stored-card and ACH rates'),
  'honeybook-tap': official('HoneyBook', 'Tap to Pay', 'https://help.honeybook.com/en/articles/13776128-accept-in-person-payments-with-tap-to-pay', 'Eligible US Tap to Pay', 'In-person payments only'),
  'honeybook-timing': official('HoneyBook', 'Payment processing times', 'https://help.honeybook.com/en/articles/2209043-payment-statuses-processing-times', 'Payment processing', 'Settlement times and expedited payouts'),
  'honeybook-balance': official('HoneyBook', 'HoneyBook Balance payments', 'https://help.honeybook.com/en/articles/8107965-how-payments-are-different-with-a-honeybook-balance-account', 'HoneyBook Balance', 'Separate payout rules for Balance accounts'),
};

function plan(id: string, name: string, monthlyCents: number, annualCents: number, source: keyof typeof sources) {
  return { id, name, monthlyCents, annualCents, source, currency: 'USD', researchedOn, verification: 'supplied' } satisfies SubscriptionPlan & { source: string; currency: 'USD'; researchedOn: string; verification: string };
}
function method(id: string, label: string, basisPoints: number, fixedCents: number, source: keyof typeof sources, capCents?: number) {
  return { id, label, basisPoints, fixedCents, capCents, source, currency: 'USD', researchedOn, verification: 'supplied' } satisfies PaymentMethod & { source: string; currency: 'USD'; researchedOn: string; verification: string };
}

const dubsadoAch = method('ach', 'US ACH', 80, 0, 'dubsado-payments', 500);
const honeybookAch = method('ach', 'US ACH', 150, 0, 'honeybook-fees');
const dubsadoStarter = plan('starter', 'Starter', 3500, 33500, 'dubsado-pricing');
const dubsadoPremier = plan('premier', 'Premier', 5500, 52500, 'dubsado-pricing');
const honeybookStarter = plan('starter', 'Starter', 3600, 34800, 'honeybook-pricing');
const honeybookEssentials = plan('essentials', 'Essentials', 5900, 58800, 'honeybook-pricing');
const honeybookPremium = plan('premium', 'Premium', 12900, 130800, 'honeybook-pricing');

export const softwareProviders = [
  { name: 'Dubsado', plans: [dubsadoStarter, dubsadoPremier], defaultPlan: dubsadoPremier.id,
    methods: [dubsadoAch, method('domestic', 'Online domestic card', 290, 30, 'dubsado-payments'), method('international', 'International card', 440, 30, 'dubsado-payments')] },
  { name: 'HoneyBook', plans: [honeybookStarter, honeybookEssentials, honeybookPremium], defaultPlan: honeybookEssentials.id,
    methods: [honeybookAch, method('domestic', 'Online manually entered Visa or Mastercard', 290, 25, 'honeybook-fees'),
      method('stored', 'Amex, Discover or stored card', 340, 9, 'honeybook-fees'), method('tap', 'Eligible in-person Tap to Pay', 270, 10, 'honeybook-tap')] },
] satisfies BusinessCostInputs;

const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n / 100).replace(/\.00$/, '');
const achDisplay = (method: PaymentMethod) => `${method.basisPoints / 100}%${method.capCents === undefined ? '' : `, capped at ${money(method.capCents)}`}`;

const dubsado: ProviderProfile = {
  id: 'dubsado', name: 'Dubsado', website: 'https://www.dubsado.com/', accent: 'orange', summary: 'Client management software with customizable workflows and multiple processor options.',
  metrics: [
    { label: 'Starter monthly', display: money(dubsadoStarter.monthlyCents), source: dubsadoStarter.source },
    { label: 'Starter annually', display: money(dubsadoStarter.annualCents), source: dubsadoStarter.source },
    { label: 'Premier annually', display: money(dubsadoPremier.annualCents), source: dubsadoPremier.source },
    { label: 'US ACH processing', display: achDisplay(dubsadoAch), source: dubsadoAch.source },
  ],
  limitation: { text: 'Automation, the full scheduler and key integrations require Premier. Team and extra-brand charges depend on your setup.', sources: ['dubsado-pricing', 'dubsado-plans'] },
};
const honeybook: ProviderProfile = {
  id: 'honeybook', name: 'HoneyBook', website: 'https://www.honeybook.com/', accent: 'green', summary: 'Client management, booking, interactive documents and payments in one platform.',
  metrics: [
    { label: 'Starter monthly', display: money(honeybookStarter.monthlyCents), source: honeybookStarter.source },
    { label: 'Starter annually', display: money(honeybookStarter.annualCents), source: honeybookStarter.source },
    { label: 'Essentials annually', display: money(honeybookEssentials.annualCents), source: honeybookEssentials.source },
    { label: 'US ACH processing', display: achDisplay(honeybookAch), source: honeybookAch.source },
  ],
  limitation: { text: 'Workflow automation requires Essentials or Premium. Checkout promotions can differ from standard renewal prices.', sources: ['honeybook-pricing'] },
};
const displays = new Map<number, [string, string]>([
  [0, [money(dubsadoStarter.annualCents), money(honeybookStarter.annualCents)]],
  [1, [money(dubsadoStarter.monthlyCents), money(honeybookStarter.monthlyCents)]],
  [2, [money(dubsadoPremier.annualCents), money(honeybookEssentials.annualCents)]],
  [9, [achDisplay(dubsadoAch), achDisplay(honeybookAch)]],
]);
const achExample = {
  caption: 'Estimated US ACH fees by individual payment size',
  rows: [['Individual payment', 'Dubsado Payments', 'HoneyBook'], ...[25000, 50000, 100000, 250000, 500000].map(amount =>
    [money(amount), money(paymentCostCents(amount, dubsadoAch)!), money(paymentCostCents(amount, honeybookAch)!)]),
  ],
};
const annualExample = [dubsadoPremier, honeybookEssentials].map((plan, index) => businessSoftwareCost({
  plan, billing: 'annual', groups: [{ amountCents: 250000, count: 24, method: index === 0 ? dubsadoAch : honeybookAch }],
  additionalCents: 0, firstYearDiscountCents: 0,
})!);

export const dubsadoVsHoneyBook: FinancialComparison = {
  ...dubsadoCopy,
  slug: 'dubsado-vs-honeybook', status: 'published', publishedOn: '2026-12-05', categoryLabel: 'Business software comparison', category: { name: 'Business', slug: 'business' },
  seoTitle: 'Dubsado vs HoneyBook 2026: Pricing, Features & Fees',
  description: 'Compare Dubsado vs HoneyBook on pricing, CRM features, invoicing, automation and payment processing fees to find the right business management software.',
  author: { name: 'MicroFinancePost', path: '/about/' }, rateReviewDays: 7,
  economicNotice: 'Prices use the supplied December 5, 2026 US research and exclude introductory offers. Independent verification is pending.',
  providers: [dubsado, honeybook], sources, businessCost: softwareProviders,
  matrix: dubsadoCopy.matrix.map(([label, first, second], index) => {
    const [a, b] = displays.get(index) ?? [first, second];
    return { label, equivalent: [3, 4, 5, 12].includes(index), cells: [
      { text: a, sources: [index === 9 ? 'dubsado-payments' : index === 8 ? 'dubsado-processors' : 'dubsado-pricing'] },
      { text: b, sources: [index === 9 ? 'honeybook-fees' : 'honeybook-pricing'] },
    ] };
  }),
  matrixNote: { ...dubsadoCopy.matrixNote, sources: ['dubsado-pricing', 'honeybook-pricing', 'dubsado-payments', 'honeybook-fees'] },
  sections: dubsadoCopy.sections.map(section => {
    if (section.id === 'dubsado-vs-honeybook-pricing' && section.blocks) {
      let planGroup = 0;
      return { ...section, blocks: section.blocks.map(block => {
        if (!('rows' in block) || !block.rows) return block;
        const provider = softwareProviders[planGroup++];
        return { ...block, rows: [block.rows[0], ...provider.plans.map(plan => [
          plan.name, `${money(plan.monthlyCents)}/month`, `${money(plan.annualCents)}/year`, money(plan.monthlyCents * 12 - plan.annualCents),
        ])] };
      }) };
    }
    if (section.id === 'how-much-could-dubsado-save-on-large-invoices' && section.blocks) {
      return { ...section, blocks: [...section.blocks.map(block => !('rows' in block) || !block.rows ? block : {
        ...block,
        rows: [block.rows[0], ...([['Annual subscription', 'subscription'], ['ACH processing', 'processing'], ['Combined annual cost', 'total']] as const)
          .map(([label, key]) => [label, ...annualExample.map(result => money(result[key]))])],
      }), achExample] };
    }
    return section;
  }),
  useCases: [
    { label: 'Large ACH invoices', explanation: 'Compare the capped per-payment charge against the proportional bank transfer fee using your actual invoice sizes.', sources: ['dubsado-payments', 'honeybook-fees'] },
    { label: 'Customized workflows', explanation: 'Compare Dubsado Premier against the HoneyBook plans that support automation, then test your intake and follow-up steps.', sources: ['dubsado-pricing', 'honeybook-pricing'] },
    { label: 'Client booking', explanation: 'Compare how leads receive proposals, schedule appointments, sign contracts and pay deposits without leaving the client workflow.', sources: ['dubsado-plans', 'honeybook-pricing'] },
    { label: 'Teams and multiple brands', explanation: 'Confirm which seats and brands a plan includes. Older documentation and current pricing can differ.', sources: ['dubsado-pricing', 'honeybook-pricing'] },
  ],
  tools: ['gross-margin-calculator'],
  related: [{ label: 'Best Invoicing Software for Small Businesses', href: '/best-invoicing-software-for-small-businesses/' }],
};
