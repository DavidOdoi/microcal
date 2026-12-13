import Link from 'next/link';
import Markdown from 'react-markdown';
import { calculatorPath } from '@/lib/calculator-path';
import { davidOdoi } from '@/lib/editorial';
import { getCalculator } from '@/lib/site-data';
import { estimateStateIncomeTax, incomeTaxStateName, stateIncomeTaxRules, type StateIncomeTaxCode } from '@/lib/state-income-tax-estimates';
import { CalculatorArticlePage, calculatorArticleMetadata } from './CalculatorArticlePage';
import { StateIncomeTaxCalculator } from './TexasIncomeTaxCalculator';
import alabama from '@/content/income-tax/alabama.json';
import alaska from '@/content/income-tax/alaska.json';
import arizona from '@/content/income-tax/arizona.json';
import arkansas from '@/content/income-tax/arkansas.json';
import california from '@/content/income-tax/california.json';
import colorado from '@/content/income-tax/colorado.json';
import connecticut from '@/content/income-tax/connecticut.json';
import delaware from '@/content/income-tax/delaware.json';
import florida from '@/content/income-tax/florida.json';
import georgia from '@/content/income-tax/georgia.json';
import hawaii from '@/content/income-tax/hawaii.json';
import idaho from '@/content/income-tax/idaho.json';
import illinois from '@/content/income-tax/illinois.json';
import indiana from '@/content/income-tax/indiana.json';
import iowa from '@/content/income-tax/iowa.json';
import kansas from '@/content/income-tax/kansas.json';
import kentucky from '@/content/income-tax/kentucky.json';
import louisiana from '@/content/income-tax/louisiana.json';
import maine from '@/content/income-tax/maine.json';
import maryland from '@/content/income-tax/maryland.json';
import massachusetts from '@/content/income-tax/massachusetts.json';
import michigan from '@/content/income-tax/michigan.json';
import minnesota from '@/content/income-tax/minnesota.json';
import mississippi from '@/content/income-tax/mississippi.json';
import missouri from '@/content/income-tax/missouri.json';

import montana from '@/content/income-tax/montana.json';
import nevada from '@/content/income-tax/nevada.json';
import newHampshire from '@/content/income-tax/new-hampshire.json';
import newJersey from '@/content/income-tax/new-jersey.json';
import newMexico from '@/content/income-tax/new-mexico.json';
import newYork from '@/content/income-tax/new-york.json';
import northDakota from '@/content/income-tax/north-dakota.json';
import ohio from '@/content/income-tax/ohio.json';
import oklahoma from '@/content/income-tax/oklahoma.json';
import oregon from '@/content/income-tax/oregon.json';
import pennsylvania from '@/content/income-tax/pennsylvania.json';
import rhodeIsland from '@/content/income-tax/rhode-island.json';
import southCarolina from '@/content/income-tax/south-carolina.json';
import southDakota from '@/content/income-tax/south-dakota.json';

