import type { AnswerPurpose, GameResult, Rating } from './types';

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
export function rateResult(result: GameResult, purpose: AnswerPurpose): Rating | null;
export function rateResult(result: GameResult, purpose: AnswerPurpose): Rating | null {
  if (purpose === 'placement') return null;
  if (!result.correct) return 'again';
  if (result.hintsUsed > 0) return 'hard';
  if (result.recallKind === 'production') return 'easy';
  return 'good';
}
