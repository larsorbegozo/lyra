import { readyToHear } from '../ready-to-hear';
import { defineGame } from '../game';
import { ListenChooseBoard } from './listen-choose-board';
import { planListeningRound } from './round';
import type { ListeningRound } from './round';

const EXERCISE_TYPE = 'listen-choose';

/**
 * Escucha y elige (design/DESIGN.md §14): recognition by ear, one word per round. It takes turns with Escucha y
 * escribe over the words ready to be heard: it has every one not last heard here.
 */
export const listenChoose = defineGame<ListeningRound>({
  exerciseType: EXERCISE_TYPE,
  recallKind: 'recognition',
  roles: ['review'],
  needsListening: true,
  accepts: (word, progress) => readyToHear(word, progress) && progress.lastHeard !== EXERCISE_TYPE,
  roundSize: () => 1,
  planRound: ([word], others, { allWords }) => planListeningRound(word, others, allWords),
  Board: ListenChooseBoard,
});
