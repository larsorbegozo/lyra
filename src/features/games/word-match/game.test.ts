import { startSession } from '@/core/session';

import { planRound } from '../plan-round';
import { dictionary, testItem, testWord } from '../test-words';
import { planWordMatchRound, wordMatch, wordMatchRoundSize } from './game';

const ids = Array.from({ length: 8 }, (_, i) => `w${i + 1}`);
const words = ids.map((id) => testWord(id));
const others = [testWord('f1'), testWord('f2'), testWord('f3')];

describe('Word Match rounds', () => {
  it('takes five pairs, four with long text, three at the largest font sizes', () => {
    expect(wordMatchRoundSize(words, { fontScale: 1, allWords: [] })).toBe(5);
    expect(wordMatchRoundSize(words, { fontScale: 1.3, allWords: [] })).toBe(4);
    expect(wordMatchRoundSize(words, { fontScale: 2, allWords: [] })).toBe(3);
    const long = [testWord('w1', 'w1', ['una traducción larguísima, de verdad']), ...words.slice(1)];
    expect(wordMatchRoundSize(long, { fontScale: 1, allWords: [] })).toBe(4);
  });

  it('only looks at the words that could fit when judging text length', () => {
    const longSixth = [...words.slice(0, 5), testWord('w6', 'w6', ['una traducción larguísima, de verdad'])];
    expect(wordMatchRoundSize(longSixth, { fontScale: 1, allWords: [] })).toBe(5);
  });

  it('adds unrated filler pairs from the other words when fewer than three words are left', () => {
    expect(planWordMatchRound([words[0]], others).pairs.map((pair) => [pair.wordId, pair.rated])).toEqual([
      ['w1', true],
      ['f1', false],
      ['f2', false],
    ]);
    expect(planWordMatchRound(words.slice(0, 3), others).pairs.every((pair) => pair.rated)).toBe(true);
  });

  it('shows only the first translation of a word on its tile', () => {
    expect(planWordMatchRound([testWord('x', 'save', ['guardar', 'ahorrar'])], others).pairs[0].translation).toBe('guardar');
  });

  it('never puts two tiles that read the same in a round, nor as fillers', () => {
    const make = testWord('make', 'make', ['hacer', 'fabricar']);
    const repeated = testWord('do', 'do', ['Hacer']);
    expect(wordMatchRoundSize([words[0], make, repeated, words[1]], { fontScale: 1, allWords: [] })).toBe(2);
    expect(planWordMatchRound([make], [repeated, ...others]).pairs.map((pair) => pair.wordId)).toEqual(['make', 'f1', 'f2']);
  });

  it('plans a session round of five words through the registry contract, rating only session words', () => {
    const session = startSession(ids.map((id) => testItem(id)));
    const { round } = planRound([wordMatch], session, dictionary(words), others, new Set(), { fontScale: 1, progress: new Map(), allWords: [] });
    expect(round.exerciseType).toBe('word-match');
    expect(round.wordIds).toEqual(['w1', 'w2', 'w3', 'w4', 'w5']);
  });
});
