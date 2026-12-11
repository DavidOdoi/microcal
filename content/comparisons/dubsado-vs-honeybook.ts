import { adaptCommercialComparison, type CommercialComparison } from '@/lib/commercial-comparison';
import { davidOdoi } from '@/lib/editorial';
import type { FinancialComparison } from '@/lib/financial-comparison';
import { dubsadoCopy } from './dubsado-vs-honeybook-article';

const sources = {
  'dubsado-pricing': { provider: 'Dubsado', title: 'Pricing and plan comparison', url: 'https://www.dubsado.com/pricing', product: 'Starter and Premier', claim: 'Standard subscriptions, plan inclusions and trial.' },
  'honeybook-pricing': { provider: 'HoneyBook', title: 'Pricing and plans', url: 'https://www.honeybook.com/pricing', product: 'Starter, Essentials and Premium', claim: 'Standard U.S. monthly prices, features by plan and advertised trial.', qualifications: 'Review the checkout total and renewal terms for any promotion.' },
  'dubsado-workflows': { provider: 'Dubsado', title: 'Create a flow template', url: 'https://help.dubsado.com/en/articles/15668755-create-a-flow-template', product: 'Premier', claim: 'How to configure workflow actions, triggers and approvals.' },
  'dubsado-payments': { provider: 'Dubsado', title: 'Dubsado Payments processing fees', url: 'https://help.dubsado.com/en/articles/15920643-dubsado-payments-processing-fees', product: 'US Dubsado Payments', claim: 'U.S. card and bank payment fees.' },
  'honeybook-fees': { provider: 'HoneyBook', title: 'Payment processing fees', url: 'https://www.honeybook.com/blog/honeybook-payment-fees', product: 'U.S. payment processing', claim: 'Source cited for the supplied card and ACH fee assumptions.' },
  'honeybook-timing': { provider: 'HoneyBook', title: 'Payment statuses and processing times', url: 'https://help.honeybook.com/en/articles/2209043-payment-statuses-processing-times', product: 'US HoneyBook payment processing', claim: 'Processing time by payment method.' },
  'dubsado-trial': { provider: 'Dubsado', title: 'Start your free trial', url: 'https://help.dubsado.com/en/articles/13473237-start-your-free-trial', product: 'Dubsado trial', claim: 'Advertised new customer trial.' },
};

const matrix = [
  ['Client and project management', 'Both plans', 'All plans', 'included'],
  ['Invoicing', 'Both plans', 'All plans', 'included'],
  ['Client portal', 'Both plans', 'All plans', 'included'],
  ['Active lead forms on Starter', 'One', 'Up to two', 'conditional'],
  ['Appointment scheduling', 'Premier', 'Essentials and Premium', 'higher-plan'],
  ['Workflow automation', 'Premier', 'Essentials and Premium', 'higher-plan'],
  ['QuickBooks integration', 'Premier', 'Essentials and Premium', 'higher-plan'],
  ['Xero integration', 'Premier', '', 'higher-plan'],
  ['Team access', 'Depends on plan and team setup', 'Unlimited team members on Premium', 'conditional'],
] as const;

