// A study session (design/DESIGN.md §14, "Session"): which words, in what order, and what happens after an answer.
// Pure data in, data out. The runner in src/features/games stores the answers; this file only decides.

export type SessionItemKind = 'review' | 'new';

export interface SessionItem {
  wordId: string;
  kind: SessionItemKind;
  /** True for the second chance after a wrong answer; a game uses it to pick an easier exercise. */
  retry: boolean;
}

/** Due reviews take at most this share of a session, so new words always get room. */
export const REVIEW_SHARE = 0.6;
/** A wrong word comes back this many items later (or at the end of a shorter session). */
export const RETRY_GAP = 3;

export interface SessionCandidates {
  /** Words due for review, most overdue first. */
  dueWordIds: readonly string[];
  /** Words never studied, in the order the pack teaches them. */
  newWordIds: readonly string[];
}

/**
 * Picks a session of `size` items: due reviews first (at most REVIEW_SHARE of the session), then new words. When there
 * are not enough new words, more reviews fill the space; when there is not enough of either, the session is shorter.
 */
export function planSession({ dueWordIds, newWordIds }: SessionCandidates, size: number): SessionItem[] {
  const reviewCap = Math.floor(size * REVIEW_SHARE);
  const reviews = dueWordIds.slice(0, reviewCap);
  const fresh = newWordIds.slice(0, size - reviews.length);
  const moreReviews = dueWordIds.slice(reviewCap, reviewCap + size - reviews.length - fresh.length);
  return [
    ...[...reviews, ...moreReviews].map((wordId) => ({ wordId, kind: 'review' as const, retry: false })),
    ...fresh.map((wordId) => ({ wordId, kind: 'new' as const, retry: false })),
  ];
}

export interface SessionState {
  /** Items still to answer, in order. */
  queue: readonly SessionItem[];
  /** Answers given so far, retries included. */
  answered: number;
  /** Words whose first answer in this session was already stored. */
  rated: ReadonlySet<string>;
}

export function startSession(items: readonly SessionItem[]): SessionState {
  return { queue: items, answered: 0, rated: new Set() };
}

export interface RecordedAnswer {
  state: SessionState;
  /** Only the first attempt at a word in a session is rated and stored (design/DESIGN.md §14). */
  firstAttempt: boolean;
}

/**
 * Takes the learner's answer for one queued word off the queue. A wrong first try brings the word back once, RETRY_GAP
 * items later, marked as a retry.
 */
export function recordAnswer(state: SessionState, wordId: string, correct: boolean): RecordedAnswer {
  const index = state.queue.findIndex((item) => item.wordId === wordId);
  if (index === -1) throw new Error(`"${wordId}" is not waiting in this session.`);
  const item = state.queue[index];
  const queue = state.queue.filter((_, i) => i !== index);
  if (!correct && !item.retry) {
    queue.splice(Math.min(index + RETRY_GAP, queue.length), 0, { ...item, retry: true });
  }
  const firstAttempt = !state.rated.has(wordId);
  return {
    state: { queue, answered: state.answered + 1, rated: firstAttempt ? new Set([...state.rated, wordId]) : state.rated },
    firstAttempt,
  };
}

/** Share of the session done, 0 to 1. A retry adds an item, so the bar can step back a little after a mistake. */
export function sessionProgress(state: SessionState): number {
  const total = state.answered + state.queue.length;
  return total === 0 ? 1 : state.answered / total;
}

export const isSessionComplete = (state: SessionState): boolean => state.queue.length === 0;
