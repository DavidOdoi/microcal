import map from './arizona-map.json';
import type { GuideSource, RetirementDestination, RetirementGuide } from '@/lib/retirement-guide-types';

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

const localResources: Record<typeof places[number][0], Omit<GuideSource, 'id'>> = {
  tucson: { organization: 'City of Tucson', title: 'Tucson city services and transportation', url: 'https://www.tucsonaz.gov/', notes: 'Start with the city’s transportation resources when planning trips from a prospective home.' },
  prescott: { organization: 'City of Prescott', title: 'Prescott city services and utilities', url: 'https://prescott-az.gov/', notes: 'Use the city’s utility and public works contacts to check services for a candidate property.' },
  scottsdale: { organization: 'City of Scottsdale', title: 'Scottsdale resident services', url: 'https://www.scottsdaleaz.gov/', notes: 'Check city services and local transportation, then request association fees and disclosures separately for an individual property.' },
  'green-valley': { organization: 'Pima County', title: 'Pima County services for Green Valley', url: 'https://www.pima.gov/', notes: 'Check county services for the address you are considering, including transportation and property resources.' },
  mesa: { organization: 'City of Mesa', title: 'Mesa city services and transportation', url: 'https://www.mesaaz.gov/', notes: 'Use the city’s transportation resources to see which routes might serve a candidate property.' },
  peoria: { organization: 'City of Peoria', title: 'Peoria city services and transportation', url: 'https://www.peoriaaz.gov/', notes: 'Check travel options and public services near the addresses on your shortlist.' },
  'sun-city': { organization: 'Recreation Centers of Sun City', title: 'Sun City recreation membership and fees', url: 'https://suncityaz.org/', notes: 'Review the operator’s membership information and confirm which requirements apply to an individual property.' },
  flagstaff: { organization: 'City of Flagstaff', title: 'Flagstaff public works and winter services', url: 'https://www.flagstaff.az.gov/', notes: 'Use city public works information to check how local streets are serviced in winter.' },
  sedona: { organization: 'City of Sedona', title: 'Sedona city services and transportation', url: 'https://www.sedonaaz.gov/', notes: 'Check the city’s transportation resources for trips you would make regularly.' },
  yuma: { organization: 'City of Yuma', title: 'Yuma city services and utilities', url: 'https://www.yumaaz.gov/', notes: 'Use local utility and public service information alongside the property’s past bills.' },
};

const planningNotes: Record<string, string> = {
  tucson: 'On a scouting trip, try the route from each candidate home to the pharmacy or doctor you would use most. Repeat the trip at your usual appointment time. If you expect to stop driving, run that same trip using the alternatives you would have.',
  prescott: 'Before budgeting for a purchase, ask who maintains the road and whether exterior upkeep falls to you. A lower asking price can be offset by repairs. Compare your home inspection estimates and annual insurance quotes alongside the purchase price.',
  scottsdale: 'For any property with an association fee, list the expenses it covers and compare those with the expenses you would pay directly in another home. A low quoted payment can leave you underbudgeted if the monthly fee or an upcoming assessment is excluded.',
  'green-valley': 'If you’re comparing communities with shared facilities, ask to see the current fee schedule and whether payment is mandatory. Make a second budget for the same home without paid activities so you can see which costs you actually control.',
  mesa: 'Start by picking the errands that you expect to do every week. Map those trips from a few addresses rather than applying one transportation budget across the city. Include parking, rideshare costs or a second vehicle only when your routine calls for it.',
  peoria: 'Compare at least two addresses using the same list of errands and appointments. A home that fits the housing budget may leave fewer options when a family member needs the car. Include what a backup trip would cost and how readily you could arrange it.',
  'sun-city': 'Ask which features of the individual home you can change if mobility needs shift. List the improvements you’d want, such as a level entrance or a zero-threshold shower, and ask for quotes before counting on a renovation to fit your budget.',
  flagstaff: 'Compare how much you would spend over a full year. Request past heating and utility bills for the specific home, and ask how snow removal or winter access is handled. Include a repair reserve if those responsibilities come with the property.',
  sedona: 'Think through an ordinary week as well as the activities you hope to do after moving. Price routine trips to appointments and grocery stores, then compare the cost of living close to recreation with the cost of driving there occasionally.',
  yuma: 'Ask for utility bills from both summer and winter and build the annual total into your monthly budget. If you plan to spend part of the year elsewhere, include overlapping housing costs and check how you would keep up with prescriptions and appointments.',
};

