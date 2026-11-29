import type { AnswerPurpose, GameResult, Rating, ReviewEvent } from './types';

/**
 * The only place a game result becomes a rating. Initial policy, to be tuned with real data, never per game:
 *  - an unrated answer -> no rating: it never schedules a word (docs/ARCHITECTURE.md, Placement test and Repaso)
 *  - wrong -> again
 *  - correct with any hint -> hard
 *  - correct, recognition exercise -> good (recognition is capped at good)
 *  - correct, unaided, production exercise -> easy
 */
export function rateResult(result: GameResult, purpose: 'study'): Rating;
export function rateResult(result: GameResult, purpose: 'unrated'): null;
export function rateResult(result: GameResult, purpose: AnswerPurpose): Rating | null {
  if (purpose === 'unrated') return null;
  if (!result.correct) return 'again';
  if (result.hintsUsed > 0) return 'hard';
  if (result.recallKind === 'production') return 'easy';
  return 'good';
}

/**
 * Whether an event schedules its word. Replay, the sky's learning order and memory stats read only these; an unrated
 * event (a placement or practice-only answer) is history and activity, nothing more.
 */
export const isRated = (event: ReviewEvent): event is ReviewEvent & { rating: Rating } => event.rating !== null;
