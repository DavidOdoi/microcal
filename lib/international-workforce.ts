export type WorkforceProvider = 'deel' | 'remote' | 'oyster' | 'multiplier';
export type WorkforceOpponent = Exclude<WorkforceProvider, 'deel'>;
export type WorkforceService = 'eor' | 'contractors' | 'cor' | 'payroll';

export const workforceResearchDate = '2026-12-12';
export const workforceSources = {
  gustoPricing: 'https://gusto.com/product/pricing',
  deelPricing: 'https://www.deel.com/pricing/',
  deelPayroll: 'https://www.deel.com/solutions/payroll/self-serve/',
  deelContractors: 'https://www.deel.com/solutions/payroll/contractors/',
  remotePricing: 'https://remote.com/pricing',
  remoteEor: 'https://support.remote.com/hc/en-us/articles/37480463833229-How-much-is-the-management-fee-for-employees',
  oysterPricing: 'https://www.oysterhr.com/pricing',
  oysterPayroll: 'https://support.oysterhr.com/hc/en-us/articles/24217579459857-How-much-does-global-payroll-cost',
  multiplierPricing: 'https://www.usemultiplier.com/pricing/',
  multiplierContractors: 'https://www.usemultiplier.com/pricing?product=contractor_of_record',
  multiplierPayroll: 'https://www.usemultiplier.com/pricing?product=global_payroll',
} as const;

export type WorkforceRate = {
  id: string;
  label: string;
  cents: number | null;
  source: keyof typeof workforceSources;
  researchedOn: string;
  unit: 'employee' | 'contractor' | 'entity' | 'hour' | 'hire';
  period: 'monthly' | 'once' | 'hourly' | 'unconfirmed';
  contract: 'monthly' | 'annual' | 'confirm';
  status: 'published' | 'starting' | 'quote';
};

function rate(
  id: string, label: string, dollars: number | null, source: WorkforceRate['source'],
  options: Partial<Pick<WorkforceRate, 'unit' | 'period' | 'contract' | 'status'>> = {},
): WorkforceRate {
  return {
    id, label, cents: dollars === null ? null : dollars * 100, source, researchedOn: workforceResearchDate,
    unit: 'employee', period: 'monthly', contract: 'confirm', status: 'starting', ...options,
  };
}

