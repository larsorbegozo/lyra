import { completeSentence } from '../complete-sentence/game';
import { defineGame } from '../game';
import { BuildSentenceBoard } from './build-sentence-board';
import { canBuildSentence, planBuildRound } from './round';
import type { BuildRound } from './round';

/**
 * Ordena la frase (design/DESIGN.md §14): recognition, one word per round, putting the example sentence back in order.
 * It takes turns with Completa la frase over the same words: it has those whose latest answer was a right Completa la
 * frase, so it comes first in the registry. Only an example the pack checked has one right order.
 */
export const buildSentence = defineGame<BuildRound>({
  exerciseType: 'build-sentence',
  recallKind: 'recognition',
  roles: ['review'],
  accepts: (word, progress) =>
    word.exampleOrder === 'one' &&
    canBuildSentence(word) &&
    completeSentence.accepts(word, progress) &&
    progress.lastAnswer?.exerciseType === completeSentence.exerciseType &&
    progress.lastAnswer.correct,
  roundSize: () => 1,
  planRound: ([word]) => planBuildRound(word),
  Board: BuildSentenceBoard,
});
