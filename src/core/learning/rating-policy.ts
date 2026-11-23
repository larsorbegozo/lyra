import type { GameResult, Rating } from './types';

/**
 * The only place a game result becomes a rating. Initial policy, to be tuned with real data, never per game:
 *  - wrong -> again
 *  - correct with any hint -> hard
 *  - correct, recognition exercise -> good (recognition is capped at good)
 *  - correct, unaided, production exercise -> easy
 */
export function rateResult(result: GameResult): Rating {
  if (!result.correct) return 'again';
  if (result.hintsUsed > 0) return 'hard';
  if (result.recallKind === 'production') return 'easy';
  return 'good';
}
