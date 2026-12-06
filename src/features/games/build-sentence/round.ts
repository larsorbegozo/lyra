// Ordena la frase (design/DESIGN.md §14): the word's example cut into tiles, shuffled, to be put back in order. The
// round and every move on its answer line are plain data, free of React, so every rule is unit-tested; the board only
// draws this state.

import { shuffleOutOfOrder } from '@/core/random';
import type { StoredWord } from '@/data/word-repository';

/** Fewer tiles is no puzzle; more crowds a phone screen (design/DESIGN.md §14, "Which sentences"). */
const MIN_TILES = 3;
const MAX_TILES = 8;

export interface Tile {
  /** The tile's place in the sentence. Unique in a round; never shown. */
  id: number;
  text: string;
}

export interface BuildRound {
  word: StoredWord;
  /** The example's translation: the clue. */
  translation: string;
  /** Punctuation fixed before the first slot ("¿") and after the last one (". ? !"), never tiles. Often empty. */
  opening: string;
  closing: string;
  /** The tiles in the sentence's order: the answer. */
  tiles: readonly Tile[];
  /** The same tiles as the bank deals them: never reading in the answer's order. */
  bank: readonly Tile[];
}

/** The answer line while the learner builds it. */
export interface LineState {
  /** The ids of the placed tiles, left to right. */
  line: readonly number[];
  /** How many tiles at the start of the line the hint placed: they cannot be taken back. */
  locked: number;
  hintUsed: boolean;
}

export const EMPTY_LINE: LineState = { line: [], locked: 0, hintUsed: false };

// Punctuation and symbols, in any script, at the two ends of a sentence. Named by what they are, not by what they are
// not: a combining mark (a Hindi vowel sign, say) is part of the word it ends.
const EDGE_PUNCTUATION = /^([\p{P}\p{S}]*)(.*?)([\p{P}\p{S}]*)$/su;

/**
 * The example cut into words at spaces, with the punctuation at its two ends set apart, or null when nothing is left
 * between them. A language written without spaces comes out as one word, so its examples are never used until a pack
 * gives their tiles in its data (docs/ARCHITECTURE.md, Example word order).
 */
export function splitSentence(example: string): { opening: string; words: readonly string[]; closing: string } | null {
  const match = EDGE_PUNCTUATION.exec(example.trim());
  const words = (match?.[2] ?? '').split(/\s+/u).filter((word) => word !== '');
  if (match === null || words.length === 0) return null;
  return { opening: match[1], words, closing: match[3] };
}

/**
 * What a round is built from, or null when Ordena la frase cannot show the word: it needs a translation, between
 * MIN_TILES and MAX_TILES words, and two words that read differently (otherwise no order could be wrong).
 */
function sentenceOf(word: StoredWord): { translation: string; opening: string; words: readonly string[]; closing: string } | null {
  if (word.example === null || word.exampleTranslation === null) return null;
  const parts = splitSentence(word.example);
  if (parts === null || parts.words.length < MIN_TILES || parts.words.length > MAX_TILES) return null;
  return new Set(parts.words).size > 1 ? { translation: word.exampleTranslation, ...parts } : null;
}

/** Whether Ordena la frase can show this word's example. */
export const canBuildSentence = (word: StoredWord): boolean => sentenceOf(word) !== null;

export function planBuildRound(word: StoredWord, random?: () => number): BuildRound {
  const sentence = sentenceOf(word);
  if (sentence === null) throw new Error(`"${word.id}" has no example that can be built from tiles.`);
  const { words, ...rest } = sentence;
  const tiles = words.map((text, id) => ({ id, text }));
  return { word, ...rest, tiles, bank: shuffleOutOfOrder(tiles, random, (tile) => tile.text) };
}

const textOf = (round: BuildRound, id: number): string => {
  const tile = round.tiles[id];
  if (tile === undefined) throw new Error(`Tile ${id} is not in the round of "${round.word.id}".`);
  return tile.text;
};

/** How many tiles at the start of the line read as the answer does. Tiles that read the same are interchangeable. */
const rightBeginning = (round: BuildRound, line: readonly number[]): number => {
  const wrongAt = line.findIndex((id, i) => textOf(round, id) !== round.tiles[i].text);
  return wrongAt === -1 ? line.length : wrongAt;
};

/** Puts a bank tile in the next free slot. A tile already on the line is ignored. */
export function placeTile(state: LineState, id: number): LineState {
  return state.line.includes(id) ? state : { ...state, line: [...state.line, id] };
}

/** Sends a placed tile back to the bank; the tiles after it close the gap. A locked tile stays. */
export function removeTile(state: LineState, id: number): LineState {
  const at = state.line.indexOf(id);
  return at < state.locked ? state : { ...state, line: state.line.filter((placed) => placed !== id) };
}

/** Every tile is on the line, so it can be checked. */
export const isLineFull = (round: BuildRound, state: LineState): boolean => state.line.length === round.tiles.length;

/** The hint is there once per round, and never to place the last tile left to place right. */
export const canHint = (round: BuildRound, state: LineState): boolean =>
  !state.hintUsed && round.tiles.length - rightBeginning(round, state.line) >= 2;

/**
 * The hint: takes back the placed tiles after the line's right beginning, places the next right tile and locks the
 * line up to it.
 */
export function applyHint(round: BuildRound, state: LineState): LineState {
  if (!canHint(round, state)) return state;
  const kept = state.line.slice(0, rightBeginning(round, state.line));
  const nextText = round.tiles[kept.length].text;
  const next = round.tiles.find((tile) => tile.text === nextText && !kept.includes(tile.id));
  if (next === undefined) throw new Error(`No tile reads "${nextText}" in the round of "${round.word.id}".`);
  const line = [...kept, next.id];
  return { line, locked: line.length, hintUsed: true };
}

export interface LineCheck {
  correct: boolean;
  /** For each slot of the line, whether its tile is in the wrong place (it shows an X). */
  wrongAt: readonly boolean[];
}

/** Checks a full line by the text of its tiles, in order. */
export function checkLine(round: BuildRound, state: LineState): LineCheck {
  if (!isLineFull(round, state)) throw new Error(`The line of "${round.word.id}" is checked before it is full.`);
  const wrongAt = state.line.map((id, i) => textOf(round, id) !== round.tiles[i].text);
  return { correct: wrongAt.every((wrong) => !wrong), wrongAt };
}
