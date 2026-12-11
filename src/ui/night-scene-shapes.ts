export interface ScenePoint {
  x: number;
  y: number;
}

export type RidgeName = 'far' | 'middle' | 'near';

export interface Ridge {
  name: RidgeName;
  /** The skyline from the left edge to the right edge; the shape closes along `floor` below it. */
  points: ScenePoint[];
  floor: number;
}

export interface Pine {
  /** The middle of the trunk's top, where the lowest tier starts. */
  x: number;
  y: number;
  /** The width of the lowest tier. */
  size: number;
}

/**
 * Each ridge as peaks and valleys: where across the screen (0–1) and how high above its base line (0–1 of `RISE`).
 * Fixed numbers, so the scene is the same on every screen and every launch.
 */
const RIDGES: readonly { name: RidgeName; base: number; peaks: readonly (readonly [number, number])[] }[] = [
  { name: 'far', base: 0.27, peaks: [[0, 0.2], [0.14, 0.9], [0.3, 0.35], [0.5, 1], [0.68, 0.4], [0.85, 0.8], [1, 0.3]] },
  { name: 'middle', base: 0.31, peaks: [[0, 0.7], [0.18, 0.2], [0.36, 0.75], [0.58, 0.25], [0.78, 0.7], [1, 0.15]] },
  { name: 'near', base: 0.35, peaks: [[0, 0.3], [0.12, 0.65], [0.3, 0.1], [0.52, 0.5], [0.74, 0.1], [0.9, 0.55], [1, 0.2]] },
];
/** The tallest a ridge rises above its base line, as a share of the scene's height. */
const RISE = 0.09;
/** Where ridges end below: past the top of the ground fade, so no edge shows. */
const FLOOR = 0.7;

export function sceneRidges(width: number, height: number): Ridge[] {
  return RIDGES.map(({ name, base, peaks }) => ({
    name,
    floor: height * FLOOR,
    points: peaks.map(([x, rise]) => ({ x: x * width, y: height * (base - rise * RISE) })),
  }));
}

/** Pines in a column at each side, in rows that step down and out of the way of the middle of the screen. */
const PINE_ROWS = 9;
export function scenePines(width: number, height: number): Pine[] {
  const pines: Pine[] = [];
  for (let row = 0; row < PINE_ROWS; row += 1) {
    const y = height * (0.33 + row * 0.03);
    const size = height * (0.035 + (row % 3) * 0.008);
    // Alternating depth: some stand further in, so the edge is not a straight line.
    const inset = width * (0.02 + (row % 4) * 0.045);
    pines.push({ x: inset, y, size }, { x: width - inset, y: y + height * 0.012, size });
  }
  return pines;
}
