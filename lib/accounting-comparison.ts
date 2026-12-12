export type AccountingOpponent = 'quickbooks' | 'xero' | 'zoho-books';
export type AccountingProvider = 'freshbooks' | AccountingOpponent;
export const accountingResearchDate = '2026-12-12';
export const capabilities = {
  accounting: 'Double-entry accounting and bank reconciliation',
  bankFeeds: 'Connected bank feeds',
  time: 'Billable time tracking',
  projects: 'Project profitability',
  inventory: 'Inventory accounting',
  multicurrency: 'Multicurrency accounting',
} as const;
export type Capability = keyof typeof capabilities;

type Plan = {
  name: string; monthly: number | null; annual?: number; users?: number; clients?: number;
  invoices?: number; expenses?: number; invoicePeriod?: 'month' | 'year'; revenue?: number;
  features?: Capability[]; confirm?: Capability[];
};

const qbBase: Capability[] = ['accounting', 'bankFeeds'];
const xeroBase: Capability[] = ['accounting', 'bankFeeds'];
const zohoPro: Capability[] = ['accounting', 'bankFeeds', 'time', 'inventory', 'projects', 'multicurrency'];
export const accountingProviders = {
  freshbooks: {
    name: 'FreshBooks', url: 'https://www.freshbooks.com/pricing',
    plans: [
      { name: 'Lite', monthly: 2300, annual: 24840, clients: 5, users: 1, features: ['time'], confirm: ['bankFeeds', 'multicurrency'] },
      { name: 'Plus', monthly: 4300, annual: 46440, clients: 50, users: 1, features: ['accounting', 'time'], confirm: ['bankFeeds', 'multicurrency'] },
      { name: 'Premium', monthly: 7000, annual: 75600, users: 1, features: ['accounting', 'time', 'projects'], confirm: ['bankFeeds', 'multicurrency'] },
      { name: 'Select', monthly: null, users: 3, features: ['accounting', 'time', 'projects'], confirm: ['bankFeeds', 'multicurrency'] },
    ],
    addons: { ordinaryUser: 1100, advancedPayments: 2000, payrollBase: 4000, payrollUser: 600 },
  },
  quickbooks: {
    name: 'QuickBooks Online', url: 'https://quickbooks.intuit.com/pricing/',
    plans: [
      { name: 'Simple Start', monthly: 3800, users: 1, features: qbBase },
      { name: 'Essentials', monthly: 8500, users: 3, features: [...qbBase, 'time'], confirm: ['multicurrency'] },
      { name: 'Plus', monthly: 14000, users: 5, features: [...qbBase, 'time', 'projects', 'inventory'], confirm: ['multicurrency'] },
      { name: 'Advanced', monthly: 34000, users: 25, features: [...qbBase, 'time', 'projects', 'inventory'], confirm: ['multicurrency'] },
    ],
    separateLite: 2000,
  },
  xero: {
    name: 'Xero', url: 'https://www.xero.com/us/pricing-plans/',
    plans: [
      { name: 'Early', monthly: 2700, invoices: 20, expenses: 5, invoicePeriod: 'month', features: xeroBase, confirm: ['inventory'] },
      { name: 'Growing', monthly: 5900, features: xeroBase, confirm: ['inventory'] },
      { name: 'Established', monthly: 9700, features: [...xeroBase, 'time', 'projects', 'multicurrency'], confirm: ['inventory'] },
    ],
  },
  'zoho-books': {
    name: 'Zoho Books', url: 'https://www.zoho.com/us/books/pricing/',
    plans: [
      { name: 'Free', monthly: 0, annual: 0, users: 1, invoices: 1000, expenses: 1000, revenue: 5_000_000, features: [] },
      { name: 'Standard', monthly: 2000, annual: 18000, users: 3, invoices: 5000, features: ['bankFeeds'], confirm: ['accounting'] },
      { name: 'Professional', monthly: 5000, annual: 48000, users: 5, invoices: 10000, features: zohoPro },
      { name: 'Premium', monthly: 7000, annual: 72000, users: 10, invoices: 25000, features: zohoPro },
      { name: 'Elite', monthly: 15000, annual: 144000, users: 10, invoices: 100000, features: zohoPro },
      { name: 'Ultimate', monthly: 27500, annual: 288000, users: 15, invoices: 100000, features: zohoPro },
    ],
    addons: { ordinaryUser: 300, annualOrdinaryUser: 3000 },
  },
} satisfies Record<AccountingProvider, { name: string; url: string; plans: Plan[] } & Record<string, unknown>>;

export type AccountingNeeds = {
  users: number; clients: number; invoices: number; expenses: number; revenue: number | null;
  annual: boolean; required: Capability[]; monthlyAddons: number;
};

export function accountingPlanCost(provider: AccountingProvider, plan: Plan, needs: AccountingNeeds) {
  const blocked: string[] = [];
  const confirmation: string[] = [];
  const yearlyFactor = plan.invoicePeriod === 'month' ? 1 : 12;
  if (plan.clients !== undefined && needs.clients > plan.clients) blocked.push('Billable-client allowance exceeded.');
  if (plan.invoices !== undefined && needs.invoices * yearlyFactor > plan.invoices) blocked.push('Invoice allowance exceeded.');
  if (plan.expenses !== undefined && needs.expenses * yearlyFactor > plan.expenses) blocked.push('Bill or expense allowance exceeded.');
  if (plan.revenue !== undefined) {
    if (needs.revenue === null) confirmation.push('Enter annual revenue to evaluate eligibility.');
    else if (needs.revenue > plan.revenue) blocked.push('Free plan revenue threshold exceeded.');
  }
  const additional = Math.max(0, needs.users - (plan.users ?? needs.users));
  if (additional && (provider === 'quickbooks' || plan.name === 'Free')) blocked.push('Ordinary user allowance exceeded.');
  for (const feature of needs.required) {
    if (plan.confirm?.includes(feature)) confirmation.push(`Confirm ${capabilities[feature].toLowerCase()}.`);
    else if (!plan.features?.includes(feature)) blocked.push(`${capabilities[feature]} requires a different plan.`);
  }
  const monthlyUser = provider === 'freshbooks' ? accountingProviders.freshbooks.addons.ordinaryUser
    : provider === 'zoho-books' && plan.name !== 'Free' ? accountingProviders['zoho-books'].addons.ordinaryUser : 0;
  const seats = additional * monthlyUser;
  const monthly = plan.monthly === null ? null : plan.monthly + seats + needs.monthlyAddons;
  const annualSeats = provider === 'zoho-books' ? additional * accountingProviders['zoho-books'].addons.annualOrdinaryUser : seats * 12;
  const actualAnnual = plan.annual === undefined ? null : plan.annual + annualSeats + needs.monthlyAddons * 12;
  const annualized = monthly === null ? null : monthly * 12;
  return { blocked, confirmation, seats, annualSeats, monthly, annualized, actualAnnual,
    selected: needs.annual && actualAnnual !== null ? actualAnnual : annualized };
}