export const workforceRates = {
  deel: {
    eor: [rate('deel-eor', 'Deel starting EOR estimate', 599, 'deelPricing')],
    contractors: [rate('deel-contractors', 'Deel standard contractor management', 49, 'deelPricing', { unit: 'contractor' })],
    cor: [rate('deel-cor', 'Deel Contractor of Record', 325, 'deelContractors', { unit: 'hire', period: 'unconfirmed' })],
    payroll: [rate('deel-payroll', 'Deel per-employee payroll estimate', 29, 'deelPayroll', { status: 'published' })],
    usCore: rate('deel-us-core', 'Deel US Payroll and HR Core', 22, 'deelPayroll', { status: 'published' }),
    payrollConnect: rate('deel-connect', 'Deel Payroll Connect add-on', 5, 'deelPayroll', { status: 'published' }),
    peo: rate('deel-peo', 'Deel US PEO', 125, 'deelPricing'),
  },
  remote: {
    eor: [
      rate('remote-monthly', 'Remote standard monthly EOR', 699, 'remoteEor', { contract: 'monthly', status: 'published' }),
      rate('remote-annual', 'Remote annual-contract EOR', 599, 'remotePricing', { contract: 'annual' }),
    ],
    contractors: [rate('remote-contractors', 'Remote standard contractor management', 29, 'remotePricing', { unit: 'contractor' })],
    cor: [rate('remote-cor', 'Remote Contractor of Record', 325, 'remotePricing', { unit: 'contractor' })],
    payroll: [rate('remote-payroll', 'Remote starting payroll estimate', 19, 'remotePricing')],
    contractorPlus: rate('remote-plus', 'Remote Contractor Management Plus', 99, 'remotePricing', { unit: 'contractor' }),
    peo: rate('remote-peo', 'Remote US PEO', 99, 'remotePricing'),
  },
  oyster: {
    eor: [rate('oyster-annual', 'Oyster annual-contract EOR', 599, 'oysterPricing', { contract: 'annual', status: 'published' })],
    contractors: [rate('oyster-contractors', 'Oyster standard contractor management', 29, 'oysterPricing', { unit: 'contractor', status: 'published' })],
    cor: [],
    payroll: [rate('oyster-payroll', 'Oyster USD global payroll', 29, 'oysterPayroll', { status: 'published' })],
    entity: rate('oyster-entity', 'Oyster USD entity charge', 290, 'oysterPayroll', { unit: 'entity', status: 'published' }),
    implementation: rate('oyster-setup', 'Oyster USD implementation', 500, 'oysterPayroll', { unit: 'entity', period: 'once', status: 'published' }),
    processing: rate('oyster-processing', 'Oyster USD optional payments', 2, 'oysterPayroll', { status: 'published' }),
    advisory: rate('oyster-advisory', 'Oyster People Partner Services', 300, 'oysterPricing', { unit: 'hour', period: 'hourly', status: 'published' }),
  },
  multiplier: {
    eor: [
      rate('core-monthly', 'Multiplier Core monthly', 499, 'multiplierPricing', { contract: 'monthly' }),
      rate('core-annual', 'Multiplier Core annual equivalent', 459, 'multiplierPricing', { contract: 'annual' }),
      rate('growth-monthly', 'Multiplier Growth monthly', 559, 'multiplierPricing', { contract: 'monthly' }),
      rate('growth-annual', 'Multiplier Growth annual equivalent', 519, 'multiplierPricing', { contract: 'annual' }),
      rate('enterprise', 'Multiplier Enterprise entered quote', null, 'multiplierPricing', { status: 'quote' }),
    ],
    contractors: [rate('multiplier-contractors', 'Multiplier standard contractor management', 40, 'multiplierContractors', { contract: 'annual', unit: 'contractor' })],
    cor: [rate('multiplier-cor', 'Multiplier Contractor of Record', 400, 'multiplierContractors', { contract: 'annual', unit: 'contractor' })],
    payroll: [rate('multiplier-payroll', 'Multiplier starting global payroll estimate', 20, 'multiplierPayroll', { contract: 'annual' })],
  },
} satisfies Record<WorkforceProvider, Record<WorkforceService, WorkforceRate[]> & Record<string, WorkforceRate | WorkforceRate[]>>;

export function employmentExpenses(workers: number, salary: number, contributionPercent: number, benefitsPerWorker: number) {
  const salaries = workers * salary;
  return { salaries, contributions: Math.round(salaries * contributionPercent / 100), benefits: workers * benefitsPerWorker };
}

export function workforceEstimate({
  rate, workers, entities, oysterUsd, oysterPayments, expenses = 0, additions = 0, implementation = 0, quote,
}: {
  rate: WorkforceRate; workers: number; entities: number; oysterUsd: boolean; oysterPayments: boolean;
  expenses?: number; additions?: number; implementation?: number; quote?: number;
}) {
  const perWorker = rate.cents ?? quote;
  if (rate.period !== 'monthly' || perWorker === undefined || (rate.id === 'oyster-payroll' && !oysterUsd)) return null;
  const workerFee = perWorker * workers;
  const entityFee = rate.id === 'oyster-payroll' ? (workforceRates.oyster.entity.cents ?? 0) * entities : 0;
  const paymentFee = rate.id === 'oyster-payroll' && oysterPayments ? (workforceRates.oyster.processing.cents ?? 0) * workers : 0;
  const setup = implementation + (rate.id === 'oyster-payroll' ? (workforceRates.oyster.implementation.cents ?? 0) * entities : 0);
  const service = workerFee + entityFee + paymentFee;
  const monthly = service + expenses + additions;
  return { workerFee, entityFee, paymentFee, setup, service, monthly, annualSubscription: service * 12, firstYear: monthly * 12 + setup };
}
