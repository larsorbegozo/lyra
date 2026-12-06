import { seeded } from '@/core/random';
import type { StoredWord } from '@/data/word-repository';

import { testWord } from '../test-words';
import {
  applyHint,
  canBuildSentence,
  canHint,
  checkLine,
  EMPTY_LINE,
  isLineFull,
  placeTile,
  planBuildRound,
  removeTile,
  splitSentence,
} from './round';
import type { BuildRound, LineState } from './round';

const withExample = (example: string | null, translation: string | null = 'traducción'): StoredWord => ({
  ...testWord('word'),
  example,
  exampleTranslation: translation,
});

/** The line after placing these tiles, by id, in order. */
const placed = (...ids: number[]): LineState => ids.reduce(placeTile, EMPTY_LINE);

describe('splitSentence', () => {
  it('cuts at spaces and sets the closing punctuation apart', () => {
    expect(splitSentence('I had to move here.')).toEqual({ opening: '', words: ['I', 'had', 'to', 'move', 'here'], closing: '.' });
    expect(splitSentence('Can you ride a bike?')?.closing).toBe('?');
  });

  it('keeps punctuation inside the sentence on the word it touches, and contractions whole', () => {
    expect(splitSentence("Yes, he doesn't know.")?.words).toEqual(['Yes,', 'he', "doesn't", 'know']);
  });

  it('sets opening punctuation apart too, for languages that use it', () => {
    expect(splitSentence('¿Dónde está el baño?')).toEqual({ opening: '¿', words: ['Dónde', 'está', 'el', 'baño'], closing: '?' });
    expect(splitSentence('  ¡Hola, amigo!  ')).toEqual({ opening: '¡', words: ['Hola,', 'amigo'], closing: '!' });
  });

  it('has nothing to cut in punctuation alone', () => {
    expect(splitSentence('?!')).toBeNull();
    expect(splitSentence('')).toBeNull();
  });

  it('keeps a combining mark that ends a word as part of it', () => {
    expect(splitSentence('मैं घर जा रहा हूँ।')).toEqual({ opening: '', words: ['मैं', 'घर', 'जा', 'रहा', 'हूँ'], closing: '।' });
  });

  it('leaves a language written without spaces in one piece', () => {
    expect(splitSentence('私は学生です。')).toEqual({ opening: '', words: ['私は学生です'], closing: '。' });
  });
});

describe('canBuildSentence', () => {
  it('takes an example of 3 to 8 words with its translation', () => {
    expect(canBuildSentence(withExample('Do you hear birds?'))).toBe(true);
    expect(canBuildSentence(withExample('One two three four five six seven eight.'))).toBe(true);
  });

  it('refuses too few or too many words', () => {
    expect(canBuildSentence(withExample('Go home.'))).toBe(false);
    expect(canBuildSentence(withExample('One two three four five six seven eight nine.'))).toBe(false);
    expect(canBuildSentence(withExample('私は学生です。'))).toBe(false);
  });

  it('refuses a word with no example or no translation', () => {
    expect(canBuildSentence(withExample(null))).toBe(false);
    expect(canBuildSentence(withExample('Do you hear birds?', null))).toBe(false);
  });

  it('refuses a sentence whose words all read the same, since no order could be wrong', () => {
    expect(canBuildSentence(withExample('no no no!'))).toBe(false);
  });
});

