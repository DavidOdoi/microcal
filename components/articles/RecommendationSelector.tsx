'use client';

import { useId, useState } from 'react';
import type { SelectorConfig } from '@/lib/commercial-comparison';
import { CommercialProviderLink, type ComparisonDestination } from './CommercialProviderLink';
import styles from './CommercialComparison.module.css';

export function RecommendationSelector({ config, products, slug }: {
  config: SelectorConfig;
  products: ComparisonDestination[];
  slug: string;
}) {
  const id = useId();
  const [answers, setAnswers] = useState<Partial<Record<number, number>>>({});
  const answered = Object.keys(answers).length;
  const total = config.questions.length;
  const scores = products.map(product => ({
    product,
    score: config.questions.reduce((sum, question, index) => {
      const answer = answers[index];
      return sum + (answer !== undefined && question.choices[answer]?.providerId === product.id ? 1 : 0);
    }, 0),
  }));
  const highest = Math.max(...scores.map(({ score }) => score));
  const leaders = scores.filter(({ score }) => score === highest);
  const winner = answered === total && leaders.length === 1 ? leaders[0].product : undefined;
  const result = winner ? config.recommendations[winner.id] : config.tie;
  const tieHeading = products.length === 2 ? 'Both platforms fit your answers' : 'Several platforms match your answers';

  return <section id="recommendation" className={styles.selector} aria-labelledby="recommendation-heading">
    <h2 id="recommendation-heading">Which platform fits your business?</h2>
    <p>Each answer adds one point to the product it favors. Neutral answers add zero.</p>
    <label htmlFor={`${id}-progress`}>{answered} of {total} answered</label>
    <progress id={`${id}-progress`} value={answered} max={total} />
    <form onReset={() => setAnswers({})}>
      <div className={styles.questions}>
        {config.questions.map((question, index) => <fieldset key={question.prompt}>
          <legend>{question.prompt}</legend>
          {question.choices.map((choice, choiceIndex) => <label key={choice.label}>
            <input type="radio" name={`${id}-${index}`} checked={answers[index] === choiceIndex}
              onChange={() => setAnswers(current => ({ ...current, [index]: choiceIndex }))} />
            <span>{choice.label}</span>
          </label>)}
        </fieldset>)}
      </div>
      <div className={styles.result} role="status">
        {answered === total ? <>
          <strong>{winner ? `Explore ${winner.name} first` : tieHeading}</strong>
          <p>{result}</p>
        </> : 'Answer all questions to see a recommendation.'}
      </div>
      <div className={styles.resultActions}>
        {answered === total && (winner ? [winner] : leaders.map(({ product }) => product)).map(product =>
          <CommercialProviderLink key={product.id} product={product} slug={slug} placement="selector" />)}
        <button type="reset" disabled={!answered}>Start again</button>
      </div>
    </form>
  </section>;
}
