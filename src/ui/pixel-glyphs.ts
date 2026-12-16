// The digits of the pixel look, 5 × 7 each. From Lars's Contrarreloj reference; 8 and 9 drawn to match it.

export const GLYPH_WIDTH = 5;
export const GLYPH_HEIGHT = 7;

export const PIXEL_DIGITS: Readonly<Record<string, readonly string[]>> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '11111'],
  '2': ['11111', '00001', '00001', '11111', '10000', '10000', '11111'],
  '3': ['11111', '00001', '00001', '01111', '00001', '00001', '11111'],
  '4': ['10010', '10010', '10010', '11111', '00010', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['11111', '10000', '10000', '11111', '10001', '10001', '11111'],
  '7': ['11111', '00001', '00011', '00110', '01100', '01000', '01000'],
  '8': ['11111', '10001', '10001', '11111', '10001', '10001', '11111'],
  '9': ['11111', '10001', '10001', '11111', '00001', '00001', '11111'],
};

/** The lit pixels of `digits` on rows `from` up to `to`, as one SVG path of squares `cell` wide, glyphs one pixel apart. */
export function digitsPath(digits: string, cell: number, from = 0, to = GLYPH_HEIGHT): string {
  return [...digits]
    .flatMap((digit, index) =>
      (PIXEL_DIGITS[digit] ?? []).slice(from, to).flatMap((row, offset) =>
        [...row].flatMap((pixel, column) =>
          pixel === '1' ? `M${(index * (GLYPH_WIDTH + 1) + column) * cell} ${(from + offset) * cell}h${cell}v${cell}h${-cell}z` : [],
        ),
      ),
    )
    .join('');
}
