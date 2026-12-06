import { lightPalette } from '@/ui/theme/colors';

import { alphaStops, fadeStops, rgbOf } from './mascot-fade';

describe('fadeStops', () => {
  const { positions, colors } = fadeStops(16, 0.45);
  const alphas = colors.map((color) => Number(color.slice(color.lastIndexOf(',') + 1, -1)));

  it('is opaque up to where the fade starts and see-through at the edge', () => {
    expect(positions[0]).toBe(0);
    expect(positions[positions.length - 1]).toBe(1);
    positions.forEach((position, i) => {
      if (position <= 0.45) expect(alphas[i]).toBe(1);
    });
    expect(alphas[alphas.length - 1]).toBe(0);
  });

  it('only ever gets fainter, with positions in order', () => {
    alphas.slice(1).forEach((alpha, i) => expect(alpha).toBeLessThanOrEqual(alphas[i]));
    positions.slice(1).forEach((position, i) => expect(position).toBeGreaterThan(positions[i]));
  });
});

describe('glow colors', () => {
  const rgb = rgbOf(lightPalette.primary);

  it('keeps one color and scales only the opacity by the peak', () => {
    const { colors } = fadeStops(8, 0.1, rgb, 0.7);
    expect(colors[0]).toBe(`rgba(${rgb},0.7000)`);
    expect(colors.every((color) => color.startsWith(`rgba(${rgb},`))).toBe(true);
    expect(colors[colors.length - 1]).toBe(`rgba(${rgb},0.0000)`);
  });

  it('writes a mask from positions and opacities', () => {
    expect(alphaStops([[0, 1], [0.5, 0.25]], rgb)).toEqual({
      positions: [0, 0.5],
      colors: [`rgba(${rgb},1.0000)`, `rgba(${rgb},0.2500)`],
    });
  });
});

describe('rgbOf', () => {
  it('reads a hex color as r,g,b', () => {
    expect(rgbOf(lightPalette.primary)).toMatch(/^\d{1,3},\d{1,3},\d{1,3}$/);
  });
});
