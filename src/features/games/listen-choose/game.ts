import { readyToHear } from '../ready-to-hear';
import { defineGame } from '../game';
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
  roles: ['review'],
  needsListening: true,
  accepts: readyToHear,
  roundSize: () => 1,
  planRound: ([word], others, { allWords }) => planListeningRound(word, others, allWords),
  Board: ListenChooseBoard,
});
