/**
 * Stops for a radial gradient that goes from opaque to see-through along a smootherstep curve, which has no corner at
 * either end: with only two stops the eye sees a ring where the fade starts and another where it ends. Used to dissolve
 * Lyra's avatar into the night band (design/DESIGN.md §14, Home).
 */
export function fadeStops(steps: number, solidUntil: number): { positions: number[]; colors: string[] } {
  const positions: number[] = [];
  const colors: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const position = i / steps;
    const t = Math.min(1, Math.max(0, (position - solidUntil) / (1 - solidUntil)));
    const alpha = 1 - t * t * t * (t * (t * 6 - 15) + 10);
    positions.push(position);
    colors.push(`rgba(0,0,0,${alpha.toFixed(4)})`);
  }
  return { positions, colors };
}
