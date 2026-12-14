import Link from 'next/link';
import Markdown from 'react-markdown';
import content from '@/content/income-tax/tennessee.json';
import { calculatorPath } from '@/lib/calculator-path';
import { davidOdoi } from '@/lib/editorial';
import { federalOrdinaryTax, standardDeductions } from '@/lib/federal-tax';
import { calculateFica } from '@/lib/payroll-calculations';
import { getCalculator } from '@/lib/site-data';
import { calculateTexasIncomeTax, type TexasIncomeTaxInput } from '@/lib/texas-income-tax-calculations';
import { CalculatorArticlePage, calculatorArticleMetadata } from './CalculatorArticlePage';
import { TennesseeIncomeTaxCalculator } from './TexasIncomeTaxCalculator';

const slug = 'tennessee-income-tax-calculator';
const name = 'Tennessee Income Tax Calculator';
const description = 'Estimate your 2026 or 2027 Tennessee take-home pay after federal income tax, Social Security, and Medicare. Tennessee has no personal state income tax.';

export const tennesseeIncomeTaxMetadata = calculatorArticleMetadata(slug, `${name} 2026–2027`, description);

const related = [
  'tennessee-paycheck-calculator',
  'tennessee-mortgage-calculator',
  'south-dakota-income-tax-calculator',
  'kentucky-income-tax-calculator',
  'georgia-income-tax-calculator',
  'income-tax-calculator',
  '1099-tax-calculator',
];

type Table = { caption: string; columns: string[]; rows: string[][] };
const table = (caption: string, columns: string[], rows: string[][]): Table => ({ caption, columns, rows });
const dollar = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 });
const money = (cents: number) => dollar.format(cents / 100);
const exactMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const exact = (cents: number) => exactMoney.format(cents / 100);
const employee = (wages: number, traditional = 0) => ({ wages, traditional, roth: 0, cafeteria: 0 });
const estimate = (wages: number, overrides: Partial<TexasIncomeTaxInput> = {}) => calculateTexasIncomeTax({
  year: 2026, status: 'single', employee: employee(wages), periods: 12,
  deduction: 'standard', itemized: 0, adjustments: 0, credits: 0, ...overrides,
}, 0, true);
const fica = ({ socialSecurity, medicare, additionalMedicare }: ReturnType<typeof estimate>) =>
  socialSecurity + medicare + additionalMedicare;

function brackets(year: 2026 | 2027) {
  const schedule = (status: 'single' | 'joint') => federalOrdinaryTax(0, year, status).rows;
  const limit = ({ lower, upper }: ReturnType<typeof federalOrdinaryTax>['rows'][number]) =>
    lower === 0 ? `First ${dollar.format(upper)}`
      : Number.isFinite(upper) ? `Up to ${dollar.format(upper)}` : `Above ${dollar.format(lower)}`;
  const joint = schedule('joint');
  return table(`Federal income tax brackets for ${year}`, ['Marginal rate', 'Single taxable income', 'Married filing jointly'],
    schedule('single').map((row, index) => [`${Math.round(row.rate * 100)}%`, limit(row), limit(joint[index])]));
}