const guides = { alabama, alaska, arizona, arkansas, california, colorado, connecticut, delaware, florida, georgia, hawaii, idaho, illinois, indiana, iowa, kansas, kentucky, louisiana, maine, maryland, massachusetts, michigan, minnesota, mississippi, missouri, montana, nevada,
  'new-hampshire': newHampshire, 'new-jersey': newJersey, 'new-mexico': newMexico, 'new-york': newYork, 'north-dakota': northDakota, ohio, oklahoma, oregon, pennsylvania, 'rhode-island': rhodeIsland, 'south-carolina': southCarolina, 'south-dakota': southDakota,
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usd = (cents: number) => currency.format(cents / 100);

type GuideSection = { heading: string; id: string; blocks: ({ markdown: string } | { rows: string[][]; caption: string })[] };

function GuideSection({ section }: { section: GuideSection }) {
  const id = section.id.includes('methodology') ? 'calculation-methodology' : section.id;
  return <section className="finance-article-section" id={id}>
    <h2>{section.heading}</h2>
    {id === 'calculation-methodology' && <p>The federal estimate uses the <a href="https://www.irs.gov/irb/2025-45_IRB">IRS’s 2026 tax brackets and deductions</a>.</p>}
    {section.blocks.map((block, index) => 'rows' in block ? (
      <div className="finance-table-wrap" key={index} role="region" tabIndex={0} aria-label={block.caption}>
        <table><caption>{block.caption}</caption>
          <thead><tr>{block.rows[0].map((value, cell) => <th scope="col" key={cell}><Markdown skipHtml>{value}</Markdown></th>)}</tr></thead>
          <tbody>{block.rows.slice(1).map(([label, ...values], row) => <tr key={row}>
            <th scope="row"><Markdown skipHtml>{label}</Markdown></th>
            {values.map((value, cell) => <td key={cell}><Markdown skipHtml>{value}</Markdown></td>)}
          </tr>)}</tbody>
        </table>
      </div>
    ) : <Markdown key={index} skipHtml>{block.markdown}</Markdown>)}
  </section>;
}

function SalaryExamples({ code }: { code: StateIncomeTaxCode }) {
  if (code === 'idaho') return null;
  const expandedExamples = ['north-dakota', 'ohio', 'oklahoma', 'oregon', 'pennsylvania', 'rhode-island', 'south-carolina', 'south-dakota'].includes(code);
  const salaries = expandedExamples ? [30000, 50000, 75000, 100000, 150000, 200000] : [40000, 75000, 100000, 150000];
  const showPayrollColumns = ['south-carolina', 'south-dakota'].includes(code);
  if (showPayrollColumns) salaries.push(250000);
  const estimates = salaries.map(wages => estimateStateIncomeTax(code, {
    year: 2026, status: 'single', periods: 12, employee: { wages, traditional: 0, roth: 0, cafeteria: 0 },
    deduction: 'standard', itemized: 0, credits: 0, adjustments: 0,
  }, {
    dependents: 0, adjustments: 0, addbacks: 0, refundable: 0, localRate: 0,
    employeeOvertime: 0, spouseOvertime: 0, tips: 0, recapture: 0, dividend: 0,
  }));
  const example = estimates[salaries.indexOf(75000)];
  return <section className="finance-article-section" id="salary-examples">
    <h2>{incomeTaxStateName(code)} salary after tax by income level</h2>
    <p>These 2026 examples show the calculator’s estimates for a single employee using the default deductions and payroll assumptions, with no dependents, additional credits or local income tax.</p>
    <dl className="finance-breakdown">
      <div><dt>Worked example</dt><dd>{usd(example.gross)} annual W-2 salary</dd></div>
      <div><dt>Federal income tax</dt><dd>{usd(example.federalTax)}</dd></div>
      <div><dt>Social Security and Medicare</dt><dd>{usd(example.socialSecurity + example.medicare + example.additionalMedicare)}</dd></div>
      <div><dt>{incomeTaxStateName(code)} income tax</dt><dd>{usd(example.stateTax ?? 0)}</dd></div>
      {example.statePayroll > 0 && <div><dt>Employee state payroll contributions</dt><dd>{usd(example.statePayroll)}</dd></div>}
      <div><dt>Estimated annual take-home</dt><dd>{usd(example.cash ?? 0)}</dd></div>
    </dl>
    <div className="finance-table-wrap" role="region" tabIndex={0} aria-label="2026 salary examples">
      <table><caption>2026 take-home pay estimates</caption>
        <thead><tr>
          <th scope="col">Annual salary</th>
          {showPayrollColumns && <th scope="col">Federal income tax</th>}
          <th scope="col">State income tax</th>
          {showPayrollColumns && <th scope="col">Social Security and Medicare</th>}
          <th scope="col">Annual take-home</th>
          <th scope="col">Monthly average</th>
        </tr></thead>
        <tbody>{estimates.flatMap(({ gross, stateTax, cash, periodicCash, federalTax, socialSecurity, medicare, additionalMedicare }) => stateTax === null || cash === null || periodicCash === null ? [] : [<tr key={gross}>
          <th scope="row">{usd(gross)}</th>
          {showPayrollColumns && <td>{usd(federalTax)}</td>}
          <td>{usd(stateTax)}</td>
          {showPayrollColumns && <td>{usd(socialSecurity + medicare + additionalMedicare)}</td>}
          <td>{usd(cash)}</td><td>{usd(periodicCash)}</td>
        </tr>])}</tbody>
      </table>
    </div>
  </section>;
}

export function getStateIncomeTaxPage(slug: string) {
  if (!slug.endsWith('-income-tax-calculator')) return undefined;
  const key = slug.slice(0, -'-income-tax-calculator'.length);
  if (!Object.hasOwn(stateIncomeTaxRules, key)) return undefined;
  const code = key as StateIncomeTaxCode;
  const guide = guides[code];
  const name = `${incomeTaxStateName(code)} Income Tax Calculator`;
  const sections: GuideSection[] = guide.sections;
  const instructions = sections.find(section => section.id === 'how-to-use')!;
  const related = [`${code}-paycheck-calculator`, ['rhode-island', 'south-carolina'].includes(code) ? 'mortgage-calculator' : `${code}-mortgage-calculator`, 'income-tax-calculator', 'texas-income-tax-calculator', '1099-tax-calculator', ...(code === 'new-hampshire' ? ['massachusetts-income-tax-calculator'] : []),
    ...(code === 'rhode-island' ? ['pennsylvania-income-tax-calculator', 'massachusetts-income-tax-calculator', 'connecticut-income-tax-calculator'] : []),
    ...(['massachusetts', 'connecticut'].includes(code) ? ['rhode-island-income-tax-calculator'] : []),
    ...(code === 'south-carolina' ? ['north-carolina-income-tax-calculator', 'georgia-income-tax-calculator', 'rhode-island-income-tax-calculator'] : []),
    ...(['georgia', 'rhode-island'].includes(code) ? ['south-carolina-income-tax-calculator'] : []),
    ...(code === 'south-dakota' ? ['north-dakota-income-tax-calculator', 'nebraska-income-tax-calculator', 'minnesota-income-tax-calculator'] : []),
    ...(['north-dakota', 'minnesota'].includes(code) ? ['south-dakota-income-tax-calculator'] : []),
    ...(code === 'new-york' ? ['new-jersey-income-tax-calculator', 'new-mexico-income-tax-calculator', 'massachusetts-income-tax-calculator'] : []),
    ...(code === 'north-dakota' ? ['north-carolina-income-tax-calculator', 'minnesota-income-tax-calculator', 'montana-income-tax-calculator'] : [])];
  return {
    category: 'taxes',
    categoryRedirect: `/calculators/${slug}/`,
    metadata: calculatorArticleMetadata(slug, `${name} ${['rhode-island', 'south-dakota'].includes(code) ? '2026–2027' : '2026'}`, guide.description),
    Component: () => <CalculatorArticlePage slug={slug} name={name} category="taxes" categoryName="Tax Calculators"
      description={guide.description} intro={guide.intro} author={davidOdoi}
      calculator={<StateIncomeTaxCalculator code={code} />}
      article={<>
        <GuideSection section={instructions} />
        {sections.filter(section => section !== instructions).map((section, index) => index === 0
          ? <div key={section.id}><GuideSection section={section} /><SalaryExamples code={code} /></div>
          : <GuideSection section={section} key={section.id} />)}
        <section className="finance-article-section" id="faq"><h2>Frequently asked questions</h2>
          {guide.faqs.map(({ question, answer }) => <details className="finance-advanced" key={question}>
            <summary>{question}</summary><Markdown skipHtml>{answer}</Markdown>
          </details>)}
        </section>
        <section className="finance-article-section"><h2>Related calculators</h2><ul>
          {related.flatMap(relatedSlug => {
            const tool = getCalculator(relatedSlug);
            return tool?.status === 'live' ? [<li key={relatedSlug}><Link href={calculatorPath(tool)}>{tool.name}</Link></li>] : [];
          })}
        </ul></section>
      </>} />,
  };
}
