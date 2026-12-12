type Choice = { label: string; providerId?: string; providerIds?: string[]; weight?: number; required?: boolean; note?: string };
export type RecommendationQuestion = { prompt: string; choices: Choice[] };
export type RecommendationConflict = { answers: [number, number][]; message: string; heading?: string };

export function scoreRecommendation(
  questions: RecommendationQuestion[],
  answers: Partial<Record<number, number>>,
  providerIds: string[],
  conflicts: RecommendationConflict[] = [],
) {
  const choices = questions.map((question, index) => question.choices[answers[index] ?? -1]);
  const supports = (choice: Choice | undefined, id: string) => choice?.providerId === id || choice?.providerIds?.includes(id);
  const scores = providerIds.map(providerId => choices.reduce((sum, choice) =>
    sum + (supports(choice, providerId) ? (choice?.weight ?? 1) : 0), 0));
  const required = choices.filter(choice => choice?.required);
  const eligible = providerIds.filter(id => required.every(choice => supports(choice, id)));
  const candidates = eligible.length ? eligible : providerIds;
  const highest = Math.max(...candidates.map(id => scores[providerIds.indexOf(id)]));
  const conflict = conflicts.find(rule => rule.answers.every(([question, choice]) => answers[question] === choice))
    ?? (eligible.length ? undefined : { answers: [], message: 'Confirm whether one provider can meet all mandatory requirements or whether you need separate services.' });
  return {
    leaders: candidates.filter(id => scores[providerIds.indexOf(id)] === highest),
    conflict,
    reasons: choices.filter((choice): choice is Choice => Boolean(choice?.providerId || choice?.providerIds?.length || choice?.note)),
  };
}
