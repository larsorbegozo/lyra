import { QUICK_CHECK_EXERCISE } from '@/data/session-candidates';

import { ChooseMeaningBoard } from '../choose-meaning/choose-meaning-board';
import { planMeaningRound } from '../choose-meaning/round';
import type { MeaningRound } from '../choose-meaning/round';
import { defineGame } from '../game';

/**
 * The quick check (design/DESIGN.md §14, "Prueba de nivel"): Elige el significado for a word before the learner's start
 * point, with no card first, so the word's recording plays as it appears (§7). Its own exercise type, so how a chapter's checks went can be read from the events. The
 * wrong meanings come from the whole pack: words around the start of it would give the answer away.
 */
export const quickCheck = defineGame<MeaningRound>({
  exerciseType: QUICK_CHECK_EXERCISE,
  recallKind: 'recognition',
  roles: ['check'],
  accepts: () => true,
  roundSize: () => 1,
  planRound: ([word], _others, { allWords }) => ({
    ...planMeaningRound(
      word,
      allWords.filter((other) => other.packId === word.packId && other.id !== word.id),
    ),
    playsWordOnStart: true,
  }),
  Board: ChooseMeaningBoard,
});
