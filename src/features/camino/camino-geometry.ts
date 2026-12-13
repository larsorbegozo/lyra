// Geometry of the flat Camino (design/REDESIGN-2026-12.md, Inicio): round nodes on a winding line, one every PITCH dp
// going up. A node's horizontal place is a sine of its index along the whole path, so the line keeps winding across
// slices. Each slice is one canvas drawn once.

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

/** Where slot `j` of a slice of `slots` slots whose first slot is number `start` sits, inside the slice. */
export function nodePosition(start: number, slots: number, j: number, width: number) {
  const reach = Math.min(width * 0.27, 120);
  return { cx: width / 2 + Math.sin((start + j) * 1.1) * reach, cy: (slots - 1 - j) * PITCH + NODE / 2 + 8 };
}

/** The line from one node up to the next: an S that leaves and arrives vertically, stopping at the rim of both nodes. */
export function connectorPath(from: { cx: number; cy: number }, to: { cx: number; cy: number }): string {
  const rim = NODE / 2;
  const startY = from.cy - rim;
  const endY = to.cy + rim;
  const middle = (startY + endY) / 2;
  return `M${from.cx} ${startY} C${from.cx} ${middle} ${to.cx} ${middle} ${to.cx} ${endY}`;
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

/** A check mark centered on the origin, 12 dp wide, as a stroke path. */
export const CHECK_PATH = 'M-6 0 L-2 4 L6 -4';
/** A padlock centered on the origin, 22 dp tall: the body and the shackle as one path to fill. */
export const LOCK_BODY = 'M-8 -2 H8 V10 H-8 Z';
export const LOCK_SHACKLE = 'M-5 -2 V-6 A5 5 0 0 1 5 -6 V-2';
