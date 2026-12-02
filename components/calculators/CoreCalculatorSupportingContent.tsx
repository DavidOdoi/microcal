import Link from 'next/link';
import type { ReactNode } from 'react';

const guides: Record<string, ReactNode> = {
  'savings-calculator': <section>
    <h2>Compare ways to grow your savings</h2>
    <p>Use the <Link href="/savings/high-yield-savings-account-calculator/">High-Yield Savings Account Calculator</Link> to compare how different APYs affect your balance. If you’re comparing bank accounts, check the <a href="https://www.fdic.gov/resources/deposit-insurance">FDIC’s deposit insurance guidance</a> for coverage rules and limits.</p>
  </section>,
  'compound-interest-calculator': <section>
    <h2>Put compounding into a savings plan</h2>
    <p>The <a href="https://www.consumerfinance.gov/ask-cfpb/how-does-compound-interest-work-en-1683/">CFPB’s compound interest guide</a> explains how earned interest can earn interest of its own. Use the <Link href="/calculators/savings-calculator/">Savings Calculator</Link> to estimate the balance you could build with regular deposits.</p>
  </section>,
  '401k-calculator': <section>
    <h2>Plan for retirement income</h2>
    <p>Check the <a href="https://www.irs.gov/retirement-plans/401k-plans">IRS’s 401(k) plan guidance</a> for contribution and withdrawal rules. Then use the <Link href="/calculators/retirement-calculator/">Retirement Calculator</Link> to compare your projected savings with your spending target and other sources of income.</p>
  </section>,
  'credit-card-payoff-calculator': <section>
    <h2>Choose a payoff plan</h2>
    <p>Use the <a href="https://www.consumerfinance.gov/consumer-tools/credit-cards/">CFPB’s credit card guidance</a> when reviewing the terms on your statement. If you have more than one balance, compare the order in which you could pay them off with the <Link href="/calculators/debt-payoff-calculator/">Debt Payoff Calculator</Link>.</p>
  </section>,
  'budget-calculator': <section>
    <h2>Turn your monthly budget into a savings goal</h2>
    <p>Review several months of expenses with the <a href="https://www.consumerfinance.gov/owning-a-home/prepare/assess-your-spending/">CFPB’s guide to assessing your spending</a> to catch bills that don’t come due every month. Use the <Link href="/savings/emergency-fund-calculator/">Emergency Fund Calculator</Link> to set a cash reserve target based on your essential costs.</p>
  </section>,
};

export function coreCalculatorGuide(slug: string) {
  return Object.hasOwn(guides, slug) ? guides[slug] : undefined;
}
