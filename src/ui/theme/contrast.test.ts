import {
  categoryColorKeys,
  contrastMinimum,
  contrastPairs,
  darkCategoryColors,
  darkPalette,
  lightCategoryColors,
  lightPalette,
} from './colors';

/** Parses `#RRGGBB` into 0–255 channels. */
function parseHex(hex: string): [number, number, number] {
  const match = /^#([0-9A-Fa-f]{6})$/.exec(hex);
  if (!match) throw new Error(`Not a #RRGGBB color: ${hex}`);
  const value = parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** WCAG 2.x relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const schemes = [
  { name: 'light', palette: lightPalette, category: lightCategoryColors },
  { name: 'dark', palette: darkPalette, category: darkCategoryColors },
] as const;

describe('contrast ratio helper', () => {
  it('matches the known extremes', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
  });
});

describe.each(schemes)('theme contrast ($name)', ({ palette, category }) => {
  it.each(contrastPairs.map((pair) => [pair.name, pair] as const))('%s', (_name, pair) => {
    const ratio = contrastRatio(pair.foreground(palette, category), pair.background(palette, category));
    expect(ratio).toBeGreaterThanOrEqual(contrastMinimum[pair.kind]);
  });
});

describe('theme completeness', () => {
  it('has the same color keys in light and dark', () => {
    expect(Object.keys(darkPalette).sort()).toEqual(Object.keys(lightPalette).sort());
  });

  it('has every category key in both schemes', () => {
    for (const key of categoryColorKeys) {
      expect(lightCategoryColors[key]).toBeDefined();
      expect(darkCategoryColors[key]).toBeDefined();
    }
  });
});
