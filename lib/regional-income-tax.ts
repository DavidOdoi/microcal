import type { FilingStatus } from './federal-tax.ts';

export type OhioLocal = {
  workRate: number; workWages?: number; residentRate: number; residentWages?: number;
  sameCity: boolean; columbusCredit: boolean; credit?: number;
  schoolRate: number; schoolBase: 'traditional' | 'earned'; schoolWages?: number;
};

export type OregonLocal = { metroIncome?: number; multnomahIncome?: number; artsHousehold: boolean; artsAdults: number };
export type PennsylvaniaLocal = { kind: 'eit' | 'philadelphia'; workRate: number; residentRate: number; wages?: number; servicesTax: number };

const cents = (dollars: number) => Math.round(Math.round(dollars * 1e7) / 1e5);
type Charge = { label: string; cents: number };

export function ohioLocalTaxes(config: OhioLocal, grossWages: number, taxableIncome: number): Charge[] {
  const work = cents((config.workWages ?? grossWages) * config.workRate / 100);
  const residence = cents((config.residentWages ?? grossWages) * config.residentRate / 100);
  const credit = config.columbusCredit ? work : Math.min(work, cents(config.credit ?? 0));
  const residentTax = config.sameCity ? 0 : Math.max(0, residence - credit);
  const schoolIncome = config.schoolBase === 'traditional' ? taxableIncome : config.schoolWages ?? grossWages;
  return [
    { label: 'Ohio municipal income taxes', cents: work + residentTax },
    { label: 'Ohio school district income tax', cents: cents(schoolIncome * config.schoolRate / 100) },
  ];
}

export function oregonLocalTaxes(config: OregonLocal, status: FilingStatus, taxableIncome: number): Charge[] {
  const jointGroup = status === 'joint' || status === 'head';
  const metro = Math.max(0, (config.metroIncome ?? 0) - (jointGroup ? 205000 : 128000)) * .01;
  const countyIncome = config.multnomahIncome ?? 0;
  const county = (Math.max(0, countyIncome - (jointGroup ? 200000 : 125000))
    + Math.max(0, countyIncome - (jointGroup ? 400000 : 250000))) * .015;
  const artsThreshold = config.artsHousehold || jointGroup ? 40000 : 20000;
  return [
    { label: 'Metro Supportive Housing Services tax', cents: cents(metro) },
    { label: 'Multnomah County Preschool for All tax', cents: cents(county) },
    { label: 'Portland Arts Tax', cents: taxableIncome > artsThreshold ? config.artsAdults * 5000 : 0 },
  ];
}

export function pennsylvaniaLocalTaxes(config: PennsylvaniaLocal, grossWages: number): Charge[] {
  const rate = config.kind === 'philadelphia' ? config.workRate : Math.max(config.residentRate, config.workRate);
  return [
    { label: config.kind === 'philadelphia' ? 'Philadelphia Wage Tax' : 'Pennsylvania local Earned Income Tax',
      cents: cents((config.wages ?? grossWages) * rate / 100) },
    { label: 'Local Services Tax', cents: cents(config.servicesTax) },
  ];
}
