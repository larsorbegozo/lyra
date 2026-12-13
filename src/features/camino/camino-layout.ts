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
  const heights = items.map((slice) => sliceHeight(slice.tiles.length));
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

/** The zone at `y` of the content, for the panel's header. Runs on the UI thread. */
export function zoneAt(y: number, boundaries: CaminoLayout['boundaries']): number {
  'worklet';
  // Zones count up towards the top, so the first boundary below `y` names the zone.
  for (const boundary of boundaries) if (y < boundary.y) return boundary.zoneAbove;
  const lowest = boundaries[boundaries.length - 1];
  return lowest === undefined ? 0 : lowest.zoneAbove - 1;
}

/** Where a point at `y` of the content lies from a window `height` tall scrolled to `scrollY`: null when it is in view. Runs on the UI thread. */
export function directionTo(y: number, scrollY: number, height: number): 'up' | 'down' | null {
  'worklet';
  if (y < scrollY) return 'up';
  return y > scrollY + height ? 'down' : null;
}
