// Shared learning types. Plain data only: everything here is JSON-serializable so it can be stored and synced as-is.

/** How hard the exercise was on memory. A game declares this; the rating policy reads it. */
export type RecallKind =
  /** The learner picks or matches among options shown on screen (matching, multiple choice). */
  | 'recognition'
  /** The learner produces the answer from memory (typing a word, spelling a word heard in audio). */
  | 'production';

/** The one shape every game returns when the learner answers. */
export interface GameResult {
  wordId: string;
  /** Stable id of the exercise, for example `word-match`. Stored on every event; never branched on in src/core. */
  exerciseType: string;
  recallKind: RecallKind;
  correct: boolean;
  hintsUsed: number;
  responseTimeMs: number;
}

export type Rating = 'again' | 'hard' | 'good' | 'easy';

/**
 * Why an answer was given. A study answer schedules its word. An unrated one is stored like any answer but never rated,
 * so it creates and changes no card: the placement test, which only measures where the learner starts, and practice of a
 * word that was not waiting (Repaso). Decided by whoever asks, never by a game board.
 */
export type AnswerPurpose = 'study' | 'unrated';

/**
 * An immutable review event. Card state is always derived by replaying these; the app never updates or deletes one.
 * `rating` is stored (not recomputed on replay) so a later change of the rating policy cannot rewrite history.
 * An event with no rating is kept as history (activity, the placement it measured) and changes no card.
 */
export interface ReviewEvent {
  /** UUIDv7 generated on the device. Sorts in creation order. */
  id: string;
  wordId: string;
  exerciseType: string;
  /** Null for an answer that does not schedule its word (`AnswerPurpose`). Replay skips it. */
  rating: Rating | null;
  correct: boolean;
  hintsUsed: number;
  responseTimeMs: number;
  /** UTC timestamp, ISO 8601. */
  answeredAt: string;
  /** The learner's local calendar date, `YYYY-MM-DD`. */
  localDate: string;
  deviceId: string;
  /** BCP 47 code of the language taught, from the word's pack. */
  targetLanguage: string;
  /** BCP 47 code of the language the translations are in, from the word's pack. */
  learnerLanguage: string;
  /** Version of the word's pack when the answer was given. Word ids are stable across versions. */
  packVersion: number;
  /** The timed run the answer belongs to (Contrarreloj), absent for every other answer. Nothing here reads it. */
  runId?: string;
}

export type CardPhase = 'new' | 'learning' | 'review' | 'relearning';

/** Derived scheduling state of one card (one per word). Rebuildable from events at any time. */
export interface CardState {
  /** Same as the word id: one card per word. */
  wordId: string;
  phase: CardPhase;
  /** UTC timestamp, ISO 8601. When the card is next due. */
  dueAt: string;
  /** UTC timestamp, ISO 8601, or null when the card has never been reviewed. */
  lastReviewAt: string | null;
  reps: number;
  lapses: number;
  /** Memory numbers owned by the scheduler wrapper. Only `scheduler.ts` and `word-state.ts` (the state labels) read them. */
  memory: SchedulerMemory;
}

export interface SchedulerMemory {
  stability: number;
  stabilityFast: number;
  difficulty: number;
  scheduledDays: number;
  learningStep: number;
  scheduleStatus: 'new' | 'learning' | 'review';
}
