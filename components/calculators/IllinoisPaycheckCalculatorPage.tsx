import content from '@/content/illinois-paycheck.json';
import { CalculatorArticlePage, calculatorArticleMetadata } from './CalculatorArticlePage';
import { NationalPaycheckCalculator } from './NationalPaycheckCalculator';
import { StatePaystubGuideArticle } from './StatePaystubGuidePage';

const slug = 'illinois-paycheck-calculator';
const description = 'Estimate 2026 Illinois take-home pay using federal and Illinois withholding from your paystub, plus estimates for Social Security and Medicare.';
export const illinoisPaycheckMetadata = calculatorArticleMetadata(slug, content.title, description);

export function IllinoisPaycheckCalculatorPage() {
  return <CalculatorArticlePage
    slug={slug}
    name={content.heading}
    category="taxes"
    categoryName="Taxes"
    description={description}
    intro="Use your paystub to estimate your Illinois take-home pay for 2026. Enter federal and Illinois income tax withholding. The calculator estimates Social Security and Medicare from the wages you provide."
    calculator={<NationalPaycheckCalculator paystubState={{ name: 'Illinois' }} />}
    article={<StatePaystubGuideArticle content={content} />}
  />;
}
