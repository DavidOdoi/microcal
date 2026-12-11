import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from './PageHero';

const pages = {
  'editorial-policy': {
    title: 'Editorial Policy',
    intro: 'How MicroFinancePost presents financial information, comparisons and estimates.',
    sections: [
      ['Scope and attribution', 'We publish educational calculators and guides. Article bylines identify the responsible contributor when recorded, or MicroFinancePost for organization-attributed material. The site identifies a reviewer when the article has a documented reviewer.'],
      ['Research and recommendations', 'Our comparisons identify the products covered, explain the factors used to evaluate them, and describe limitations that affect the result. Financial terms can change. The article identifies open verification questions where they are documented.'],
      ['Commercial relationships', 'A commission is never a selection criterion. We identify sponsored links when present. See our affiliate disclosure for how those links are treated.'],
    ],
  },
  'fact-checking-policy': {
    title: 'Fact-Checking Policy',
    intro: 'How to interpret sources and verification labels on MicroFinancePost.',
    sections: [
      ['Source hierarchy', 'For product-specific fees, rates and eligibility, the most relevant evidence is the provider’s current product disclosure or fee schedule. For government rules and published statistics, use the issuing agency or regulator. Use a provider homepage to locate the specific document that supports a figure.'],
      ['Dates and verification', 'A research date identifies when the available research was recorded. An access date identifies when a specific source was accessed. A verification date is shown only where a verification is recorded. Publication and article update dates describe the article.'],
      ['Open verification items', 'Figures marked Verification pending or Not verified need confirmation before you rely on them. Existing material may carry older research or links that need a more precise source.'],
    ],
  },
  'corrections-policy': {
    title: 'Corrections Policy',
    intro: 'How to report a possible error in a guide or calculation.',
    sections: [
      ['Send a correction', 'Use our contact page and include the page URL, the exact claim or calculator input, the result you expected, and an official source if available. Leave out account numbers, tax IDs and other personal financial information.'],
      ['How corrections are handled', 'For a reported content error, the relevant product document or official data release can establish what changed. For a calculator error, exact inputs make it possible to reproduce the result. When a correction is made, the affected article or calculator is the place to check the revised information.'],
      ['Changing terms', 'Providers can change rates, fees and eligibility after publication. When the article provides a verification date, use it to judge how recent the check was.'],
    ],
  },
  'affiliate-disclosure': {
    title: 'Affiliate Disclosure',
    intro: 'How to identify commercial links on MicroFinancePost.',
    sections: [
      ['Affiliate links', 'Where a page contains a link identified as an affiliate link, MicroFinancePost may receive a commission if you take a qualifying action. The page discloses the relationship and marks the sponsored link.'],
      ['How products are evaluated', 'We base comparisons on the financial terms, features and restrictions described in the article. Eligibility, pricing and availability depend on the provider’s current terms. Calculator formulas are independent of commercial relationships.'],
    ],
  },
  methodology: {
    title: 'Research Methodology',
    intro: 'How to read the criteria, evidence and limitations in MicroFinancePost guides.',
    sections: [
      ['What a comparison covers', 'The providers listed in a guide define the scope of its comparison. Banking and credit union guides focus on account costs, access and eligibility. Lending guides focus on rates, fees, repayment and qualification. Investment platform guides focus on costs, features and restrictions. Software guides focus on pricing, capabilities and fit.'],
      ['How comparisons are made', 'Read the article’s methodology for its criteria and sources. Recommendations are tied to the reader needs and trade-offs described in the guide. Public product information can support a desk comparison. Any firsthand test or review should name the activity actually performed.'],
      ['How to use the results', 'Check source dates and conditions before acting. Where product terms have not been verified, use the provider’s current disclosures. The financial calculators model stated assumptions and are intended for educational estimates.'],
    ],
  },
  'calculator-methodology': {
    title: 'Calculator Methodology',
    intro: 'How MicroFinancePost calculates estimates and how to check the results.',
    sections: [
      ['Formulas and inputs', 'The Calculation methodology section on a calculator explains the model, defines inputs and gives an example. Read the calculator’s guide and field notes for details on optional inputs, supported scenarios and exclusions. User-entered rates and balances are scenario inputs.'],
      ['Data and reporting periods', 'Tax, payroll, benefit and inflation tools document applicable years or data periods. Where a tool takes a rate or withholding amount from you, use a current statement or disclosure. Published government tables and releases are the reference for statutory figures and historical data.'],
      ['Validation and limitations', 'We use automated calculation tests for implemented test cases and route checks for the pages covered by those suites. Tests check the modeled behavior, including representative cases and input boundaries where covered. Estimates can differ from statements, tax returns or quotes because rules, rounding and individual circumstances differ.'],
    ],
  },
} as const;

export type PolicySlug = keyof typeof pages;

export function policyMetadata(slug: PolicySlug): Metadata {
  const { title, intro } = pages[slug];
  return { title: `${title} — MicroFinancePost`, description: intro, alternates: { canonical: `/${slug}/` } };
}

export function EditorialPolicyPage({ slug }: { slug: PolicySlug }) {
  const { title, intro, sections } = pages[slug];
  return <>
    <PageHero editorial={slug === 'calculator-methodology' ? { methodologyHref: '/calculator-methodology/' } : {}} eyebrow="MicroFinancePost" title={title}>{intro}</PageHero>
    <article className="container-site section-block narrow-content legal-content">
      {sections.map(([heading, text]) => <section key={heading}><h2>{heading}</h2><p>{text}</p></section>)}
      <p><Link href="/about/">About MicroFinancePost</Link> · <Link href="/contact/">Contact us</Link> · <Link href="/terms-of-service/#third-parties">Terms of service</Link></p>
    </article>
  </>;
}
