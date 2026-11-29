// Escribe la palabra (design/DESIGN.md §14): the rules of one round, as plain data. The board renders this state; it
// decides nothing itself.

import { targetLanguageOf } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

import { citationPrefix } from '../../vocabulary/word-text';
import { alternativeTerms, checkAnswer, withoutPrefix } from './answer-check';

export interface TypingRound {
  word: StoredWord;
  /** Terms that also answer the prompt (the word's own may be among them). */
  alternatives: readonly string[];
  targetLanguage: string;
}

export interface TypingState {
  /** A "Casi" was given: the next miss is final. */
  almost: boolean;
  /** The learner played the recording before answering. */
  listened: boolean;
  /** What to say about the last try while the round is still open. */
  notice: 'almost' | 'other-word' | null;
  /** The last thing typed that was not the word, to show next to it afterwards. */
  miss: string | null;
  outcome: 'correct' | 'wrong' | null;
}

export const startTyping: TypingState = { almost: false, listened: false, notice: null, miss: null, outcome: null };

export function planTypingRound(word: StoredWord, allWords: readonly StoredWord[]): TypingRound {
  const pack = allWords.filter((other) => other.packId === word.packId);
  return { word, alternatives: alternativeTerms(word, pack), targetLanguage: targetLanguageOf(word.packId) };
}

export function submitTyped(round: TypingRound, state: TypingState, typed: string): TypingState {
  if (state.outcome !== null || typed.trim() === '') return state;
  const bare = withoutPrefix(typed, citationPrefix(round.word), round.targetLanguage);
  const verdict = checkAnswer(bare, round.word.term, round.alternatives, round.targetLanguage);
  if (verdict === 'exact') return { ...state, notice: null, outcome: 'correct' };
  if (verdict === 'other-word') return { ...state, notice: 'other-word' };
  const missed = { ...state, miss: typed.trim() };
  if (verdict === 'close' && !state.almost) return { ...missed, almost: true, notice: 'almost' };
  return { ...missed, notice: null, outcome: 'wrong' };
}

/** "No lo sé": counts as wrong. */
export function giveUp(state: TypingState): TypingState {
  return state.outcome === null ? { ...state, notice: null, outcome: 'wrong' } : state;
}

/** The recording and a "Casi" are each a hint, so a right answer after either is rated Hard. */
export const hintsUsed = (state: TypingState): number => Number(state.listened) + Number(state.almost);
