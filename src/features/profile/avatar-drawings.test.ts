import { categoryColorKeys } from '@/ui/theme';

import { CONSTELLATION_AVATARS } from './constellation-avatars';
import { LETTER_GLYPHS, NEUTRAL_GLYPH } from './letter-glyphs';
import type { StarDrawing } from './letter-glyphs';

const ALL: readonly (readonly [string, StarDrawing])[] = [
  ...Object.entries(LETTER_GLYPHS),
  ['neutral', NEUTRAL_GLYPH],
  ...Object.entries(CONSTELLATION_AVATARS),
];

describe('avatar drawings', () => {
  it('draws A to Z and the Ñ', () => {
    const wanted = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'];
    expect(Object.keys(LETTER_GLYPHS).sort()).toEqual([...wanted].sort());
  });

  it.each(ALL)('%s has between 3 and 10 stars, all inside the disc with room to spare', (_, glyph) => {
    expect(glyph.stars.length).toBeGreaterThanOrEqual(3);
    expect(glyph.stars.length).toBeLessThanOrEqual(10);
    for (const [x, y] of glyph.stars) {
      expect(x).toBeGreaterThanOrEqual(14);
      expect(x).toBeLessThanOrEqual(86);
      expect(y).toBeGreaterThanOrEqual(14);
      expect(y).toBeLessThanOrEqual(86);
    }
  });

  it.each(ALL)('%s has no two stars on the same spot', (_, glyph) => {
    const spots = glyph.stars.map(([x, y]) => `${x},${y}`);
    expect(new Set(spots).size).toBe(spots.length);
  });

  it.each(ALL)('%s joins every star with a line, and every line points at a star', (_, glyph) => {
    const used = new Set<number>();
    for (const run of glyph.lines) {
      expect(run.length).toBeGreaterThanOrEqual(2);
      for (const index of run) {
        expect(Number.isInteger(index)).toBe(true);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(glyph.stars.length);
        used.add(index);
      }
    }
    expect(used.size).toBe(glyph.stars.length);
  });

  it.each(ALL)('%s uses a category color key', (_, glyph) => {
    expect(categoryColorKeys).toContain(glyph.tone);
  });

  it('gives neighbouring letters of the alphabet different colors', () => {
    const letters = Object.keys(LETTER_GLYPHS);
    letters.slice(1).forEach((letter, i) => {
      expect(LETTER_GLYPHS[letter]?.tone).not.toBe(LETTER_GLYPHS[letters[i] ?? '']?.tone);
    });
  });
});
