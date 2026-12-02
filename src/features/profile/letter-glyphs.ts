import type { CategoryColorKey } from '@/ui/theme';

/** A point on the avatar's 100 by 100 disc. */
export type GlyphPoint = readonly [x: number, y: number];

/**
 * Stars and the lines that join them, on an avatar's disc (design/DESIGN.md §14 Profile, Avatars): a letter drawn as a
 * constellation, one of the hand-picked constellations, or the neutral one. For a letter the stars sit on its strokes.
 * Each entry of `lines` is a run of star indexes joined in order. Pure data: the drawing reads it
 * and a script is added by adding rows, never by branching on a language.
 */
export interface StarDrawing {
  /** The glyph's color, fixed so a letter is always the same one. Only a key: the values live in the theme. */
  readonly tone: CategoryColorKey;
  readonly stars: readonly GlyphPoint[];
  readonly lines: readonly (readonly number[])[];
}

/** The letters drawn so far, upper case with their own diacritic where the letter is its own (the Ñ). */
export const LETTER_GLYPHS: Readonly<Record<string, StarDrawing>> = {
  A: {
    tone: 'coral',
    stars: [[30, 80], [40, 50], [50, 20], [60, 50], [70, 80], [36, 64], [64, 64]],
    lines: [[0, 1, 2, 3, 4], [5, 6]],
  },
  B: {
    tone: 'amber',
    stars: [[32, 20], [32, 50], [32, 80], [54, 22], [64, 35], [52, 50], [68, 65], [54, 80]],
    lines: [[0, 1, 2], [0, 3, 4, 5], [1, 5], [5, 6, 7, 2]],
  },
  C: {
    tone: 'lime',
    stars: [[68, 30], [56, 21], [42, 22], [32, 36], [32, 64], [42, 78], [56, 79], [68, 70]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7]],
  },
  D: {
    tone: 'teal',
    stars: [[32, 20], [32, 50], [32, 80], [52, 24], [66, 38], [66, 62], [52, 76]],
    lines: [[0, 1, 2], [0, 3, 4, 5, 6, 2]],
  },
  E: {
    tone: 'sky',
    stars: [[66, 20], [32, 20], [32, 50], [32, 80], [66, 80], [58, 50]],
    lines: [[0, 1, 2, 3, 4], [2, 5]],
  },
  F: {
    tone: 'violet',
    stars: [[66, 20], [32, 20], [32, 50], [32, 80], [58, 50]],
    lines: [[0, 1, 2, 3], [2, 4]],
  },
  G: {
    tone: 'magenta',
    stars: [[68, 30], [56, 21], [42, 22], [32, 36], [32, 64], [42, 78], [56, 79], [68, 68], [68, 52], [54, 52]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
  },
  H: {
    tone: 'cocoa',
    stars: [[32, 20], [32, 50], [32, 80], [68, 20], [68, 50], [68, 80], [50, 50]],
    lines: [[0, 1, 2], [3, 4, 5], [1, 6, 4]],
  },
  I: {
    tone: 'coral',
    stars: [[38, 20], [50, 20], [62, 20], [50, 50], [38, 80], [50, 80], [62, 80]],
    lines: [[0, 1, 2], [1, 3, 5], [4, 5, 6]],
  },
  J: {
    tone: 'amber',
    stars: [[46, 20], [62, 20], [62, 46], [62, 66], [52, 79], [40, 76], [32, 66]],
    lines: [[0, 1, 2, 3, 4, 5, 6]],
  },
  K: {
    tone: 'lime',
    stars: [[32, 20], [32, 50], [32, 80], [68, 20], [50, 35], [68, 80], [50, 65]],
    lines: [[0, 1, 2], [3, 4, 1], [1, 6, 5]],
  },
  L: {
    tone: 'teal',
    stars: [[34, 20], [34, 40], [34, 60], [34, 80], [54, 80], [72, 80]],
    lines: [[0, 1, 2, 3, 4, 5]],
  },
  M: {
    tone: 'sky',
    stars: [[28, 80], [28, 50], [28, 20], [50, 56], [72, 20], [72, 50], [72, 80]],
    lines: [[0, 1, 2, 3, 4, 5, 6]],
  },
  N: {
    tone: 'violet',
    stars: [[30, 80], [30, 50], [30, 20], [50, 50], [70, 80], [70, 50], [70, 20]],
    lines: [[0, 1, 2], [2, 3, 4], [4, 5, 6]],
  },
  'Ñ': {
    tone: 'magenta',
    stars: [[30, 82], [30, 62], [30, 42], [50, 62], [70, 82], [70, 62], [70, 42], [36, 27], [50, 19], [64, 27]],
    lines: [[0, 1, 2], [2, 3, 4], [4, 5, 6], [7, 8, 9]],
  },
  O: {
    tone: 'cocoa',
    stars: [[50, 20], [66, 27], [72, 50], [66, 73], [50, 80], [34, 73], [28, 50], [34, 27]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 0]],
  },
  P: {
    tone: 'coral',
    stars: [[32, 20], [32, 50], [32, 80], [54, 22], [66, 35], [54, 50]],
    lines: [[0, 1, 2], [0, 3, 4, 5, 1]],
  },
  Q: {
    tone: 'amber',
    stars: [[50, 20], [66, 27], [72, 50], [66, 73], [50, 80], [34, 73], [28, 50], [34, 27], [58, 64], [72, 82]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 0], [8, 9]],
  },
  R: {
    tone: 'lime',
    stars: [[32, 20], [32, 50], [32, 80], [54, 22], [66, 35], [54, 50], [68, 80]],
    lines: [[0, 1, 2], [0, 3, 4, 5, 1], [5, 6]],
  },
  S: {
    tone: 'teal',
    stars: [[66, 28], [52, 20], [36, 26], [34, 40], [50, 50], [66, 60], [64, 74], [48, 80], [32, 72]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8]],
  },
  T: {
    tone: 'sky',
    stars: [[30, 20], [50, 20], [70, 20], [50, 50], [50, 80]],
    lines: [[0, 1, 2], [1, 3, 4]],
  },
  U: {
    tone: 'violet',
    stars: [[32, 20], [32, 48], [34, 66], [44, 78], [56, 78], [66, 66], [68, 48], [68, 20]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7]],
  },
  V: {
    tone: 'magenta',
    stars: [[30, 20], [40, 50], [50, 80], [60, 50], [70, 20]],
    lines: [[0, 1, 2, 3, 4]],
  },
  W: {
    tone: 'cocoa',
    stars: [[26, 20], [32, 50], [38, 80], [44, 60], [50, 40], [56, 60], [62, 80], [68, 50], [74, 20]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8]],
  },
  X: {
    tone: 'coral',
    stars: [[30, 20], [50, 50], [70, 80], [70, 20], [30, 80]],
    lines: [[0, 1, 2], [3, 1, 4]],
  },
  Y: {
    tone: 'amber',
    stars: [[30, 20], [50, 48], [70, 20], [50, 64], [50, 80]],
    lines: [[0, 1, 2], [1, 3, 4]],
  },
  Z: {
    tone: 'lime',
    stars: [[30, 20], [50, 20], [70, 20], [50, 50], [30, 80], [50, 80], [70, 80]],
    lines: [[0, 1, 2, 3, 4, 5, 6]],
  },
};

/** What an avatar shows when there is no letter to draw: a small, plain constellation. */
export const NEUTRAL_GLYPH: StarDrawing = {
  tone: 'sky',
  stars: [[50, 50], [30, 34], [70, 34], [36, 70], [66, 72]],
  lines: [[1, 0, 2], [0, 3], [0, 4]],
};
