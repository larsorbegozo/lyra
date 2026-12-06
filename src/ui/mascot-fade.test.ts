import { fadeStops } from './mascot-fade';

describe('fadeStops', () => {
  const { positions, colors } = fadeStops(16, 0.45);
  const alphas = colors.map((color) => Number(color.slice(11, -1)));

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
