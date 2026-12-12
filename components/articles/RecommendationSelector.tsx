'use client';

import { useId, useState } from 'react';
import type { SelectorConfig } from '@/lib/commercial-comparison';
import { CommercialProviderLink, type ComparisonDestination } from './CommercialProviderLink';
import { scoreRecommendation } from '@/lib/comparison-recommendation';
import styles from './CommercialComparison.module.css';

export function RecommendationSelector({ config, products, slug, mortgage }: {
  config: SelectorConfig;
  products: ComparisonDestination[];
  slug: string;
  mortgage?: boolean;
}) {
  const id = useId();
  const [answers, setAnswers] = useState<Partial<Record<number, number>>>({});
  const answered = Object.keys(answers).length;
  const total = config.questions.length;
  const { leaders: leaderIds, conflict, reasons } = scoreRecommendation(config.questions, answers, products.map(product => product.id), config.conflicts);
  const leaders = products.filter(product => leaderIds.includes(product.id));
  const winner = !conflict && leaders.length === 1 ? leaders[0] : undefined;
  const result = conflict?.message ?? (winner ? config.recommendations[winner.id] : config.tie);

  return <section id="recommendation" className={styles.selector} aria-labelledby="recommendation-heading">
    <h2 id="recommendation-heading">{mortgage ? 'Which mortgage option should you compare first?' : 'Which platform fits your business?'}</h2>
    <p>{mortgage ? 'Use these trade-offs to prepare for a discussion with your lender or servicer.' : 'Answers are weighted by the requirements they identify. This is an editorial suggestion.'}</p>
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
          <strong>{winner ? (mortgage ? `Consider ${winner.name}` : products.length === 1 ? `Evaluate ${winner.name}’s services` : `Explore ${winner.name} first`) : conflict ? (conflict.heading ?? 'Compare separate services') : mortgage ? 'Compare the trade-offs' : 'Compare equivalent packages'}</strong>
          <p>{result}</p>
          {config.guidance && <p>{config.guidance}</p>}
          {reasons.length > 0 && <ul>{reasons.map((choice, index) => <li key={index}>{choice.note ?? choice.label}</li>)}</ul>}
        </> : 'Answer all questions to see a recommendation.'}
      </div>
      <div className={styles.resultActions}>
        {!mortgage && answered === total && (winner ? [winner] : conflict ? products : leaders).map(product =>
          <CommercialProviderLink key={product.id} product={product} slug={slug} placement="selector" />)}
        <button type="reset" disabled={!answered}>Start again</button>
      </div>
    </form>
  </section>;
}
