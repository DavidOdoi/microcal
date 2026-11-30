# Retirement destination guides

The Arizona guide is published as an unranked planning guide. Run `npm run dev` and open `/best-places-to-retire-in-arizona/` to preview it. New draft guides return 404 in the production build and are excluded from the sitemap and public guide directories. Development sends `noindex, nofollow` for drafts.

## Adding a state

1. Copy `arizona.ts` to a new state data file and register it in `lib/retirement-guides.ts`. Use `best-places-to-retire-in-<state>` as its unique root slug. Keep the guide in draft while checking sources and previewing the layout.
2. Add destination records with stable fragment IDs, geographic definitions, evidence-backed descriptions, and three state-specific FAQ entries. Use `shortlist` unless comparable evidence supports ranking. For a ranking, store the destinations in published order and describe the measures, weights and missing-data treatment in the methodology.
3. Record each figure with a value, unit, place, reporting period, source ID, verification date and any calculation assumptions. Leave unavailable fields undefined. Add the underlying dataset or publication to `sources` and reference its ID wherever the guide uses it.
4. Store licensed destination photography locally and provide the intrinsic size, descriptive alt text, creator, source URL and license. Supply a hero photo for the article and its share card. Make each hypothetical budget editable through the calculator presets. Use existing calculator slugs in `tools`.
5. After editorial approval, set the status to `published` and supply the actual author, publication date. Include a verification date when recorded. Include a reviewer only if qualified and genuinely involved. The root URL, canonical, Article and breadcrumb markup, share metadata, sitemap and retirement directory all use the same record.

## Content schema

| Type | Data |
| --- | --- |
| `RetirementGuide` | Status and editorial metadata, state and slug, SEO copy, hero, highlights, statewide figures, destination list, budget scenarios, tax and health sections, methodology, related calculators, FAQs and sources |
| `RetirementDestination` | Stable ID, name and geography, picture credit, priority filters, comparable figures, healthcare access, profile sections, tradeoffs and source references |
| `GuideFigure` | Value, unit, geography, reporting period, source ID, date verified and assumptions |
| `GuideSource` | Organization, publication, URL, period, verification date and notes |
| `BudgetScenario` | Housing status and itemized illustrative monthly expenses |

The definitive types live in `lib/retirement-guide-types.ts`. The calculator sums the monthly amounts entered and annualizes by multiplying by 12. The simple view groups the same amounts used by the advanced view. Editing a grouped amount distributes it across its existing line items so the two views stay in sync. The mortgage escrow checkbox excludes separately entered taxes and homeowners insurance when the loan payment already includes them. A mortgage-free scenario excludes mortgage payments while retaining all other expenses. The results show budget cash flow.

The optional `map` stores a state outline and destination points keyed by the same IDs used in the profiles. The map uses a 320 × 320 view box. Alabama and Arizona points come from GeoNames and the state outlines come from the Census Bureau. See the attribution at `/images/retirement/interactive-map-sources.txt`.

## Alabama research for a future data edition

Preview `/best-places-to-retire-in-alabama/` with `npm run dev`. The published Alabama guide uses an unranked shortlist and includes both editable rental scenarios.

The batch gives statewide candidates of $209,900 for median owner-occupied home value, $1,007 for median gross rent, $1,433 for median monthly owner costs with a mortgage, $447 for owner costs without a mortgage, and 19.4% for the share aged 65 or older. Check each against Census QuickFacts or the corresponding ACS table and record its reporting period. Verify comparable city-level housing and age data, Alabama's tax treatment by income type, and photo reuse rights before adding them. Use actual destination photographs for the hero and ten profiles.

## Arizona research for a future data edition

- Retrieve comparable ACS estimates and margins of error for Arizona and the exact places in the shortlist. Document missing values and use a defensible approach for property taxes and any estimated retirement budget.
- Verify the applicable Arizona tax-year instructions and official guidance on retirement income, gains, property tax and transaction privilege tax.
- Verify healthcare access for each destination using Medicare or other official provider data, with dates, coverage caveats and a documented access method. Add relevant city-level transportation, climate and housing information.
- License and credit the hero and destination photos. Verify any evidence-based recommendations and record their verification dates before adding them.
