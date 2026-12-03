// A round of a game where the word is typed (design/DESIGN.md §14, Escribe la palabra and Escucha y escribe): its
// rules, as plain data. The board renders this state; it decides nothing itself.

import { targetLanguageOf } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

import { citationPrefix } from '../../vocabulary/word-text';
import { checkAnswer, withoutPrefix } from './answer-check';

export interface TypingRound {
  word: StoredWord;
  /** Terms that also answer the prompt (the word's own may be among them): typing one is no miss, only not it. */
  alternatives: readonly string[];
  targetLanguage: string;
}

export interface TypingState {
  /** A "Casi" was given: the next miss is final. */
  almost: boolean;
  /** The learner played the recording as a hint before answering. */
  listened: boolean;
  /** What to say about the last try while the round is still open. */
  notice: 'almost' | 'other-word' | null;
  /** The last thing typed that was not the word, to show next to it afterwards. */
  miss: string | null;
  outcome: 'correct' | 'wrong' | null;
}

export const startTyping: TypingState = { almost: false, listened: false, notice: null, miss: null, outcome: null };

export const typingRound = (word: StoredWord, alternatives: readonly string[]): TypingRound => ({
  word,
  alternatives,
  targetLanguage: targetLanguageOf(word.packId),
});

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

/** A recording played as a hint and a "Casi" are each a hint, so a right answer after either is rated Hard. */
export const hintsUsed = (state: TypingState): number => Number(state.listened) + Number(state.almost);
