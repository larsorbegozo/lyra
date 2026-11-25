import { defineGame } from '../game';
import { CompleteSentenceBoard } from './complete-sentence-board';
import { canCompleteSentence, planCompleteRound } from './round';
import type { CompleteRound } from './round';

/**
 * Completa la frase (design/DESIGN.md §14): recognition in context, one word per round. It takes reviews of words whose
 * example sentence contains the term as written; the rest of the reviews stay with Word Match.
 */
export const completeSentence = defineGame<CompleteRound>({
  exerciseType: 'complete-sentence',
  recallKind: 'recognition',
  roles: ['review'],
  accepts: canCompleteSentence,
  roundSize: () => 1,
  planRound: ([word], others) => planCompleteRound(word, others),
  Board: CompleteSentenceBoard,
});
