import { defineGame } from '../game';
import type { TypingRound } from '../typing/typing-round';
import { planTypingRound } from './round';
import { TypeWordBoard } from './type-word-board';

/**
 * Escribe la palabra (design/DESIGN.md §14): production, one word per round, for reviews of words that have left the
 * learning phase.
 */
export const typeWord = defineGame<TypingRound>({
  exerciseType: 'type-word',
  recallKind: 'production',
  roles: ['review'],
  accepts: (_word, { graduated }) => graduated,
  roundSize: () => 1,
  planRound: ([word], _others, { allWords }) => planTypingRound(word, allWords),
  Board: TypeWordBoard,
});
