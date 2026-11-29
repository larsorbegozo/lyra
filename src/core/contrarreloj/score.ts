import type { TimedClock } from './clock';

// Scores and personal records, derived from stored rows and never cached (docs/ARCHITECTURE.md, Contrarreloj).

/** What a score needs of a stored answer (a `ReviewEvent` fits). `runId` is absent outside a timed run. */
export interface RunAnswer {
  runId?: string;
  correct: boolean;
}

/** What a run was, besides being a study session: stored on its row when it reaches the end of its clock. */
export interface TimedRun {
  clock: TimedClock;
  /** The format's exercise type. */
  format: string;
  seed: string;
}

/** The choices that make two runs comparable: the same clock, format and language pair. */
export interface RunCategory {
  clock: TimedClock;
  /** The format's exercise type, compared and never branched on. */
  format: string;
  targetLanguage: string;
  learnerLanguage: string;
}

/** A run that reached the end of its clock. A run left early is not one. */
export interface FinishedRun extends RunCategory {
  id: string;
}

/** The score of every run with a stored answer: its right answers. */
export function runScores(answers: readonly RunAnswer[]): Map<string, number> {
  const scores = new Map<string, number>();
  for (const { runId, correct } of answers) {
    if (runId !== undefined) scores.set(runId, (scores.get(runId) ?? 0) + Number(correct));
  }
  return scores;
}

/**
 * The best score among the finished runs of a category, or null before the first one. To tell whether a run set a new
 * record, leave it out of `runs`.
 */
export function personalRecord(
  runs: readonly FinishedRun[],
  answers: readonly RunAnswer[],
  { clock, format, targetLanguage, learnerLanguage }: RunCategory,
): number | null {
  const comparable = runs.filter(
    (run) =>
      run.clock === clock &&
      run.format === format &&
      run.targetLanguage === targetLanguage &&
      run.learnerLanguage === learnerLanguage,
  );
  if (comparable.length === 0) return null;
  const scores = runScores(answers);
  return Math.max(...comparable.map((run) => scores.get(run.id) ?? 0));
}
