// Geometry of the path (design/DESIGN.md §14, Pixel-art Inicio): round nodes on a winding line, one every PITCH dp going
// up. A node's horizontal place repeats a fixed swing along the whole path, so the line keeps winding across slices.
// Each slice is one canvas drawn once.

/** Diameter of a node, in dp: a finger fits (🔒 48dp), and the next one is the target of "Empezar". */
export const NODE = 64;
/** Height of one slot: a node and the label under it. */
export const PITCH = 96;
/** What a slice's canvas draws above its slice (the line up to the next slice's node, the halo) and below it. */
export const ABOVE = PITCH;
export const BELOW = 24;
/** The line's thickness. */
export const LINE = 12;

/** Height of a slice of `slots` slots, in dp. */
export const sliceHeight = (slots: number): number => slots * PITCH;

/**
 * The reference image's route (assets/home/layout/course.json), repeating every six nodes, read from the top down. `x` is
 * where a node sits, as a share of the width; `curve` is the line from it to the node below, as cubic control points: a
 * share of the width, then a share of the way down to that node. The last two curves are ours: they close the loop and
 * keep every node well to the side of the one below, so a name never lands on it.
 */
const ROUTE = [
  { x: 0.365, curve: [0.471, 0.16, 0.645, -0.25, 0.7, 1] },
  { x: 0.7, curve: [0.604, 0.69, 0.507, 0.64, 0.362, 0.74, 0.304, 0.78, 0.258, 0.83, 0.222, 1] },
  { x: 0.222, curve: [0.176, 0.17, 0.077, 0.29, 0.094, 0.85, 0.121, 1.25, 0.316, 1.12, 0.464, 1] },
  { x: 0.464, curve: [0.597, 0.24, 0.667, 0.17, 0.72, 1] },
  { x: 0.72, curve: [0.57, 1, 0.33, 0.55, 0.15, 1] },
  { x: 0.15, curve: [0.04, 0.35, 0.12, 1, 0.365, 1] },
];

/** The path counts nodes going up and the route going down. */
const routeAt = (index: number) => ROUTE[((-index % ROUTE.length) + ROUTE.length) % ROUTE.length]!;

/** Where slot `j` of a slice of `slots` slots whose first slot is number `start` sits, inside the slice. */
export function nodePosition(start: number, slots: number, j: number, width: number) {
  return { cx: width * routeAt(start + j).x, cy: (slots - 1 - j) * PITCH + NODE / 2 + 8 };
}

/** The line from node number `index` up to the next, between their middles; both nodes are drawn over its ends. */
export function connectorPath(index: number, from: { cy: number }, to: { cx: number; cy: number }, width: number): string {
  const { curve } = routeAt(index + 1);
  const points = curve.map((value, i) => (i % 2 === 0 ? value * width : to.cy + value * (from.cy - to.cy)));
  let path = `M${to.cx} ${to.cy}`;
  for (let i = 0; i < points.length; i += 6) path += ` C${points.slice(i, i + 6).join(' ')}`;
  return path;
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
