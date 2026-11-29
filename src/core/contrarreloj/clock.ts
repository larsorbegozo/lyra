// The clock of a timed run (docs/ARCHITECTURE.md, Contrarreloj). It is never stored: it follows from when the run
// started, its rules and its answers, and time changes only when an answer is stored.

/** The clocks a learner can choose. Stored on a finished run, so never renamed once shipped. */
export const TIMED_CLOCKS = ['fixed-60', 'refill'] as const;
export type TimedClock = (typeof TIMED_CLOCKS)[number];

/** A clock as numbers. The feature says which values each clock and format use; nothing here knows a format. */
export interface ClockRules {
  startMs: number;
  /** The most time the clock ever holds. */
  capMs: number;
  /** Added by a right answer. */
  gainMs: number;
  /** Taken away by a wrong answer. */
  lossMs: number;
}

export interface TimedAnswer {
  answeredAtMs: number;
  correct: boolean;
}

/**
 * When the clock reaches 0 after `answer`, given when it would have before it. An answer given once the clock has
 * reached 0 changes nothing.
 */
export function endAfterAnswer(rules: ClockRules, endsAtMs: number, { answeredAtMs, correct }: TimedAnswer): number {
  const left = endsAtMs - answeredAtMs;
  if (left <= 0) return endsAtMs;
  const next = left + (correct ? rules.gainMs : -rules.lossMs);
  return answeredAtMs + Math.min(Math.max(next, 0), rules.capMs);
}

/** When the clock of a run reaches 0: the start, then every answer in the order given. */
export function clockEndsAt(rules: ClockRules, startedAtMs: number, answers: readonly TimedAnswer[]): number {
  return [...answers]
    .sort((a, b) => a.answeredAtMs - b.answeredAtMs)
    .reduce((endsAtMs, answer) => endAfterAnswer(rules, endsAtMs, answer), startedAtMs + rules.startMs);
}
