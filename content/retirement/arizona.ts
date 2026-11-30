import type { RetirementDestination, RetirementGuide } from '@/lib/retirement-guide-types';

const places = [
  ['tucson', 'Tucson', 'city', 'Compare a city neighborhood close to the care you expect to use with one where housing costs less.', 'Healthcare research', 'Check covered specialists and how far you would travel for recurring appointments.', 'Compare door-to-door trips for groceries, pharmacies and appointments at the times you would usually go.'],
  ['prescott', 'Prescott', 'city', 'Review the seasonal costs of a specific home alongside the services you need throughout the year.', 'Housing research', 'Ask local practices about accepting new patients before choosing a neighborhood.', 'Check utility bills for a full year and budget for maintenance if you are comparing older properties.'],
  ['scottsdale', 'Scottsdale', 'city', 'Compare a condo, an age-restricted community and a conventional rental using their full cost of occupancy.', 'Housing research', 'Confirm the address of each clinic and which facilities take your specific plan.', 'Request HOA budgets and reserve disclosures, and ask about pending assessments before making a housing comparison.'],
  ['green-valley', 'Green Valley', 'census-designated place', 'Look at homes and community amenities together, including what is included in annual dues.', 'Community research', 'Map both routine visits and specialist appointments that would require a trip outside the area.', 'Ask about association membership, additional recreation charges and how rules vary by property.'],
  ['mesa', 'Mesa', 'city', 'Study neighborhoods separately so the comparison reflects the housing and travel choices available at your actual address.', 'Transportation research', 'Check whether your providers are accessible from each neighborhood you are considering.', 'Try a grocery or pharmacy trip from a candidate address on foot, by bus or by car.'],
  ['peoria', 'Peoria', 'city', 'Look at how changing neighborhoods affects the combination of housing, transport and ongoing property costs.', 'Transportation research', 'Verify travel times to your chosen primary care and specialist offices.', 'Price car ownership and rideshare costs if your daily destinations are too far apart for regular walking.'],
  ['sun-city', 'Sun City', 'census-designated place', 'Check homeowner association rules and the carrying cost of both detached and attached homes.', 'Community research', 'Ask whether your current clinicians can transfer records to providers accepting new patients.', 'Check eligibility, assessments, dues and accessibility of the home and common areas.'],
  ['flagstaff', 'Flagstaff', 'city', 'Test a candidate property budget against seasonal utility bills, travel and home maintenance.', 'Climate research', 'Confirm where planned and emergency care would take place before estimating travel or lodging costs.', 'Review winter access to a property and ask which weather-related maintenance costs would be yours.'],
  ['sedona', 'Sedona', 'city', 'Compare the trade-off between proximity to recreation and the full cost of housing and travel.', 'Climate research', 'Price the cost of getting to regular appointments if the providers you need are outside the city.', 'Visit a candidate neighborhood at more than one time of day to understand your likely errands and traffic.'],
  ['yuma', 'Yuma', 'city', 'Check a year of property operating costs and how your planned activities change between seasons.', 'Climate research', 'Confirm that recurring services are available year-round under your coverage.', 'Ask for recent utility bills and consider how you would get around during the hottest part of the day.'],
] as const;

const destinations: RetirementDestination[] = places.map(([id, name, geography, summary, priority, care, living]) => ({
  id, name, geography, summary, figures: {}, priorities: [priority],
  profile: [
    { title: 'Housing and daily living', paragraphs: [living], sources: [] },
    { title: 'Healthcare access', paragraphs: [care], sources: [] },
  ],
  advantages: [], drawbacks: [],
  bestFor: priority,
  sources: [],
}));

