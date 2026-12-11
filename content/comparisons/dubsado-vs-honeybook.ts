import { adaptCommercialComparison, type CommercialComparison } from '@/lib/commercial-comparison';
import type { FinancialComparison } from '@/lib/financial-comparison';
import { dubsadoCopy } from './dubsado-vs-honeybook-article';

const sources = {
  'dubsado-pricing': { provider: 'Dubsado', title: 'Pricing and plan comparison', url: 'https://www.dubsado.com/pricing', product: 'Starter and Premier', claim: 'Standard subscriptions, plan inclusions and trial.' },
  'honeybook-pricing': { provider: 'HoneyBook', title: 'Pricing and plans', url: 'https://www.honeybook.com/pricing', product: 'Starter, Essentials and Premium', claim: 'Standard U.S. monthly prices, features by plan and advertised trial.', qualifications: 'Review the checkout total and renewal terms for any promotion.' },
  'dubsado-workflows': { provider: 'Dubsado', title: 'Create a flow template', url: 'https://help.dubsado.com/en/articles/15668755-create-a-flow-template', product: 'Premier', claim: 'How to configure workflow actions, triggers and approvals.' },
  'dubsado-payments': { provider: 'Dubsado', title: 'Dubsado Payments processing fees', url: 'https://help.dubsado.com/en/articles/15920643-dubsado-payments-processing-fees', product: 'US Dubsado Payments', claim: 'U.S. card and bank payment fees.' },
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
  slug: 'dubsado-vs-honeybook',
  status: 'published',
  publishedOn: '2026-12-05',
  categoryLabel: 'Business software',
  category: { name: 'Business', slug: 'business' },
  title: 'Dubsado vs HoneyBook: Which Is Better for Your Business?',
  seoTitle: 'Dubsado vs HoneyBook (2026): Which Is Better?',
  description: 'Compare Dubsado vs HoneyBook on pricing, automation, invoicing, scheduling and client management to find the right CRM for your small business.',
  intro: 'Dubsado is worth exploring if you want to build customized client workflows and connect your CRM with accounting tools. HoneyBook is a fit to consider if you want proposals, contracts, booking and payments in one place. The right choice depends on which features your business needs and what each plan includes.',
  author: { name: 'MicroFinancePost', path: '/about/' },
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
  quickAnswer: [
    { text: 'Both platforms help freelancers, consultants and creative businesses keep client work in one place. If automation drives your decision, compare Dubsado Premier and HoneyBook Essentials at their standard prices and check the checkout terms before signing up.' },
  ],
  useCases: [
    { label: 'Freelance designer', explanation: 'Start with HoneyBook if client-facing proposals and contracts come first.' },
    { label: 'Digital marketing agency', explanation: 'Look at Dubsado if different client accounts need different workflows.' },
    { label: 'Photography business', explanation: 'Try the same client onboarding and billing steps in both products.' },
    { label: 'Business consultant', explanation: 'Consider HoneyBook if you want proposals, bookings and client communication together.' },
    { label: 'Business using Xero', explanation: 'Investigate the documented Xero integration in Dubsado Premier.', sources: ['dubsado-pricing'] },
    { label: 'Business receiving large ACH payments', explanation: 'Compare the published Dubsado Payments cap with the bank transfer terms available to you.', sources: ['dubsado-payments'] },
    { label: 'Larger team', explanation: 'Consider HoneyBook Premium if several people need access.', sources: ['honeybook-pricing'] },
  ],
  tools: ['gross-margin-calculator'],
  related: [{ label: 'Best Invoicing Software for Small Businesses', href: '/best-invoicing-software-for-small-businesses/' }],
};

const presentation = {
  pricingNote: 'Standard U.S. subscription prices in USD. Promotional offers and payment processing charges are separate.',
  pricingNotes: ['Check HoneyBook’s annual price and renewal terms at checkout. Annual billing may cost less than paying monthly for a year.'],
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
      decision: ['You want to design detailed client workflows.', 'You use Xero or need Zapier integrations.', 'You prefer a lower standard monthly price for automation.', 'Your client onboarding process involves several custom steps.'],
      benefits: ['Lower standard monthly subscription prices', 'Detailed workflow configuration', 'QuickBooks and Xero integrations on Premier', 'Published ACH processing fee cap for U.S. merchants', 'Unlimited clients and projects'],
      drawbacks: ['Automation requires Premier', 'Starter supports one active lead form', 'Customized workflows require setup', 'Payment availability varies by country'],
    },
    {
      id: 'honeybook', bestFor: 'For integrated booking and client documents',
      pricing: {
        entry: { name: 'Starter', monthlyCents: 3600, source: 'honeybook-pricing' },
        automation: { name: 'Essentials', monthlyCents: 5900, source: 'honeybook-pricing' },
        advanced: { name: 'Premium', monthlyCents: 12900, source: 'honeybook-pricing' },
      },
      featureMetrics: {
        projects: { value: 'Unlimited', note: 'All paid plans', source: 'honeybook-pricing' },
        trial: { value: '30 days', note: 'Advertised trial', source: 'honeybook-pricing' },
      },
      decision: ['You want proposals, contracts and invoices in one platform.', 'You need two lead forms on the entry-level plan.', 'You want integrated client communication and booking.', 'You want a longer advertised free trial.'],
      benefits: ['Integrated proposals and contracts', 'Unlimited clients and projects', 'Two lead forms on Starter', 'Longer advertised free trial', 'Unlimited team members on Premium'],
      drawbacks: ['Automation requires Essentials or Premium', 'Standard monthly entry and automation prices are higher', 'ACH payouts can take several business days', 'Check promotional and renewal terms at checkout'],
    },
  ],
  research: {
    evaluation: 'We used the cited pricing pages and product documentation to compare plans, client management, automation, invoicing, payment processing, scheduling and integrations.',
    limitations: 'The cost examples use standard U.S. monthly subscriptions. Checkout, renewal and payment processing costs may differ.',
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
