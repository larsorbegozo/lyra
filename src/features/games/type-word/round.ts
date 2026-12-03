// Escribe la palabra (design/DESIGN.md §14): the word is asked with its meaning, so any pack word that also means it
// answers the prompt.

import type { StoredWord } from '@/data/word-repository';

import { alternativeTerms } from '../typing/answer-check';
import { typingRound } from '../typing/typing-round';
import type { TypingRound } from '../typing/typing-round';

export function planTypingRound(word: StoredWord, allWords: readonly StoredWord[]): TypingRound {
  const pack = allWords.filter((other) => other.packId === word.packId);
  return typingRound(word, alternativeTerms(word, pack));
}