const article: FinancialComparison = {
  ...dubsadoCopy,
  sections: dubsadoCopy.sections.map(section => ({
    ...section,
    navigationLabel: ({
      'workflow-automation': 'Features and automation',
      'ease-of-use-and-setup': 'Ease of use',
      integrations: 'Integrations',
    } as Record<string, string>)[section.id],
  })),
  slug: 'dubsado-vs-honeybook',
  status: 'published',
  publishedOn: '2026-12-05',
  updatedOn: '2026-12-11',
  categoryLabel: 'Business software',
  category: { name: 'Business', slug: 'business' },
  title: 'Dubsado vs HoneyBook: Which Is Better for Your Business?',
  seoTitle: 'Dubsado vs HoneyBook (2026): Which Is Better?',
  description: 'Compare Dubsado vs HoneyBook on pricing, automation, invoicing, scheduling and client management to find the right CRM for your small business.',
  intro: 'Dubsado and HoneyBook both bring client records, invoices and scheduling into one workspace. Dubsado Premier is worth a look if you use Xero or want different automated workflows for different services. HoneyBook Starter is a good starting point if your immediate priorities are proposals, contracts and multiple lead forms. Compare the plan you would actually use, including the payment fees you expect to pay. For example, a photographer collecting a few large bank transfers faces a different cost trade-off from a consultant taking smaller card payments throughout the month.',
  author: davidOdoi,
  socialImage: {
    url: '/dubsado-vs-honeybook/social-card/',
    width: 1200,
    height: 630,
    alt: 'MicroFinancePost comparison of Dubsado and HoneyBook on pricing, payments and workflows',
  },
  rateReviewDays: 7,
  providers: [
    { id: 'dubsado', name: 'Dubsado', website: 'https://www.dubsado.com/', summary: 'Client management with customizable workflows.', limitation: { text: 'Automation requires Premier.' } },
    { id: 'honeybook', name: 'HoneyBook', website: 'https://www.honeybook.com/', summary: 'Proposals, client management and booking in one platform.', limitation: { text: 'Automation requires Essentials or Premium.' } },
  ],
  sources,
  matrix: matrix.map(([label, dubsado, honeybook, state]) => ({
    label,
    equivalent: state === 'included',
    cells: [
      { text: dubsado, sources: ['dubsado-pricing'], state },
      { text: honeybook, sources: honeybook ? ['honeybook-pricing'] : [], state: honeybook ? state : undefined },
    ],
  })),
  quickAnswer: [],
  useCases: [],
  tools: [],
  related: [{ label: 'Best Invoicing Software for Small Businesses', href: '/best-invoicing-software-for-small-businesses/' }],
};

