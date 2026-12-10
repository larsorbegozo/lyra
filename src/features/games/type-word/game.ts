import { defineGame } from '../game';
import type { TypingRound } from '../typing/typing-round';
import { planTypingRound } from './round';
import { TypeWordBoard } from './type-word-board';

/**
 * Escribe la palabra (design/DESIGN.md §14): production, one word per round, for reviews of words that have left the
 * learning phase, and for the last round of a new word.
 */
export const typeWord = defineGame<TypingRound>({
  exerciseType: 'type-word',
  recallKind: 'production',
  roles: ['new-produce', 'review'],
  // A word never answered (a new word's last round) is produced too; one still being learned is reviewed another way.
  accepts: (_word, { graduated, lastAnswer }) => graduated || lastAnswer === null,
  roundSize: () => 1,
  planRound: ([word], _others, { allWords }) => planTypingRound(word, allWords),
  Board: TypeWordBoard,
});
