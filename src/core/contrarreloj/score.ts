import type { TimedClock } from './clock';

// Scores and personal records, derived from stored rows and never cached (docs/ARCHITECTURE.md, Contrarreloj).

/** What a score needs of a stored answer. `runId` is null outside a timed run. */
export interface RunAnswer {
  runId: string | null;
  correct: boolean;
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

/** Right answers of one run. */
export const runScore = (runId: string, answers: readonly RunAnswer[]): number =>
  answers.filter((answer) => answer.runId === runId && answer.correct).length;

/**
 * The best score among the finished runs of a category, or null before the first one. To tell whether a run set a new
 * record, leave it out of `runs`.
 */
export function personalRecord(
  runs: readonly FinishedRun[],
  answers: readonly RunAnswer[],
  { clock, format, targetLanguage, learnerLanguage }: RunCategory,
): number | null {
  const scores = new Map(
    runs
      .filter(
        (run) =>
          run.clock === clock &&
          run.format === format &&
          run.targetLanguage === targetLanguage &&
          run.learnerLanguage === learnerLanguage,
      )
      .map((run) => [run.id, 0]),
  );
  if (scores.size === 0) return null;
  for (const { runId, correct } of answers) {
    const score = runId === null ? undefined : scores.get(runId);
    if (runId !== null && score !== undefined && correct) scores.set(runId, score + 1);
  }
  return Math.max(...scores.values());
}
