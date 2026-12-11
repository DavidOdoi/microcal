import type { SourceCitation } from './editorial';
import { usCpiAnnual } from './us-cpi-data';

type Method = {
  formula: string;
  variables: string;
  example: string;
  limits: string;
  period?: string;
  sources?: readonly SourceCitation[];
};

const irsRates = { organization: 'IRS', title: 'Federal income tax rates and brackets', url: 'https://www.irs.gov/filing/federal-income-tax-rates-and-brackets' };
const fica = { organization: 'IRS', title: 'Social Security and Medicare withholding rates', url: 'https://www.irs.gov/taxtopics/tc751' };
const cfpb = { organization: 'Consumer Financial Protection Bureau', title: 'What is amortization?', url: 'https://www.consumerfinance.gov/ask-cfpb/what-is-amortization-and-how-could-it-affect-my-auto-loan-en-771/' };
const studentAid = { organization: 'Federal Student Aid', title: 'Federal student loan interest rates and accrual', url: 'https://studentaid.gov/understand-aid/types/loans/interest-rates' };
const pAndI = 'Payment = P × r ÷ (1 − (1 + r)^(−n)). At zero interest, payment = P ÷ n.';
const paymentVariables = 'P is the amount financed, r is the interest rate per payment period as a decimal, and n is the number of payments.';
const amortization: Method = {
  formula: pAndI + ' Each period, interest = opening balance × r. The rest of the payment reduces principal.',
  variables: paymentVariables,
  example: 'A $12,000 balance at 0% over 12 months costs $1,000 per month before fees.',
  limits: 'This assumes fixed scheduled payments. Lender accrual conventions, fees, rounding and changes to rates can affect actual costs.',
  sources: [cfpb],
};
const mortgage: Method = {
  ...amortization,
  formula: pAndI + ' Add applicable property tax, insurance, mortgage insurance and association dues to principal and interest.',
  variables: paymentVariables + ' The loan principal is the price less the down payment, plus any financed charges included in the selected scenario.',
  example: 'A $240,000 balance at 0% over 240 months has $1,000 in principal and interest per month, before housing costs.',
  limits: 'Taxes, insurance and other housing costs use the entered figures or the assumptions described on the page. Escrow and quotes vary by property and lender.',
};
const compound: Method = {
  formula: 'Each month, balance = prior balance × (1 + annual nominal rate ÷ 12) + monthly contribution.',
  variables: 'The annual rate is a decimal. The starting balance and monthly contribution are in dollars. Years × 12 gives the number of months.',
  example: '$1,000 plus $100 per month for one year at 0% ends at $2,200.',
  limits: 'The model assumes a constant rate and contribution. Taxes, fees and volatility are outside this illustration.',
};
const payroll: Method = {
  formula: 'Net pay = gross pay − taxes − employee deductions. FICA uses the modeled wage bases, rates and year-to-date caps.',
  variables: 'Gross pay is earnings for one pay period. Taxable wages adjust gross pay for applicable pre-tax items. Year-to-date wages indicate how much of an annual threshold has been used.',
  example: '$1,000 gross less $76.50 in employee FICA, $100 withholding and $50 other deductions leaves $773.50.',
  limits: 'Use the withholding inputs and rules shown on the page. A payroll estimate can differ because of benefit tax treatment, special adjustments or employer rounding.',
  period: '2025 or 2026, as supported by the options shown.',
  sources: [fica],
};
const statePaystub: Method = {
  ...payroll,
  formula: 'Estimated net pay = gross pay − pre-tax deductions − entered income-tax withholding − modeled Social Security and Medicare − post-tax deductions.',
  variables: 'Each input is the amount for the same pay period, using the corresponding paystub line.',
  limits: 'Use the amounts from your paystub. Entered tax and payroll withholding depend on your employer and jurisdiction.',
  period: '2026 payroll model. Enter amounts for the same pay period on your paystub.',
};
const investmentGrowth: Method = {
  ...compound,
  formula: 'Convert the annual return after fees to an effective monthly return, (1 + net annual return)^(1/12) − 1. Grow the balance and apply each contribution at the selected time.',
  variables: 'Net annual return is the entered return less the annual fee. Contributions and starting balance are in dollars. Inflation, if entered, adjusts purchasing power.',
};
const tax: Method = {
  formula: 'Taxable income = income − eligible adjustments and deductions. Compute tax by applying each marginal rate to its income band, subtract applicable credits, and compare with payments.',
  variables: 'Tax year and filing status choose the tax schedule. Income, deductions, credits and payments are dollar amounts.',
  example: '$1,000 of taxable income entirely in a 10% band generates $100 in tax before credits.',
  limits: 'The tool covers the listed federal rules. State taxes, special deductions and individual filing circumstances may change the result.',
  period: 'Federal tax years 2025 and 2026.',
  sources: [irsRates],
};

