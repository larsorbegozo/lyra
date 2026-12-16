import { digitsPath, GLYPH_HEIGHT, GLYPH_WIDTH, PIXEL_DIGITS } from './pixel-glyphs';

describe('pixel digits', () => {
  it('has all ten digits, each on the same grid', () => {
    expect(Object.keys(PIXEL_DIGITS).sort().join('')).toBe('0123456789');
    for (const rows of Object.values(PIXEL_DIGITS)) {
      expect(rows).toHaveLength(GLYPH_HEIGHT);
      expect(rows.every((row) => new RegExp(`^[01]{${GLYPH_WIDTH}}$`).test(row))).toBe(true);
    }
  });

  it('draws only the rows asked for, each glyph after the one before it', () => {
    expect(digitsPath('1', 2, 0, 1)).toBe('M4 0h2v2h-2z');
    expect(digitsPath('11', 2, 0, 1)).toBe('M4 0h2v2h-2zM16 0h2v2h-2z');
  });
});
