import { defineGame } from '../game';
import { typeWord } from '../type-word/game';
import { ListenChooseBoard } from './listen-choose-board';
import { planListeningRound } from './round';
import type { ListeningRound } from './round';

/**
 * Escucha y elige (design/DESIGN.md §14): recognition by ear, one word per round. Listening is harder than reading, so
 * it only reviews a word the learner last wrote correctly without a hint.
 */
export const listenChoose = defineGame<ListeningRound>({
  exerciseType: 'listen-choose',
  recallKind: 'recognition',
  roles: ['review'],
  needsListening: true,
  accepts: (word, { graduated, lastAnswer }) =>
    word.audio !== null &&
    graduated &&
    lastAnswer !== null &&
    lastAnswer.exerciseType === typeWord.exerciseType &&
    lastAnswer.correct &&
    lastAnswer.hintsUsed === 0,
  roundSize: () => 1,
  planRound: ([word], others, { allWords }) => planListeningRound(word, others, allWords),
  Board: ListenChooseBoard,
});
