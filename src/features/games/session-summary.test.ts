import type { WordState } from '@/core/learning';
import type { StoredWord } from '@/data/word-repository';
import type { Sky } from '@/features/constellation/sky';

import { summarizeSession } from './session-summary';

const word = (id: string): StoredWord => ({
  id,
  term: id,
  translations: ['x'],
  hint: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  soundsLike: [],
  packId: 'en:es',
  chapterId: 'c',
});

/** A sky of chapters, each a list of [word id, state]. */
function skyOf(chapters: [string, WordState][][], current = 0, lines: [string, string][][] = []): Sky {
  return {
    current,
    chapters: chapters.map((chapter, index) => ({
      id: `c${index}`,
      title: `Chapter ${index + 1}`,
      entries: chapter.map(([id, state]) => ({ word: word(id), state, due: false, toCheck: false })),
      stars: chapter.map(([id, state], i) => ({ id, x: i / 10, y: 0.5, state, due: false })),
      lines: lines[index] ?? [],
      group: null,
    })),
  };
}

describe('summarizeSession', () => {
  const before = skyOf([[['a', 'learning'], ['b', 'new'], ['c', 'new']], [['d', 'familiar']]]);
  const after = skyOf(
    [[['a', 'familiar'], ['b', 'learning'], ['c', 'new']], [['d', 'familiar']]],
    0,
    [[['a', 'b']]],
  );

  it('counts the new words and the known words that moved up, and picks the chapter it brightened', () => {
    const summary = summarizeSession(before, after, ['b', 'a']);
    expect(summary.newWords).toBe(1);
    expect(summary.movedUp).toBe(1);
    expect(summary.sky?.chapter.title).toBe('Chapter 1');
    expect(summary.sky?.steps.map((step) => [step.id, step.from.state, step.to.state])).toEqual([
      ['b', 'new', 'learning'],
      ['a', 'learning', 'familiar'],
    ]);
  });

  it('shows the chapter being worked on, with nothing to light, after a session that brightened nothing', () => {
    const summary = summarizeSession(before, before, ['d']);
    expect(summary.sky?.chapter.title).toBe('Chapter 1');
    expect(summary.sky?.steps).toEqual([]);
  });

  it('has no sky when there are no chapters', () => {
    expect(summarizeSession(skyOf([]), skyOf([]), [])).toEqual({ newWords: 0, movedUp: 0, sky: null });
  });
});
