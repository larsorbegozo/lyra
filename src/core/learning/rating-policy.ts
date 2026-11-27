import type { AnswerPurpose, GameResult, Rating, ReviewEvent } from './types';

/**
 * The only place a game result becomes a rating. Initial policy, to be tuned with real data, never per game:
 *  - a placement answer -> no rating: it measures where the learner starts and never schedules a word
 *    (docs/ARCHITECTURE.md, Placement test)
 *  - wrong -> again
 *  - correct with any hint -> hard
 *  - correct, recognition exercise -> good (recognition is capped at good)
 *  - correct, unaided, production exercise -> easy
 */
export function rateResult(result: GameResult, purpose: 'study'): Rating;
export function rateResult(result: GameResult, purpose: 'placement'): null;
export function rateResult(result: GameResult, purpose: AnswerPurpose): Rating | null {
  if (purpose === 'placement') return null;
  if (!result.correct) return 'again';
  if (result.hintsUsed > 0) return 'hard';
  if (result.recallKind === 'production') return 'easy';
  return 'good';
}

/**
 * Whether an event schedules its word. Replay, the sky's learning order and memory stats read only these; an unrated
 * event (a placement answer) is history and activity, nothing more.
 */
export const isRated = (event: ReviewEvent): event is ReviewEvent & { rating: Rating } => event.rating !== null;
