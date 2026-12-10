import { canCompleteSentence } from '../complete-sentence/round';
import { defineGame } from '../game';
import { readyToHear } from '../ready-to-hear';
import { ListenChooseBoard } from './listen-choose-board';
import { planListeningRound } from './round';
import type { ListeningRound } from './round';

/**
 * Escucha y elige (design/DESIGN.md §14): recognition by ear, one word per round, for the words ready to be heard that
 * Escucha y escribe, ahead of it in the registry, does not take.
 */
export const listenChoose = defineGame<ListeningRound>({
  exerciseType: 'listen-choose',
  recallKind: 'recognition',
  roles: ['new-context', 'review'],
  needsListening: true,
  // A new word with a recording but no sentence to complete is heard in its second round.
  accepts: (word, progress) =>
    readyToHear(word, progress) || (word.audio !== null && progress.lastAnswer === null && !canCompleteSentence(word)),
  roundSize: () => 1,
  planRound: ([word], others, { allWords }) => planListeningRound(word, others, allWords),
  Board: ListenChooseBoard,
});
