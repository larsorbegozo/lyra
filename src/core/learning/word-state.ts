import type { CardState } from './types';

// What the learner sees as a word's state (design/DESIGN.md §9): Nueva, Aprendiendo, Familiar, Dominada. Defined once
// here and used by every screen, so a star, a badge, a filter and a statistic can never disagree. Pure and derived:
// it reads a card, which is itself derived from review events, so a forgotten word moves back down by itself.

export type WordState = 'new' | 'learning' | 'familiar' | 'mastered';

/** Every state, from least to most known. The order screens list them in. */
export const WORD_STATES: readonly WordState[] = ['new', 'learning', 'familiar', 'mastered'];

/**
 * Memory stability, in days, from which a reviewed card counts as Familiar or Dominada. Stability is the number of
 * days until the chance of recalling the word falls to 90%. Measured with the scheduler wrapper, a card answered "good"
 * each time it falls due has a stability of about 4, 11, 31 and 86 days after its first four reviews, so it is Familiar
 * after two and Dominada after four. Reviewing early grows it more slowly, so it takes longer.
 */
export const FAMILIAR_STABILITY_DAYS = 7;
export const MASTERED_STABILITY_DAYS = 60;

/**
 * The state of a word from its card (null when it was never answered). A card still in its learning steps, or one that
 * was forgotten and is being relearned, is Aprendiendo whatever its stability: a star never shows more than the data
 * supports, and it dims after a lapse (🔒 design/DESIGN.md §9).
 */
export function wordState(card: CardState | null): WordState {
  if (card === null) return 'new';
  if (card.phase !== 'review') return 'learning';
  if (card.memory.stability >= MASTERED_STABILITY_DAYS) return 'mastered';
  if (card.memory.stability >= FAMILIAR_STABILITY_DAYS) return 'familiar';
  return 'learning';
}

/** Whether a word needs reviewing by `now`. A word never studied is not due; it is new. */
export const isDue = (card: CardState | null, now: Date): boolean => card !== null && new Date(card.dueAt) <= now;
