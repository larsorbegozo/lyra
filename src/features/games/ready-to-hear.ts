import type { WordProgress } from '@/data/review-repository';
import type { StoredWord } from '@/data/word-repository';

import { typeWord } from './type-word/game';

/**
 * Listening is harder than reading, so the listening games only review a word with a recording that the learner last
 * wrote correctly without a hint (design/DESIGN.md §14, Escucha y elige).
 */
export const readyToHear = (word: StoredWord, { graduated, lastAnswer }: WordProgress): boolean =>
  word.audio !== null &&
  graduated &&
  lastAnswer !== null &&
  lastAnswer.exerciseType === typeWord.exerciseType &&
  lastAnswer.correct &&
  lastAnswer.hintsUsed === 0;
