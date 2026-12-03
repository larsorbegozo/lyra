import { defineGame } from '../game';
import { listenChoose } from '../listen-choose/game';
import { readyToHear } from '../ready-to-hear';
import type { TypingRound } from '../typing/typing-round';
import { ListenTypeBoard } from './listen-type-board';
import { planDictationRound } from './round';

/**
 * Escucha y escribe (design/DESIGN.md §14): production by ear, one word per round. It takes turns with Escucha y elige
 * over the words ready to be heard: it has those last heard there, so it comes first in the registry.
 */
export const listenType = defineGame<TypingRound>({
  exerciseType: 'listen-type',
  recallKind: 'production',
  roles: ['review'],
  needsListening: true,
  accepts: (word, progress) => readyToHear(word, progress) && progress.lastHeard === listenChoose.exerciseType,
  roundSize: () => 1,
  planRound: ([word]) => planDictationRound(word),
  Board: ListenTypeBoard,
});
