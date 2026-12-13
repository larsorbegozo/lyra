import { slotsOf } from './camino-model';
import type { CaminoSlice } from './camino-model';
import { sliceHeight } from './camino-geometry';

export interface CaminoLayout {
  /** The slices from the furthest down to the first, so the list reads from the top of the path to where it starts. */
  items: CaminoSlice[];
  /** Where each item starts and how tall it is, below `header` dp of header. */
  offsets: number[];
  heights: number[];
  /** Content height of everything the list draws above the first item. */
  header: number;
  /** For each zone boundary, from the top of the list down: the y where it lies and the zone above it. */
  boundaries: { y: number; zoneAbove: number }[];
}

export function layoutCamino(slices: readonly CaminoSlice[], header: number): CaminoLayout {
  const items = [...slices].reverse();
  const heights = items.map((slice) => sliceHeight(slotsOf(slice)));
  const offsets: number[] = [];
  let y = header;
  for (const height of heights) {
    offsets.push(y);
    y += height;
  }
  const boundaries = items.flatMap((slice, index) => {
    const above = items[index - 1];
    return above !== undefined && above.zone !== slice.zone ? [{ y: offsets[index]!, zoneAbove: above.zone }] : [];
  });
  return { items, offsets, heights, header, boundaries };
}

export interface Ramp {
  inputs: number[];
  outputs: number[];
}

/**
 * The input and output of the interpolation that turns the y in the middle of the screen into a (fractional) zone number:
 * each boundary blends over a window on either side of it, never wider than a fifth of the shortest zone, so a zone of one
 * part still gets its own color.
 */
export function zoneRamp(layout: CaminoLayout): Ramp {
  const { boundaries, offsets, heights } = layout;
  const ends = [...boundaries.map((boundary) => boundary.y), (offsets[offsets.length - 1] ?? layout.header) + (heights[heights.length - 1] ?? 0)];
  const lengths = ends.map((end, index) => end - (index === 0 ? layout.header : ends[index - 1]!));
  const window = Math.min(100, Math.min(...lengths) / 5);
  return {
    inputs: boundaries.flatMap((boundary) => [boundary.y - window, boundary.y + window]),
    outputs: boundaries.flatMap((boundary) => [boundary.zoneAbove, boundary.zoneAbove - 1]),
  };
}
