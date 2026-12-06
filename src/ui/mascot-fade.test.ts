import { fadeStops, rgbOf } from './mascot-fade';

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
  it('keeps one color and scales only the opacity by the peak', () => {
    const { colors } = fadeStops(8, 0.1, rgbOf('#6F5CFF'), 0.7);
    expect(colors[0]).toBe('rgba(111,92,255,0.7000)');
    expect(colors.every((color) => color.startsWith('rgba(111,92,255,'))).toBe(true);
    expect(colors[colors.length - 1]).toBe('rgba(111,92,255,0.0000)');
  });
});
