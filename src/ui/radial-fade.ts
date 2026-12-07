/** `#rrggbb` as the `r,g,b` inside an `rgba()` color. */
export function rgbOf(hex: string): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255},${(value >> 8) & 255},${value & 255}`;
}

/**
 * Stops for a radial gradient that goes from `peak` opacity at the center to see-through at the edge along a smootherstep
 * curve, which has no corner at either end: with only two stops the eye sees a ring where the fade starts and another
 * where it ends. The color stays `rgb` all the way, so it never turns gray on the way out. Used for the glow behind Lyra's
 * head (design/DESIGN.md §14, Home) and behind the padlock of a part opening (§9).
 */
export function fadeStops(
  steps: number,
  solidUntil: number,
  rgb = '0,0,0',
  peak = 1,
): { positions: number[]; colors: string[] } {
  const stops: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const position = i / steps;
    const t = Math.min(1, Math.max(0, (position - solidUntil) / (1 - solidUntil)));
    stops.push([position, peak * (1 - t * t * t * (t * (t * 6 - 15) + 10))]);
  }
  return alphaStops(stops, rgb);
}

/** Gradient stops of one color `rgb` (`r,g,b`) at the given opacity at each position. Also how a mask is written. */
export function alphaStops(
  stops: readonly (readonly [position: number, alpha: number])[],
  rgb = '0,0,0',
): { positions: number[]; colors: string[] } {
  return {
    positions: stops.map(([position]) => position),
    colors: stops.map(([, alpha]) => `rgba(${rgb},${alpha.toFixed(4)})`),
  };
}
