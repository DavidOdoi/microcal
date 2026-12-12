import Link from 'next/link';
import Markdown from 'react-markdown';
import content from '@/content/income-tax/texas.json';
import { davidOdoi } from '@/lib/editorial';
import { calculatorPath } from '@/lib/calculator-path';
import { getCalculator } from '@/lib/site-data';
import { CalculatorArticlePage, calculatorArticleMetadata } from './CalculatorArticlePage';
import { TexasIncomeTaxCalculator } from './TexasIncomeTaxCalculator';

const slug = 'texas-income-tax-calculator';
const description = 'Calculate your Texas income taxes, federal income tax, Social Security, Medicare and estimated take-home income with our free Texas tax calculator.';
export const texasIncomeTaxMetadata = calculatorArticleMetadata(slug, 'Texas Income Tax Calculator 2026', description);

const related = ['texas-paycheck-calculator', 'texas-mortgage-calculator', 'income-tax-calculator', 'salary-to-hourly-calculator', '1099-tax-calculator', 'compound-interest-calculator'];

const instructions = content.sections.find(section => section.id === 'how-to-use')!;

function TexasIncomeTaxGuide() {
  return <>
    <section className="finance-article-section" id={instructions.id}>
      <h2>How to use this calculator</h2>
      {instructions.blocks.map((block, index) => <Markdown key={index} skipHtml>{block.markdown}</Markdown>)}
    </section>
    <section className="finance-article-section" id="quick-answer">
      <h2>{content.sections[0].heading}</h2>
      <Markdown skipHtml>{content.sections[0].blocks[0].markdown}</Markdown>
    </section>
    <details className="finance-advanced">
      <summary>On this page</summary>
      <nav aria-label="Table of contents">
        <ul>{content.sections.slice(1).map(({ id, heading }) => <li key={id}><a href={`#${id}`}>{heading}</a></li>)}
          <li><a href="#faq">Frequently asked questions</a></li><li><a href="#sources">Official sources</a></li>
        </ul>
      </nav>
    </details>
    {content.sections.filter(section => section.id !== instructions.id).map(({ id, heading, blocks }, index) => <section className="finance-article-section" id={index === 0 ? 'tax-rates' : id} key={id}>
      <h2>{index === 0 ? 'Texas and federal tax rates at a glance' : heading}</h2>
      {(index === 0 ? blocks.slice(1) : blocks).map((block, blockIndex) => block.rows && block.columns ? (
        <div className="finance-table-wrap" key={blockIndex} tabIndex={0} role="region" aria-label={block.caption}>
          <table><caption>{block.caption}</caption>
            <thead><tr>{block.columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{block.rows.map(([key, ...values]) => <tr key={key}><th scope="row">{key}</th>
              {values.map((value, cell) => <td key={cell}>{value}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      ) : <Markdown key={blockIndex} skipHtml>{block.markdown}</Markdown>)}
      {id === 'methodology' && <p>We checked the 2026 calculation examples on December 12, 2026 against the site’s federal brackets and payroll formulas.</p>}
    </section>)}
    <section className="finance-article-section" id="faq"><h2>Frequently asked questions</h2>
      {content.faqs.map(({ question, answer }) => <details className="finance-advanced" key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}
    </section>
    <section className="finance-article-section"><h2>Related calculators</h2><ul>
      {related.flatMap(slug => {
        const tool = getCalculator(slug);
        return tool?.status === 'live' ? [<li key={slug}><Link href={calculatorPath(tool)}>{tool.name}</Link></li>] : [];
      })}
    </ul></section>
    <section className="finance-article-section" id="sources"><h2>Official research sources</h2><ul>
      <li><a href="https://www.irs.gov/irb/2025-45_IRB">IRS 2026 federal income tax adjustments</a></li>
      <li><a href="https://www.ssa.gov/oact/COLA/cbb.html">SSA annual Social Security wage limits</a></li>
      <li><a href="https://www.irs.gov/taxtopics/tc751">IRS Social Security and Medicare tax guidance</a></li>
      <li><a href="https://www.irs.gov/taxtopics/tc424">IRS 401(k) tax treatment</a></li>
      <li><a href="https://statutes.capitol.texas.gov/Docs/CN/htm/CN.8.htm">Texas Constitution, Article VIII</a></li>
    </ul></section>
  </>;
}

export function TexasIncomeTaxCalculatorPage() {
  return <CalculatorArticlePage slug={slug} name="Texas Income Tax Calculator" category="taxes" categoryName="Tax Calculators"
    description={description} intro={content.intro} author={davidOdoi}
    calculator={<TexasIncomeTaxCalculator />} article={<TexasIncomeTaxGuide />} />;
}
