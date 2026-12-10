import { defineGame } from '../game';
import { CompleteSentenceBoard } from './complete-sentence-board';
import { canCompleteSentence, planCompleteRound } from './round';
import type { CompleteRound } from './round';

/**
 * Completa la frase (design/DESIGN.md §14): recognition in context, one word per round. It takes reviews, and the second round of new
 * words, whose example sentence contains the term as written; the rest stay with Word Match.
 */
export const completeSentence = defineGame<CompleteRound>({
  exerciseType: 'complete-sentence',
  recallKind: 'recognition',
  roles: ['new-context', 'review'],
  accepts: canCompleteSentence,
  roundSize: () => 1,
  planRound: ([word], others) => planCompleteRound(word, others),
  Board: CompleteSentenceBoard,
});
