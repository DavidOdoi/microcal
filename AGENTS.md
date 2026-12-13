# Calculator design and content

- Use the shared calculator design in `components/calculators/CalculatorDesign.tsx` and the calculator rules in `app/globals.css` for every new or redesigned calculator. HELOC is the reference implementation.
- Use white input cards, a pale green results card, compact fields with visible units, green primary actions, and responsive two-column layouts that stack on mobile. Keep advanced inputs and schedules accessible in expandable sections.
- Reuse `CalculatorLayout`, `CalculatorNumberField`, and `PaymentSummary` where applicable. Keep calculation logic in `lib` and preserve its tested formulas when changing presentation.
- Existing calculators share the same visual tokens and `finance-*` classes. Extend these shared styles rather than introducing a separate visual theme per calculator.
- HELOC uses an explicit Calculate Payment action and Reset. Keep results labeled as awaiting recalculation when inputs change.
- Preserve page intros unless the user asks to change them. When the user supplies replacement supporting content, preserve their wording and structure, replace the old article and FAQs, and add relevant internal links around existing phrases without adding filler.
- Verify both `/calculators/[slug]/` and the calculator's canonical category URL. Run calculator tests, route checks against the running app, lint, and a production build. For visual changes, check desktop and mobile, input changes, calculation, reset, and validation in a browser.

## “Best” keyword articles

- Use [Best Credit Unions in California](https://www.microfinancepost.com/best-credit-unions-in-california/) as the reference. Render new “Best” articles with the shared `RoundupArticle` template in `components/articles/RoundupArticle.tsx` and its existing 18 px body styling.
- Follow the roundup order for the byline and introduction, top picks, comparison table, interactive comparison, detailed reviews, buying guide, methodology, three FAQs, and final verdict. Add a calculator where it helps the reader compare.
- Target about 1,800 words of editorial copy. Include search-focused metadata, clear attribution, and official source links for the claims the draft relies on. Preserve the conditions and dates attached to supplied figures. State the scope of the research accurately.
- Publish each draft for review before proceeding to the next one, unless the user asks to publish the batch together.

## Article source links

- Place external links on descriptive text in the article. In comparison tables, link the plan name, fee amount, promotion, or feature value directly to its source. Store source URLs in the article data so the shared components can render the links. Keep citations next to the claims they support and leave standalone source lists out of the page.