describe('planBuildRound', () => {
  const word = withExample('That man is my father.', 'Ese hombre es mi padre.');

  it('keeps the answer, the clue and the punctuation, and deals the same tiles shuffled', () => {
    const round = planBuildRound(word, seeded(3));
    expect(round.translation).toBe('Ese hombre es mi padre.');
    expect([round.opening, round.closing]).toEqual(['', '.']);
    expect(round.tiles.map((tile) => tile.text)).toEqual(['That', 'man', 'is', 'my', 'father']);
    expect([...round.bank].sort((a, b) => a.id - b.id)).toEqual(round.tiles);
  });

  it('never deals the tiles in the right order, even when two read the same', () => {
    const twice = withExample('The cat saw the dog.');
    for (const random of [() => 0.999, () => 0]) {
      const round = planBuildRound(twice, random);
      expect(round.bank.map((tile) => tile.text)).not.toEqual(round.tiles.map((tile) => tile.text));
    }
  });

  it('refuses a word it cannot build', () => {
    expect(() => planBuildRound(withExample('Go home.'))).toThrow('can be built from tiles');
  });
});

describe('the answer line', () => {
  // "I like history class": tiles 0 I, 1 like, 2 history, 3 class.
  const round: BuildRound = planBuildRound(withExample('I like history class.'), seeded(1));

  it('places tiles in order and ignores a tile already placed', () => {
    expect(placed(2, 0).line).toEqual([2, 0]);
    expect(placeTile(placed(2), 2).line).toEqual([2]);
  });

  it('takes a tile back and closes the gap', () => {
    expect(removeTile(placed(2, 0, 3), 0).line).toEqual([2, 3]);
    expect(removeTile(placed(2), 3)).toEqual(placed(2));
  });

  it('is full only when every tile is placed', () => {
    expect(isLineFull(round, placed(0, 1, 2))).toBe(false);
    expect(isLineFull(round, placed(0, 1, 2, 3))).toBe(true);
  });

  it('checks the order and marks each tile in the wrong place', () => {
    expect(checkLine(round, placed(0, 1, 2, 3))).toEqual({ correct: true, wrongAt: [false, false, false, false] });
    expect(checkLine(round, placed(0, 2, 1, 3))).toEqual({ correct: false, wrongAt: [false, true, true, false] });
    expect(() => checkLine(round, placed(0, 1))).toThrow('before it is full');
  });

  it('accepts tiles that read the same in either place', () => {
    // Tiles: 0 Look, 1 at, 2 the, 3 cat, 4 and, 5 the, 6 dog.
    const twice = planBuildRound(withExample('Look at the cat and the dog.'), seeded(1));
    expect(checkLine(twice, placed(0, 1, 5, 3, 4, 2, 6)).correct).toBe(true);
  });
});

describe('the hint', () => {
  const round = planBuildRound(withExample('I like history class.'), seeded(1));

  it('places the next right tile after the right beginning and locks the line up to it', () => {
    expect(applyHint(round, EMPTY_LINE)).toEqual({ line: [0], locked: 1, hintUsed: true });
    expect(applyHint(round, placed(0, 3, 2))).toEqual({ line: [0, 1], locked: 2, hintUsed: true });
  });

  it('keeps a locked tile on the line, but not the ones after it', () => {
    const hinted = applyHint(round, placed(0));
    expect(hinted.line).toEqual([0, 1]);
    expect(removeTile(hinted, 0)).toEqual(hinted);
    expect(removeTile(placeTile(hinted, 3), 3).line).toEqual([0, 1]);
  });

  it('is there once per round', () => {
    const hinted = applyHint(round, EMPTY_LINE);
    expect(canHint(round, hinted)).toBe(false);
    expect(applyHint(round, hinted)).toBe(hinted);
  });

  it('never places the last tile left to place right', () => {
    expect(canHint(round, placed(0, 1))).toBe(true);
    expect(canHint(round, placed(0, 1, 2))).toBe(false);
    expect(canHint(round, placed(0, 1, 3, 2))).toBe(true);
  });

  it('picks any tile that reads as the next one, even one taken back from the line', () => {
    const twice = planBuildRound(withExample('Look at the cat and the dog.'), seeded(1));
    // The learner put the second "the" (5) first after "Look at", then a wrong tile; the hint keeps 5.
    expect(applyHint(twice, placed(0, 1, 5, 6)).line).toEqual([0, 1, 5, 3]);
  });
});
