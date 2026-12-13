// Geometry of the path (design/DESIGN.md §14, Pixel-art Inicio): round nodes on a winding line, one every PITCH dp going
// up. A node's horizontal place repeats a fixed swing along the whole path, so the line keeps winding across slices.
// Each slice is one canvas drawn once.

/** Diameter of a node, in dp: a finger fits (🔒 48dp), and the next one is the target of "Empezar". */
export const NODE = 64;
/** Height of one slot: a node and the label under it. */
export const PITCH = 104;
/** What a slice's canvas draws above its slice (the line up to the next slice's node, the halo) and below it. */
export const ABOVE = PITCH;
export const BELOW = 24;
/** The line's thickness. */
export const LINE = 12;

/** Height of a slice of `slots` slots, in dp. */
export const sliceHeight = (slots: number): number => slots * PITCH;

/**
 * Where the nodes sit across the width, one after another. Neighbours are always far apart, so the line between them runs
 * sideways and never through the name under a node.
 */
const SWING = [0.3, 0.72, 0.22, 0.5, 0.76, 0.24, 0.6];

/** Where slot `j` of a slice of `slots` slots whose first slot is number `start` sits, inside the slice. */
export function nodePosition(start: number, slots: number, j: number, width: number) {
  return { cx: width * SWING[(start + j) % SWING.length]!, cy: (slots - 1 - j) * PITCH + NODE / 2 + 8 };
}

/**
 * The line from one node up to the next: an S that leaves and arrives sideways. It stops short of both middles, because a
 * slice below draws over the node it reaches.
 */
export function connectorPath(from: { cx: number; cy: number }, to: { cx: number; cy: number }): string {
  const rim = Math.sign(to.cx - from.cx) * (NODE / 2 + 5);
  return `M${from.cx + rim} ${from.cy} C${to.cx} ${from.cy} ${from.cx} ${to.cy} ${to.cx - rim} ${to.cy}`;
}

/** A hex color `factor` (0 to 1) of the way to black. */
export function shade(hex: string, factor: number): string {
  const value = parseInt(hex.slice(1, 7), 16);
  const channel = (shift: number) =>
    Math.round(((value >> shift) & 255) * factor)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}