const destinations: RetirementDestination[] = places.map(([id, name, geography, summary, priority, care, living]) => ({
  id, name, geography, summary, figures: {}, priorities: [priority],
  image: {
    kind: 'map',
    src: `/images/retirement/arizona/${id}-arizona-locator-map.webp`,
    alt: `Locator map marking ${name} on an outline of Arizona with county boundaries.`,
    width: 1000,
    height: 660,
    creator: 'Map by MicroFinancePost',
    sourceUrl: '/images/retirement/arizona/map-sources.txt',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  profile: [
    { title: 'Housing and daily living', paragraphs: [living], sources: [`local-${id}`] },
    { title: 'Healthcare access', paragraphs: [care], sources: ['care-compare'] },
    { title: 'What to check on a visit', paragraphs: [planningNotes[id]], sources: [] },
  ],
  advantages: [], drawbacks: [],
  bestFor: priority,
  sources: [],
}));

export const arizonaRetirementGuide: RetirementGuide = {
  status: 'published',
  editorial: { author: 'MicroFinancePost', authorType: 'Organization', authorPath: '/about/', publishedOn: '2026-11-30' },
  slug: 'best-places-to-retire-in-arizona',
  state: 'Arizona',
  title: '10 Places to Consider for Retirement in Arizona',
  seoTitle: '10 Places to Retire in Arizona and How to Compare Them | MicroFinancePost',
  description: 'Compare housing, healthcare, taxes and day-to-day expenses for retirement in Arizona and build your own retirement budget.',
  intro: [
    'What would your retirement income actually cover in Arizona? Start with the housing you can afford, the care you need and the trips you would make every week. Then use the budget calculator to see how those choices fit together.',
    'The ten places below are starting points for a shortlist. Use the same assumptions for each place so your decision reflects the home you would choose and the services you would use.',
    'Start with a realistic housing quote and build outward. A home with a smaller payment could require a larger transportation budget. A more expensive rental could be cheaper overall if it places you close to clinicians and everyday services. Compare the full monthly cost for each address you’re considering.',
  ],
  highlights: [],
  figures: [],
  selection: 'shortlist',
  map: { outline: map.outline, points: Object.fromEntries(Object.entries(map.points).map(([id, point]) => [id, [point[0], point[1]] as const])) },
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
      'The destinations are presented as an unranked shortlist. The research focus identifies a question to ask about each place. It does not say that a city outperforms another on housing, transportation, healthcare or any other measure.',
      'When you compare Census estimates, use the same reporting period and check the geographic definition. Green Valley and Sun City are Census-designated places. A countywide or metro-area median covers a broader housing market. Use it as context for the region and get current quotes for the address you are considering.',
      'The weights below are a suggested starting point for your own decision. You can give healthcare a higher weight if you need regular specialist visits, for example. Rate actual locations using the same criteria, leave unknowns blank, and revisit your comparison after you have housing quotes and have tested the trips you would make regularly.',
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
    ...places.map(([id]) => ({ id: `local-${id}`, ...localResources[id] })),
    { id: 'acs', organization: 'U.S. Census Bureau', title: 'American Community Survey five-year data', url: 'https://www.census.gov/data/developers/data-sets/acs-5year.html', notes: 'Look up state and place estimates separately. Margins of error and the population covered by a measure matter when comparing places.' },
    { id: 'azdor', organization: 'Arizona Department of Revenue', title: 'Individual income tax forms', url: 'https://azdor.gov/forms/individual', notes: 'Use the instructions for the relevant tax year to check how each kind of retirement income is treated.' },
    { id: 'az-tax-rates', organization: 'Arizona Department of Revenue', title: 'Transaction privilege tax rates', url: 'https://azdor.gov/business/transaction-privilege-tax/tax-rate-table', notes: 'Use the appropriate jurisdiction and transaction category when documenting taxes on purchases.' },
    { id: 'irs', organization: 'Internal Revenue Service', title: 'Retirement plans', url: 'https://www.irs.gov/retirement-plans', notes: 'Check applicable rules for retirement distributions and benefits.' },
    { id: 'care-compare', organization: 'Centers for Medicare & Medicaid Services', title: 'Medicare Care Compare', url: 'https://www.medicare.gov/care-compare/', notes: 'Look up providers and facilities near a specific address. Confirm the plan network and whether a provider is accepting patients.' },
    { id: 'medicare-costs', organization: 'Centers for Medicare & Medicaid Services', title: 'What does Medicare cost?', url: 'https://www.medicare.gov/basics/costs/medicare-costs', notes: 'Separate premiums, deductibles, copayments and location-specific plan details.' },
  ],
};
