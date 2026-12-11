// Geometry of the isometric Camino. A tile is a rhombus `HALF_W` wide and `HALF_D` deep, seen from the front. The path
// climbs one tile at a time, three steps up-right and three up-left, so its horizontal place is a triangle wave of the
// tile's index along the whole path. Measured on the Galaxy A22 in the spike (one canvas per part, drawn once).

export const HALF_W = 34;
export const HALF_D = 19;
/** What a slice's canvas draws above its slice (stars, a gift and the pin) and below it (the sides of a tile). */
export const ABOVE = HALF_D + 56;
export const BELOW = HALF_D + 24;

/** 0, 1, 2, 3, 2, 1, 0, 1, ... for the tile index along the whole path. */
const triangle = (index: number): number => {
  const step = index % 6;
  return step <= 3 ? step : 6 - step;
};

/** Height of a slice of `slots` tiles, in dp. */
export const sliceHeight = (slots: number): number => slots * HALF_D;

/** Where tile `j` of a slice of `slots` tiles whose first tile is number `start` sits, inside the slice. */
export function tilePosition(start: number, slots: number, j: number, width: number) {
  return { cx: width / 2 + (triangle(start + j) - 1.5) * HALF_W, cy: (slots - 1 - j) * HALF_D + HALF_D };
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

/** The three visible faces of a tile centered on `cx`,`cy` that is `thick` dp tall, as SVG paths. */
export function tileFaces(cx: number, cy: number, thick: number) {
  return {
    top: `M${cx} ${cy - HALF_D} L${cx + HALF_W} ${cy} L${cx} ${cy + HALF_D} L${cx - HALF_W} ${cy} Z`,
    left: `M${cx - HALF_W} ${cy} L${cx} ${cy + HALF_D} L${cx} ${cy + HALF_D + thick} L${cx - HALF_W} ${cy + thick} Z`,
    right: `M${cx} ${cy + HALF_D} L${cx + HALF_W} ${cy} L${cx + HALF_W} ${cy + thick} L${cx} ${cy + HALF_D + thick} Z`,
  };
}

/** A review node's tile: a hexagon-like slab, narrower and taller than a step's, so it reads as another kind of stop. */
export function slabFaces(cx: number, cy: number, thick: number) {
  const w = HALF_W - 8;
  const d = HALF_D - 3;
  return {
    top: `M${cx} ${cy - d} L${cx + w} ${cy} L${cx} ${cy + d} L${cx - w} ${cy} Z`,
    left: `M${cx - w} ${cy} L${cx} ${cy + d} L${cx} ${cy + d + thick} L${cx - w} ${cy + thick} Z`,
    right: `M${cx} ${cy + d} L${cx + w} ${cy} L${cx + w} ${cy + thick} L${cx} ${cy + d + thick} Z`,
  };
}

/** A gift box standing on the point `cx`,`cy`: 14 dp half-width, 16 dp tall. */
export function giftFaces(cx: number, cy: number) {
  return {
    top: `M${cx} ${cy - 24} L${cx + 14} ${cy - 16} L${cx} ${cy - 8} L${cx - 14} ${cy - 16} Z`,
    left: `M${cx - 14} ${cy - 16} L${cx} ${cy - 8} L${cx} ${cy + 8} L${cx - 14} ${cy} Z`,
    right: `M${cx} ${cy - 8} L${cx + 14} ${cy - 16} L${cx + 14} ${cy} L${cx} ${cy + 8} Z`,
  };
}

/** Lyra's marker, a pin whose tip is at the origin and whose head is 34 dp above it. Placeholder art. */
export const PIN_PATH = 'M0 0 C-9 -12 -19 -20 -19 -34 a19 19 0 0 1 38 0 c0 14 -10 22 -19 34 Z';

/** How far the tile the learner plays next is lifted, and how tall it is. */
export const LIFT = 10;
export const NEXT_THICK = 18;