function exampleTables(): Record<string, Table> {
  const salaries = [30000, 50000, 75000, 100000, 150000, 200000, 250000];
  const example = estimate(75000);
  const joint = estimate(75000, { status: 'joint', spouse: employee(75000) });
  const retirement = estimate(75000, { employee: employee(75000, 5000) });
  const filingStatuses = [
    ['single', 'Single'], ['joint', 'Married filing jointly'], ['separate', 'Married filing separately'],
    ['head', 'Head of household'], ['joint', 'Qualifying surviving spouse'],
  ] as const;
  const periods = [[52, 'Weekly'], [26, 'Biweekly'], [24, 'Semimonthly'], [12, 'Monthly'], [1, 'Annually']] as const;

  return {
    state: table('Tennessee income tax by salary', ['Annual salary', '2026 state income tax', '2027 state income tax under current law'],
      salaries.filter(salary => salary !== 200000).map(salary => [dollar.format(salary), money(estimate(salary).stateTax), money(estimate(salary, { year: 2027 }).stateTax)])),
    brackets: brackets(2026),
    '2027-brackets': brackets(2027),
    'social-security': table('Social Security contribution limits', ['Tax year', 'Employee rate', 'Wage ceiling', 'Maximum employee contribution'],
      ([2026, 2027] as const).map(year => {
        const payroll = calculateFica({ year, currentWages: 250000, ytdSocialSecurityWages: 0, ytdMedicareWages: 0 });
        return [String(year), '6.2%', dollar.format(payroll.wageBase), dollar.format(payroll.socialSecurity)];
      })),
    deductions: table('Federal standard deductions', ['Filing status', '2026 standard deduction', '2027 standard deduction'],
      filingStatuses.map(([status, label]) => [label, dollar.format(standardDeductions[2026][status]), dollar.format(standardDeductions[2027][status])])),
    'example-brackets': table('Federal income tax on a $75,000 salary', ['Taxable income portion', 'Rate', 'Tax'], [
      ...example.federal.rows.filter(row => row.taxable > 0).map((row, index) => [
        `${['First', 'Next', 'Remaining'][index]} ${dollar.format(row.taxable)}`, `${Math.round(row.rate * 100)}%`, dollar.format(row.tax),
      ]),
      ['Total federal income tax', '', money(example.federalTax)],
    ]),
    'example-totals': table('Annual income after taxes on a $75,000 salary', ['Income or tax component', 'Amount'], [
      ['Gross annual salary', exact(example.gross)], ['Federal income tax', exact(example.federalTax)],
      ['Tennessee income tax', exact(example.stateTax)], ['Social Security', exact(example.socialSecurity)],
      ['Medicare', exact(example.medicare)], ['Total estimated taxes', exact(example.totalTax)],
      ['Annual income after taxes', exact(example.afterTax)], ['Average monthly income', exact(example.periodicAfterTax)],
    ]),
    salaries: table('2026 salary after taxes in Tennessee', ['Annual salary', 'Federal income tax', 'Federal payroll taxes', 'Annual income after taxes'],
      salaries.map(salary => {
        const result = estimate(salary);
        return [money(result.gross), money(result.federalTax), money(fica(result)), money(result.afterTax)];
      })),
    frequency: table('Pay frequency on a $75,000 salary', ['Pay frequency', 'Average income after taxes'],
      periods.map(([periods, label]) => [label, exact(estimate(75000, { periods }).periodicAfterTax)])),
    joint: table('2026 joint return with two $75,000 salaries', ['Financial component', 'Amount'], [
      ['Combined annual salary', money(joint.gross)], ['Federal standard deduction', dollar.format(joint.federal.deduction)],
      ['Federal taxable income', dollar.format(joint.federal.taxableIncome)], ['Federal income tax', money(joint.federalTax)],
      ['Tennessee income tax', money(joint.stateTax)], ['Combined Social Security and Medicare', money(fica(joint))],
      ['Annual household income after taxes', money(joint.afterTax)], ['Average monthly household income', exact(joint.periodicAfterTax)],
    ]),
    retirement: table('2026 salary with a $5,000 traditional 401(k) contribution', ['Financial component', 'Amount'], [
      ['Gross annual salary', money(retirement.gross)], ['Traditional 401(k) contribution', money(retirement.deductions)],
      ['Federal adjusted gross income', dollar.format(retirement.federal.agi)], ['Federal taxable income', dollar.format(retirement.federal.taxableIncome)],
      ['Federal income tax', money(retirement.federalTax)], ['Tennessee income tax', money(retirement.stateTax)],
      ['Social Security and Medicare', money(fica(retirement))], ['Income after taxes', money(retirement.afterTax)],
      ['Cash take-home after contribution', money(retirement.cash)],
    ]),
    comparison: table('2026 and 2027 Tennessee take-home pay for single filers', ['Annual salary', '2026 after taxes', '2027 after taxes'],
      [75000, 250000].map(salary => [
        dollar.format(salary), exact(estimate(salary).afterTax), exact(estimate(salary, { year: 2027 }).afterTax),
      ])),
  };
}

function TennesseeIncomeTaxGuide() {
  const tables = exampleTables();
  return <>
    <details className="finance-advanced">
      <summary>On this page</summary>
      <nav aria-label="Table of contents"><ul>
        {content.sections.map(({ id, heading }) => <li key={id}><a href={`#${id}`}>{heading}</a></li>)}
        <li><a href="#faq">Frequently asked questions</a></li>
      </ul></nav>
    </details>
    {content.sections.map(({ id, heading, blocks }) => <section className="finance-article-section" id={id} key={id}>
      <h2>{heading}</h2>
      {blocks.map((block, index) => {
        if ('markdown' in block && block.markdown) return <Markdown key={index} skipHtml>{block.markdown}</Markdown>;
        const table = 'table' in block && block.table ? tables[block.table] : block;
        if (!('columns' in table) || !table.columns) return null;
        const { caption, columns, rows } = table;
        return <div className="finance-table-wrap" key={index} tabIndex={0} role="region" aria-label={caption}>
          <table><caption>{caption}</caption>
            <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{rows.map(([label, ...values]) => <tr key={label}><th scope="row">{label}</th>
              {values.map((value, cell) => <td key={cell}>{value}</td>)}
            </tr>)}</tbody>
          </table>
        </div>;
      })}
    </section>)}
    <section className="finance-article-section" id="faq">
      <h2>Frequently asked questions</h2>
      {content.faqs.map(({ question, answer }) => <details className="finance-advanced" key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}
    </section>
    <section className="finance-article-section"><h2>Related calculators</h2><ul>
      {related.flatMap(slug => {
        const tool = getCalculator(slug);
        return tool?.status === 'live' ? [<li key={slug}><Link href={calculatorPath(tool)}>
          {slug === '1099-tax-calculator' ? 'Self-Employment Tax Calculator' : tool.name}
        </Link></li>] : [];
      })}
    </ul><p>{content.closing}</p></section>
  </>;
}

export function TennesseeIncomeTaxCalculatorPage() {
  return <CalculatorArticlePage slug={slug} name={name} category="taxes" categoryName="Tax Calculators"
    description={description} intro={content.intro} author={davidOdoi}
    calculator={<TennesseeIncomeTaxCalculator />} article={<TennesseeIncomeTaxGuide />} />;
}
