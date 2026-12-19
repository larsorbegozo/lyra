import {
  categoryColorKeys,
  contrastMinimum,
  contrastPairs,
  darkCategoryColors,
  darkPalette,
  gamePalette,
  gameRaised,
  horizon,
  horizonHalfWidth,
  lightCategoryColors,
  lightPalette,
  profilePalette,
  signInPalette,
  onboardingPalette,
} from './colors';
import { screenGutter } from './layout';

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

/** The color `at` of the way from one color to another. */
function mix(from: string, to: string, at: number): string {
  const end = parseHex(to);
  const channels = parseHex(from).map((channel, i) => Math.round(channel + (end[i]! - channel) * at));
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

const schemes = [
  { name: 'light', palette: lightPalette, category: lightCategoryColors },
  { name: 'dark', palette: darkPalette, category: darkCategoryColors },
  { name: 'game', palette: gamePalette, category: darkCategoryColors },
  { name: 'profile', palette: profilePalette, category: darkCategoryColors },
  { name: 'onboarding', palette: onboardingPalette, category: darkCategoryColors },
  { name: 'sign-in', palette: signInPalette, category: darkCategoryColors },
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

describe("words at the horizon's sides", () => {
  // The band's content ends at the second stop in the middle. A line starting at the gutter is further from the ellipse's
  // center, so more of the light is behind it. 360dp is a narrow phone.
  const NARROW = 360;
  const across = (0.5 - screenGutter / NARROW) / horizonHalfWidth;

  it.each(['light', 'dark'] as const)('keeps muted night text readable (%s)', (scheme) => {
    const { colors, positions } = horizon[scheme];
    const [, end, next] = positions;
    const behind = mix(colors[1], colors[2], (Math.hypot(across, end) - end) / (next - end));
    expect(contrastRatio(darkPalette.textMuted, behind)).toBeGreaterThanOrEqual(contrastMinimum.text);
  });
});

describe("the games' raised buttons", () => {
  const label = { primary: gamePalette.onPrimary, idle: gamePalette.text, selected: gamePalette.text, correct: gamePalette.text, wrong: gamePalette.text, panel: gamePalette.textMuted };

  it.each(Object.entries(gameRaised))('keeps its text readable on %s', (name, { face }) => {
    for (const color of face) {
      expect(contrastRatio(label[name as keyof typeof label], color)).toBeGreaterThanOrEqual(contrastMinimum.text);
    }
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