export const arizonaRetirementGuide: RetirementGuide = {
  status: 'draft',
  slug: 'best-places-to-retire-in-arizona',
  state: 'Arizona',
  title: '10 Best Places to Retire in Arizona',
  seoTitle: '10 Best Places to Retire in Arizona | MicroFinancePost',
  description: 'Compare housing, healthcare, taxes and day-to-day expenses for retirement in Arizona and build your own retirement budget.',
  intro: [
    'What would your retirement income actually cover in Arizona? Start with the housing you can afford, the care you need and the trips you would make every week. Then use the budget calculator to see how those choices fit together.',
    'Start with a realistic housing quote and build outward. A home with a smaller payment could require a larger transportation budget. A more expensive rental could be cheaper overall if it places you close to clinicians and everyday services. Compare the full monthly cost for each address you’re considering.',
  ],
  highlights: [],
  figures: [
    { label: 'Median home value' }, { label: 'Median gross rent' }, { label: 'State income tax rate' },
    { label: 'Social Security tax treatment' }, { label: 'Median monthly housing costs' }, { label: 'Residents age 65 and older' },
  ],
  selection: 'shortlist',
  destinations,
  budgets: [
    { id: 'single-renter', label: 'Single retiree renting', housingStatus: 'renting', expenses: { housing: 1300, propertyTax: 0, insurance: 25, hoa: 0, healthcare: 400, utilities: 170, groceries: 350, transportation: 250, entertainment: 150, otherExpenses: 150 } },
    { id: 'couple-renting', label: 'Couple renting', housingStatus: 'renting', expenses: { housing: 1700, propertyTax: 0, insurance: 30, hoa: 0, healthcare: 800, utilities: 210, groceries: 650, transportation: 350, entertainment: 220, otherExpenses: 220 } },
    { id: 'mortgaged-home', label: 'Homeowner with a mortgage', housingStatus: 'mortgage', expenses: { housing: 1600, propertyTax: 150, insurance: 150, hoa: 50, healthcare: 430, utilities: 235, groceries: 400, transportation: 300, entertainment: 170, otherExpenses: 230 } },
    { id: 'paid-off-home', label: 'Mortgage-free homeowner', housingStatus: 'mortgage-free', expenses: { housing: 0, propertyTax: 150, insurance: 150, hoa: 50, healthcare: 430, utilities: 235, groceries: 400, transportation: 300, entertainment: 170, otherExpenses: 230 } },
  ],
  tax: [
    { title: 'Social Security, pensions and withdrawals', paragraphs: ['Identify each source of retirement income before estimating state tax. Consult the Arizona instructions for the applicable tax year for Social Security benefits, qualifying pensions, and distributions from traditional IRAs and 401(k)s. Use the federal instructions for the federal portion. Confirm eligibility before applying an exclusion or subtraction.'], sources: ['azdor', 'irs'] },
    { title: 'Capital gains, property and purchases', paragraphs: ['Check how the state return treats your particular capital gain. For a home, ask the county assessor about the parcel, assessed value and any relevant exemptions. For purchases, look up rates for the exact location and type of transaction. Use the total from a recent property tax bill as a starting point for budgeting.'], sources: ['azdor', 'az-tax-rates'] },
  ],
  healthcare: [
    { title: 'Start with your coverage', paragraphs: ['Use Medicare Care Compare to find facilities and providers around a candidate address. Confirm the plan network, appointment availability and whether providers accept new patients. Check your prescription costs, expected copayments and transportation costs before setting your annual budget.'], sources: ['care-compare', 'medicare-costs'] },
    { title: 'Compare the care you can actually reach', paragraphs: ['For each location, check travel times to emergency care, primary care, a pharmacy and any specialists you see regularly. In a smaller community, price trips to a regional clinic. In a larger city, confirm that the nearest facility is useful for your care needs and coverage.'], sources: ['care-compare'] },
  ],
  advantages: ['Compare a variety of housing arrangements, including conventional rentals, owned homes and communities with shared amenities.', 'You can shortlist places by the climate, activity and community features you personally value.'],
  drawbacks: ['Weather can change utility bills and how much time you spend outdoors. Check seasonal conditions and quote costs for the specific home.', 'Location can change travel time and what you pay out of pocket for care. Check access to the services you expect to use.'],
  methodology: {
    factors: [
      { label: 'Housing affordability', weight: 30 }, { label: 'General living expenses', weight: 20 },
      { label: 'Healthcare accessibility', weight: 20 }, { label: 'Taxes and financial considerations', weight: 15 },
      { label: 'Transportation and accessibility', weight: 10 }, { label: 'Lifestyle considerations', weight: 5 },
    ],
    paragraphs: [
      'Arizona is currently an unranked research shortlist. The priorities are prompts for comparing places. Evidence-based picks require verified figures for the exact places shown.',
      'Before ranking, use comparable measures from the same reporting period and geographic level. Clearly identify incorporated cities and Census-designated places. A county or metro figure can provide context when labeled separately. Keep missing measures visible and leave a destination unscored when comparable evidence is insufficient.',
      'For a future ranked edition, normalize comparable measures on a common scale, with direction set consistently so that a higher normalized value is better. Explain how each factor is measured and publish any changes to the weights shown here. Use documented access measures, with the ability to reach routine care distinguished from the presence of a hospital.',
    ],
  },
  faqs: [
    { question: 'How much money do I need to retire in Arizona?', answer: 'Build a budget around an actual housing quote and your own expected expenses. Add irregular costs, such as home repairs or medical bills, by dividing your annual estimate by 12. Compare that total with the income you expect to receive after withholding.', sources: [] },
    { question: 'How can I find the most affordable place to retire in Arizona?', answer: 'Compare homes you would actually live in, then add property charges, utilities, insurance and transportation. Census housing estimates are useful for screening places. Request current local quotes before deciding where to move.', sources: ['acs'] },
    { question: 'How do I check whether Arizona will tax my retirement income?', answer: 'Use the current Arizona individual income tax instructions to check each source of income. Keep Social Security, employer pensions and retirement account distributions separate as you work through the instructions.', sources: ['azdor', 'irs'] },
  ],
  tools: [
    'retirement-calculator', '401k-calculator', 'arizona-mortgage-calculator', 'arizona-paycheck-calculator',
    'social-security-benefits-calculator', 'compound-interest-calculator', 'debt-to-income-ratio-calculator', 'mortgage-calculator',
  ],
  sources: [
    { id: 'acs', organization: 'U.S. Census Bureau', title: 'American Community Survey five-year data', url: 'https://www.census.gov/data/developers/data-sets/acs-5year.html', notes: 'Verify housing estimates and age counts at state and place levels. Record margins of error and whether an estimate describes all households, owners or renters.' },
    { id: 'azdor', organization: 'Arizona Department of Revenue', title: 'Individual income tax forms', url: 'https://azdor.gov/forms/individual', notes: 'Check instructions, eligibility and applicable tax year for every retirement income claim.' },
    { id: 'az-tax-rates', organization: 'Arizona Department of Revenue', title: 'Transaction privilege tax rates', url: 'https://azdor.gov/business/transaction-privilege-tax/tax-rate-table', notes: 'Use the appropriate jurisdiction and transaction category when documenting taxes on purchases.' },
    { id: 'irs', organization: 'Internal Revenue Service', title: 'Retirement plans', url: 'https://www.irs.gov/retirement-plans', notes: 'Check applicable rules for retirement distributions and benefits.' },
    { id: 'care-compare', organization: 'Centers for Medicare & Medicaid Services', title: 'Medicare Care Compare', url: 'https://www.medicare.gov/care-compare/', notes: 'Record the provider type, geography and reporting date. Confirm plan network and availability separately.' },
    { id: 'medicare-costs', organization: 'Centers for Medicare & Medicaid Services', title: 'What does Medicare cost?', url: 'https://www.medicare.gov/basics/costs/medicare-costs', notes: 'Separate premiums, deductibles, copayments and location-specific plan details.' },
  ],
};