const presentation = {
  pricingNote: 'The prices, trials and payment fees use supplied U.S. research. Independent confirmation of current provider terms is still outstanding. Check the latest pricing and payment disclosures before subscribing.',
  pricingNotes: ['The annual subscription figures are supplied examples. Check the checkout and renewal terms, especially for HoneyBook promotions.'],
  metrics: [
    { id: 'projects', label: 'Client and project allowance' },
    { id: 'trial', label: 'Free trial' },
  ],
  providers: [
    {
      id: 'dubsado', bestFor: 'For customized client workflows',
      pricing: {
        entry: { name: 'Starter', monthlyCents: 3500, annualCents: 33500, source: 'dubsado-pricing' },
        automation: { name: 'Premier', monthlyCents: 5500, annualCents: 52500, source: 'dubsado-pricing' },
      },
      featureMetrics: {
        projects: { value: 'Unlimited', note: 'Both paid plans', source: 'dubsado-pricing' },
        trial: { value: '21 days', note: 'New customer trial', source: 'dubsado-trial' },
      },
      decision: ['Your offers need different intake forms, approvals or follow-ups. Look at Premier for configurable workflows.', 'Your books are in Xero and you want a documented integration on the automation plan.'],
      benefits: ['Lower standard monthly subscription prices', 'Detailed workflow configuration', 'QuickBooks and Xero integrations on Premier', 'Published ACH processing fee cap for U.S. merchants', 'Unlimited clients and projects'],
      drawbacks: ['Automation requires Premier', 'Starter supports one active lead form', 'Customized workflows require setup', 'Payment availability varies by country'],
    },
    {
      id: 'honeybook', bestFor: 'For integrated booking and client documents',
      pricing: {
        entry: { name: 'Starter', monthlyCents: 3600, annualCents: 34800, source: 'honeybook-pricing' },
        automation: { name: 'Essentials', monthlyCents: 5900, annualCents: 58800, source: 'honeybook-pricing' },
        advanced: { name: 'Premium', monthlyCents: 12900, source: 'honeybook-pricing' },
      },
      featureMetrics: {
        projects: { value: 'Unlimited', note: 'All paid plans', source: 'honeybook-pricing' },
        trial: { value: '30 days', note: 'Advertised trial', source: 'honeybook-pricing' },
      },
      decision: ['Your process centers on sending a proposal, getting a signature and collecting a deposit.', 'You need two intake forms on Starter, such as separate forms for weddings and corporate events.'],
      benefits: ['Integrated proposals and contracts', 'Unlimited clients and projects', 'Two lead forms on Starter', 'Longer advertised free trial', 'Unlimited team members on Premium'],
      drawbacks: ['Automation requires Essentials or Premium', 'Standard monthly entry and automation prices are higher', 'ACH payouts can take several business days', 'Check promotional and renewal terms at checkout'],
    },
  ],
  paymentFees: {
    comparisonRows: [{ methodId: 'ach', label: 'Bank transfer (ACH)' }, { methodId: 'domestic', label: 'Online domestic cards' }],
    fees: {
      dubsado: [
        { id: 'ach', label: 'U.S. ACH', basisPoints: 80, fixedCents: 0, capCents: 500, source: 'dubsado-payments' },
        { id: 'domestic', label: 'Online domestic cards', basisPoints: 290, fixedCents: 30, source: 'dubsado-payments' },
      ],
      honeybook: [
        { id: 'ach', label: 'U.S. ACH', basisPoints: 150, fixedCents: 0, source: 'honeybook-fees', conditions: 'Percentage-based fee' },
        { id: 'domestic', label: 'Manually entered Visa or Mastercard', basisPoints: 290, fixedCents: 25, source: 'honeybook-fees', conditions: 'Manually entered Visa or Mastercard. Other card types can have different terms.' },
      ],
    },
  },
  scorecard: [
    { category: 'Subscription pricing', state: 'winner', providerId: 'dubsado', reason: 'Its listed Starter and automation plans cost less at the standard monthly prices used here.' },
    { category: 'Large bank transfers', state: 'conditional', providerId: 'dubsado', reason: 'The supplied fee schedule caps a qualifying U.S. ACH charge at $5 per payment. Check eligibility and payout timing.' },
    { category: 'Workflow automation', state: 'conditional', providerId: 'dubsado', reason: 'Premier suits businesses that want to configure actions, triggers and approvals.' },
    { category: 'Client management', state: 'tie', reason: 'Both offer client records, invoicing and portals. HoneyBook is worth a closer look if proposals and contracts are central to your workflow.' },
    { category: 'Ease of use', state: 'insufficient-evidence', reason: 'A fair comparison would run the same inquiry, proposal and deposit tasks in both products.' },
    { category: 'Integrations', state: 'conditional', providerId: 'dubsado', reason: 'Choose Premier if you need the documented Xero integration. Both have options for QuickBooks.' },
    { category: 'Customer support', state: 'insufficient-evidence', reason: 'Response times and issue resolution need comparable testing.' },
  ],
  research: {
    evaluation: 'The comparison uses the cited pricing pages and product documentation to compare plans, workflows, invoicing, payment processing, scheduling and integrations.',
    limitations: 'Subscription, renewal, trial and payment terms can differ by account and region. The U.S. fee figures are useful for comparing fee structures. Check the providers’ current terms before relying on a specific amount.',
    firsthandTesting: 'This comparison is based on product documentation. It includes no firsthand testing observations or measured product performance.',
  },
  selector: {
    questions: [
      { prompt: 'What matters most to your business?', choices: [{ label: 'Customized client workflows', providerId: 'dubsado' }, { label: 'Proposals and client-facing documents', providerId: 'honeybook' }] },
      { prompt: 'Which accounting platform do you use?', choices: [{ label: 'Xero', providerId: 'dubsado' }, { label: 'QuickBooks or neither' }] },
      { prompt: 'Which feature is more important?', choices: [{ label: 'Lower standard automation subscription price', providerId: 'dubsado' }, { label: 'More lead forms on the starter plan', providerId: 'honeybook' }] },
      { prompt: 'What would help you evaluate the software?', choices: [{ label: 'A flexible workflow editor', providerId: 'dubsado' }, { label: 'A longer free trial', providerId: 'honeybook' }] },
    ],
    recommendations: {
      dubsado: 'Dubsado suits your preference for configurable workflows, its Premier plan pricing or the documented Xero integration.',
      honeybook: 'HoneyBook suits your preference for client-facing documents, more lead forms on Starter or a longer advertised trial.',
    },
    tie: 'Try the same client project in both tools. Pay particular attention to proposal, booking and automation setup on the plans you would buy.',
  },
} satisfies CommercialComparison;

export const dubsadoVsHoneyBook = adaptCommercialComparison(article, presentation);