const models: Readonly<Record<string, Method>> = {
  'mortgage-calculator': mortgage,
  'mortgage-extra-payment-calculator': { ...mortgage, formula: pAndI + ' Apply extra payments to principal and compare interest totals and payoff dates against the original schedule.', example: 'At 0%, an extra $200 on a $1,000 scheduled payment reduces principal by $1,200 in that period.' },
  'fha-home-loan-calculator': { ...mortgage, formula: mortgage.formula + ' Apply the selected FHA upfront and annual mortgage insurance premiums.', example: 'A $200,000 base loan with a 1.75% upfront premium adds $3,500 if the premium is financed.', sources: [{ organization: 'HUD', title: 'FHA mortgage insurance charges', url: 'https://www.hud.gov/hud-partners/housing-upfront-late-charges' }] },
  'commercial-mortgage-calculator': { ...amortization, formula: pAndI + ' The remaining principal at the end of the loan term is the modeled balloon. DSCR = annual net operating income ÷ annual debt service.', example: 'At 0%, $120,000 amortized over 120 monthly payments costs $1,000 per month. An earlier maturity at month 60 leaves $60,000.' },
  'home-affordability-calculator': { ...mortgage, formula: 'Housing budget = gross monthly income × target DTI − recurring debt. Solve for the highest price that fits modeled loan payments, taxes, insurance and dues.', example: '$6,000 monthly income at 36% DTI with $500 of debt leaves $1,660 for housing.' },
  'refinance-calculator': { ...amortization, formula: 'Compare old and new amortization schedules. Simple break-even = closing costs ÷ monthly payment reduction, rounded up to a whole month.', example: '$3,000 in closing costs and $150 in monthly savings give a 20-month break-even.' },
  'rent-vs-buy-calculator': { formula: 'Project renting and buying costs over the same holding period. The buy scenario calculates remaining mortgage balance and estimates proceeds after selling costs.', variables: 'Use monthly housing costs, the home price, down payment, loan terms, expected appreciation, rent increases and the holding period.', example: 'A $300,000 sale with $240,000 of remaining principal and $18,000 of selling costs yields $42,000 in estimated proceeds.', limits: 'The result depends on the entered growth rates, transaction costs and holding period. Future prices and rents are uncertain.' },
  'home-equity-loan-calculator': { ...amortization, formula: pAndI + ' Borrowing room depends on entered property value × target combined LTV less existing secured debt.', example: '$400,000 of property value at 80% combined LTV less a $250,000 mortgage leaves $70,000 in modeled room.' },
  'heloc-payment-calculator': { ...amortization, formula: 'Interest-only draw payment = balance × APR ÷ 12. Apply the selected draw model, then amortize remaining principal over the repayment term.', example: 'At 6% APR, $10,000 drawn costs $50 a month under the interest-only option.', limits: 'Rates and balances can change. Payment caps, minimum payments and lender terms can differ from the selected scenario.' },
  'loan-calculator': amortization,
  'personal-loan-calculator': amortization,
  'student-loan-calculator': { ...amortization, sources: [studentAid] },
  'dental-loan-calculator': { ...amortization, formula: pAndI + ' Apply it to the treatment balance after coverage, upfront payments and applicable financed charges.', example: '$5,000 in treatment less $1,000 in coverage and $500 paid upfront leaves $3,500 before fees.' },
  'business-loan-payment-calculator': { ...amortization, formula: pAndI + ' The payment frequency and fee treatment affect the period rate, amount financed and cash received.' },
  'farm-loan-calculator': { ...amortization, formula: pAndI + ' Convert the annual rate to the selected farm payment frequency.' },
  'loan-comparison-calculator': { ...amortization, formula: pAndI + ' Compare each offer’s interest plus its entered fees.', example: '$1,000 interest plus $250 in fees gives $1,250 in estimated financing costs.' },
  'loan-interest-calculator': { ...amortization, formula: 'Simple interest = principal × annual rate × time in years. For amortizing loans, apply the interest rate to the remaining balance each period.', example: '$10,000 at 5% simple interest for one year costs $500 in interest.' },
  'auto-loan-calculator': { ...amortization, formula: pAndI + ' Amount financed = price + modeled sales tax + fees − down payment − trade-in − rebate.' },
  'auto-loan-payoff-calculator': { ...amortization, formula: 'Simulate monthly interest and principal with and without extra payments. Compare payoff dates and interest totals.', example: 'At 0%, $12,000 paid at $1,000 per month takes 12 months. Paying $1,200 takes 10 months.' },
  'lease-vs-buy-calculator': { formula: 'Lease cost = monthly payments and maintenance plus upfront charges and fees. Buy cost = down payment + loan payments + entered maintenance − resale value.', variables: 'Both sides use the selected term and their respective payment, fee, maintenance and resale inputs.', example: 'A $300 monthly lease for 36 months with $2,000 due and no other costs totals $12,800.', limits: 'Unexpected mileage, repairs, taxes, resale prices and contract terms can change the comparison.' },
  'student-loan-interest-calculator': { formula: 'Daily interest = principal × annual rate ÷ 365.25. The model accrues daily after the start date through the end date.', variables: 'Principal is the outstanding balance, the rate is a decimal, and dates determine the days accrued.', example: '$10,000 at 3.6525% accrues $1 per day when principal stays constant.', limits: 'Subsidies, payments, capitalization and servicer conventions can affect actual interest.', sources: [studentAid] },
  'dscr-loan-calculator': { formula: 'DSCR = net operating income ÷ annual debt service. Supportable debt service = net operating income ÷ target DSCR.', variables: 'Both cash flows must cover the same annual period. DSCR is expressed as a multiple.', example: '$120,000 in NOI and $100,000 in annual debt service produce 1.20×.', limits: 'Lenders may adjust qualifying income, expenses or debt payments.' },
  'gross-margin-calculator': { formula: 'Gross profit = sales − cost. Gross margin = gross profit ÷ sales. Markup = gross profit ÷ cost.', variables: 'Sales and direct costs cover the same item or period. Multiply ratios by 100 for percentages.', example: '$100 in sales with $60 in cost gives $40 in profit, 40% margin and about 66.67% markup.', limits: 'Use cost of goods sold. Overhead, financing and taxes are outside gross margin.' },
  'roi-calculator': { formula: 'ROI = net gain ÷ total cost × 100. Annualized return = ((final value ÷ total cost)^(1 ÷ years) − 1) × 100 when modeled as one beginning investment and one ending receipt.', variables: 'Total cost includes the investment and additional costs. Net gain is final value less total cost. Years measures the holding period.', example: '$1,100 returned on $1,000 invested with no extra costs is a 10% ROI.', limits: 'Timing of intermediate cash flows, taxes and risk can change the interpretation.' },
  'compound-interest-calculator': compound,
  'savings-calculator': compound,
  'investment-return-calculator': investmentGrowth,
  'roth-ira-calculator': { ...investmentGrowth, limits: 'The scenario assumes contributions qualify. Eligibility, annual limits, withdrawal rules and taxes require individual review.', sources: [{ organization: 'IRS', title: 'Roth IRAs', url: 'https://www.irs.gov/retirement-plans/roth-iras' }] },
  '401k-calculator': { ...compound, formula: compound.formula + ' Add employee contribution × employer match percentage at each month-end.', example: 'With a $100 monthly contribution and 50% modeled match, $150 is added per month before growth.', limits: 'Actual match formulas, vesting, statutory limits and market returns vary.' },
  'retirement-calculator': { ...compound, formula: compound.formula + ' At retirement, required monthly draw = spending goal − recurring benefits, floored at zero. The modeled available draw amortizes savings over retirement.', example: 'At 0% return, $120,000 over 120 retirement months supports $1,000 per month.' },
  'emergency-fund-calculator': { formula: 'Target = essential monthly expenses × desired months. Funding gap = max(0, target − current savings).', variables: 'Monthly essential costs exclude discretionary expenses unless included in the entered budget.', example: '$2,000 per month × 3 months = $6,000. With $1,000 saved, the gap is $5,000.', limits: 'Actual emergency needs depend on income stability, expenses and available support.' },
  'cd-interest-calculator': { formula: 'For nominal compounding, balance = P × (1 + r ÷ m)^(m × t). For APY, balance = P × (1 + APY)^t.', variables: 'P is deposit, r is decimal nominal rate, m is compounding periods per year and t is term in years.', example: '$1,000 at 5% APY for one year earns $50 before taxes and fees.', limits: 'Early withdrawal penalties, taxes and bank-specific day counts can affect actual proceeds.' },
  'high-yield-savings-account-calculator': { ...compound, formula: 'Monthly rate = (1 + APY)^(1/12) − 1. Apply it to the balance and account for deposits and modeled fees.', example: '$1,000 at a constant 5% APY with no deposits or fees grows to $1,050 after one year.' },
  'how-long-will-my-savings-last-calculator': { ...compound, formula: 'Project each monthly balance using the entered return, income and inflation-adjusted expenses. The estimate stops at depletion or the projection limit.', example: 'With $12,000, no income or growth and $1,000 monthly expense, savings cover 12 months.', limits: 'Sequence of returns, taxes, inflation and irregular expenses can change the result.' },
  'us-inflation-calculator': { formula: 'Equivalent dollars = starting dollars × CPI of target year ÷ CPI of start year.', variables: 'CPI is the annual-average All Items CPI-U index for the U.S. city average.', example: 'With a starting index of 100 and an ending index of 120, $100 converts to $120.', limits: 'Annual national averages do not measure a specific household, region or month.', period: `Annual averages ${Math.min(...Object.keys(usCpiAnnual).map(Number))}–${Math.max(...Object.keys(usCpiAnnual).map(Number))}.`, sources: [{ organization: 'U.S. Bureau of Labor Statistics', title: 'CPI-U series CUUR0000SA0', url: 'https://data.bls.gov/timeseries/CUUR0000SA0' }] },
  'budget-calculator': { formula: 'Remaining monthly income = take-home income − essential expenses − wants − savings.', variables: 'All amounts are for the same month. The 50/30/20 split is a budgeting reference.', example: '$3,000 − $1,500 − $900 − $600 = $0 remaining.', limits: 'Use actual expenses and adjust for irregular income and bills.' },
  'net-worth-calculator': { formula: 'Net worth = total assets − total liabilities.', variables: 'Use current values and outstanding debt measured on the same date.', example: '$125,000 of assets less $75,000 of liabilities gives $50,000 net worth.', limits: 'Market values fluctuate. The estimate excludes selling costs and taxes unless reflected in your inputs.' },
  'debt-to-income-ratio-calculator': { formula: 'DTI = qualifying monthly debt payments ÷ gross monthly income × 100.', variables: 'Gross monthly income is before deductions. Include the debt payments selected in the calculator.', example: '$1,200 in monthly debt payments and $4,000 gross monthly income yield 30% DTI.', limits: 'Lenders differ in qualifying debt, income and approval thresholds.' },
  'credit-card-payoff-calculator': { formula: 'Each month, balance = prior balance × (1 + APR ÷ 12) − fixed payment. The projection stops at payoff or the modeled month limit.', variables: 'APR is a decimal and the payment is held constant. The total estimate multiplies the fixed payment by the modeled number of months.', example: '$1,200 at 0% with $100 monthly payments takes 12 months.', limits: 'Real issuers may accrue interest daily, charge fees and adjust the final payment. The model excludes future purchases.' },
  'debt-payoff-calculator': { formula: 'Apply modeled minimum payments, then allocate surplus to the lowest balance (snowball) or highest interest rate (avalanche).', variables: 'Balances, annual rates and the total monthly payment budget define the simulation.', example: 'With $100 remaining after minimums, avalanche applies it to an 18% balance before an 8% balance.', limits: 'Actual issuer minimums, fees, rates and payment allocation can differ.' },
  'salary-to-hourly-calculator': { formula: 'Hourly equivalent = annual salary ÷ (hours per week × paid weeks per year).', variables: 'Use gross annual salary and the paid schedule being modeled.', example: '$52,000 ÷ (40 × 52) = $25 per hour.', limits: 'This is a conversion and does not estimate taxes, overtime premiums or paid leave entitlement.' },
  'paycheck-calculator': payroll,
  'california-paycheck-calculator': { ...payroll, period: '2026 payroll rules.', sources: [fica, { organization: 'California Employment Development Department', title: 'Rates and withholding', url: 'https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/' }] },
  'idaho-paycheck-calculator': payroll,
  'illinois-paycheck-calculator': payroll,
  'new-york-paycheck-calculator': { ...payroll, sources: [fica, { organization: 'New York State', title: 'Paid Family Leave cost and deductions', url: 'https://paidfamilyleave.ny.gov/cost' }] },
  'income-tax-calculator': tax,
  'federal-income-tax-calculator': tax,
  '1099-tax-calculator': { ...tax, formula: 'Estimate net self-employment earnings from business profit, calculate Social Security and Medicare tax within applicable limits, then estimate progressive federal income tax.', example: '$10,000 of modeled business profit × 92.35% gives $9,235 before applying self-employment tax rates and wage limits.', sources: [irsRates, { organization: 'IRS', title: 'Instructions for Schedule SE', url: 'https://www.irs.gov/instructions/i1040sse' }] },
  'capital-gains-tax-calculator': { ...tax, formula: 'Short-term tax = ordinary tax with gain − ordinary tax without gain. Long-term gains stack above ordinary taxable income in the modeled preferential bands.', example: 'A $1,000 gain entirely in a 15% modeled long-term band adds $150 in federal tax.', period: '2026 federal estimate.', sources: [{ organization: 'IRS', title: 'Capital gains and losses', url: 'https://www.irs.gov/taxtopics/tc409' }] },
  '401k-early-withdrawal-calculator': { ...tax, formula: 'Additional federal income tax = tax including the taxable distribution − tax without it. Add modeled penalties and state tax. Withholding is tracked separately.', example: 'A 10% additional tax on a $5,000 taxable distribution is $500 when it applies.', sources: [irsRates, { organization: 'IRS', title: 'Exceptions to tax on early distributions', url: 'https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-exceptions-to-tax-on-early-distributions' }] },
  'social-security-benefits-calculator': { formula: 'Multiply the entered or modeled full-retirement benefit by the claiming-age factor. The 2026 AIME option uses the Social Security benefit formula for first eligibility in 2026.', variables: 'AIME is average indexed monthly earnings. Birth year sets full retirement age. Claim age and any entered COLA determine the scenario.', example: 'A $2,000 full-retirement benefit with a 0.70 claiming factor is $1,400 before modeled COLA.', limits: 'Earnings history, spouse or survivor benefits and SSA-specific rules can change actual payments.', period: '2026 AIME formula, or the entered Social Security statement amount.', sources: [{ organization: 'Social Security Administration', title: 'Primary insurance amount formula', url: 'https://www.ssa.gov/oact/cola/piaformula.html' }] },
};

export function getCalculatorMethodology(slug: string, category?: string) {
  if (Object.hasOwn(models, slug)) return models[slug];
  if (category === 'mortgages' && slug.endsWith('-mortgage-calculator')) return mortgage;
  if (category === 'taxes' && slug.endsWith('-paycheck-calculator')) return statePaystub;
}
