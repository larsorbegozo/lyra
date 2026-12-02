// Escucha y escribe (design/DESIGN.md §14): the word is asked by ear, so a term the pack lists as sounding like it
// answers what was heard, though it is not the word.

import type { StoredWord } from '@/data/word-repository';

import { typingRound } from '../typing/typing-round';
import type { TypingRound } from '../typing/typing-round';

export const planDictationRound = (word: StoredWord): TypingRound => typingRound(word, word.soundsLike);
