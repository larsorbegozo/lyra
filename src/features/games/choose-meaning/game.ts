import { defineGame } from '../game';
import { ChooseMeaningBoard } from './choose-meaning-board';
import { planMeaningRound } from './round';
import type { MeaningRound } from './round';

/**
 * Elige el significado (design/DESIGN.md §14): recognition, one word per round. The easier game, so the registry lists
 * it before Word Match: it takes new words (after their intro card) and the retry after a mistake.
 */
export const chooseMeaning = defineGame<MeaningRound>({
  exerciseType: 'choose-meaning',
  recallKind: 'recognition',
  roles: ['new-recognize', 'retry'],
  accepts: () => true,
  roundSize: () => 1,
  planRound: ([word], others) => planMeaningRound(word, others),
  Board: ChooseMeaningBoard,
});
