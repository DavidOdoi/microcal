type Choice = { label: string; providerId?: string; weight?: number; required?: boolean };
export type RecommendationQuestion = { prompt: string; choices: Choice[] };
export type RecommendationConflict = { answers: [number, number][]; message: string };

export function scoreRecommendation(
  questions: RecommendationQuestion[],
  answers: Partial<Record<number, number>>,
  providerIds: string[],
  conflicts: RecommendationConflict[] = [],
) {
  const choices = questions.map((question, index) => question.choices[answers[index] ?? -1]);
  const scores = providerIds.map(providerId => choices.reduce((sum, choice) =>
    sum + (choice?.providerId === providerId ? (choice.weight ?? 1) : 0), 0));
  const highest = Math.max(...scores);
  const required = new Set(choices.flatMap(choice => choice?.required && choice.providerId ? [choice.providerId] : []));
  return {
    leaders: required.size ? providerIds.filter(id => required.has(id)) : providerIds.filter((_, index) => scores[index] === highest),
    conflict: conflicts.find(rule => rule.answers.every(([question, choice]) => answers[question] === choice)),
    reasons: choices.filter((choice): choice is Choice => Boolean(choice?.providerId)),
  };
}
