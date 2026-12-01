import { hash, seeded, shuffle } from '../random';

// A part's words as small constellations (design/DESIGN.md §9, "Inside a group, redesigned"): the words taught one after
// another are cut into groups of 4 to 7, each scattered in a place of its own, and a group is joined by lines only once
// all its words are known. Pure and deterministic, like the rest of this folder.

export interface ClusterStar {
  id: string;
  /** In the unit of the layout: 0 to 1 across the preview, dp on the full screen. */
  x: number;
  y: number;
}

/** Fewest and most words of a small constellation. */
const MIN_SIZE = 4;
const MAX_SIZE = 7;
const TYPICAL_SIZE = 5.5;

/** How many words each small constellation has, as even as can be, each from 4 to 7 (a part of fewer than 4 is one). */
export function clusterSizes(count: number): number[] {
  if (count <= 0) return [];
  const most = Math.max(1, Math.floor(count / MIN_SIZE));
  const least = Math.ceil(count / MAX_SIZE);
  const clusters = Math.min(most, Math.max(least, Math.round(count / TYPICAL_SIZE)));
  const base = Math.floor(count / clusters);
  return Array.from({ length: clusters }, (_, index) => base + (index < count % clusters ? 1 : 0));
}

/** The items cut into small constellations, in order. */
export function splitClusters<Item>(items: readonly Item[]): Item[][] {
  let start = 0;
  return clusterSizes(items.length).map((size) => {
    const group = items.slice(start, start + size);
    start += size;
    return group;
  });
}

/** Where a small constellation's stars sit in a grid of cells: which cells are used, then each star a little off its center. */
function scatter(ids: readonly string[], columns: number, rows: number, readColumnsFirst: boolean) {
  const random = seeded(hash(ids.join('|')));
  const cells = shuffle(Array.from({ length: columns * rows }, (_, index) => index), random)
    .slice(0, ids.length)
    .map((index) => ({ column: index % columns, row: Math.floor(index / columns) }))
    .sort((a, b) => (readColumnsFirst ? a.column - b.column || a.row - b.row : a.row - b.row || a.column - b.column));
  return cells.map((cell) => ({ ...cell, dx: random() - 0.5, dy: random() - 0.5 }));
}

/** The width over height of the preview: a strip, since its clusters run from left to right. */
export const STRIP_ASPECT = 3;
const STRIP_MARGIN_X = 0.04;
const STRIP_MARGIN_Y = 0.12;
const STRIP_JITTER = 0.5;

/**
 * The preview: each small constellation takes a band of the strip, in the order the words are taught, so the stars light
 * from the left as the part is learned. Inside its band the stars are scattered, in 0 to 1 of the card's width and height.
 */
export function layoutStrip(ids: readonly string[]): ClusterStar[][] {
  const groups = splitClusters(ids);
  const bandWidth = (1 - 2 * STRIP_MARGIN_X) / groups.length;
  const height = 1 - 2 * STRIP_MARGIN_Y;
  return groups.map((group, index) => {
    // As many columns as keep the cells about square on the card, which is wider than it is tall.
    const columns = Math.min(group.length, Math.max(1, Math.round(Math.sqrt((group.length * bandWidth * STRIP_ASPECT) / height))));
    const rows = Math.ceil(group.length / columns);
    return scatter(group, columns, rows, true).map(({ column, row, dx, dy }, star) => ({
      id: group[star]!,
      x: STRIP_MARGIN_X + index * bandWidth + ((column + 0.5 + dx * STRIP_JITTER) / columns) * bandWidth,
      y: STRIP_MARGIN_Y + ((row + 0.5 + dy * STRIP_JITTER) / rows) * height,
    }));
  });
}

export interface ClustersLayout {
  width: number;
  /** Most columns of a small constellation. */
  columns: number;
  /** The height of a row of stars with their names. */
  rowHeight: number;
  /** The room for a star at the top of its row, which is where its center is put. */
  starArea: number;
  /** How far a star may drift up or down from the middle of its place. */
  drift: number;
  /** The room between two small constellations. */
  gap: number;
}

/**
 * The full screen: the small constellations one under the other, each in a few rows, scattered by leaving some cells
 * empty, drifting the stars up and down and starting each group a little to one side. In dp.
 */
export function layoutClusters(ids: readonly string[], layout: ClustersLayout): { clusters: ClusterStar[][]; height: number } {
  const { width, columns, rowHeight, starArea, drift, gap } = layout;
  let top = 0;
  const clusters = splitClusters(ids).map((group) => {
    const rows = Math.ceil(group.length / columns);
    const used = Math.ceil(group.length / rows);
    const cell = width / columns;
    // A group of fewer columns than the screen starts somewhere in the room that is left.
    const offset = seeded(hash(`${group.join('|')}|side`))() * (columns - used) * cell;
    const stars = scatter(group, used, rows, false).map(({ column, row, dy }, star) => ({
      id: group[star]!,
      x: offset + (column + 0.5) * cell,
      y: top + row * rowHeight + starArea / 2 + dy * 2 * drift,
    }));
    top += rows * rowHeight + gap;
    return stars;
  });
  return { clusters, height: Math.max(0, top - gap) };
}

/**
 * The lines of the small constellations that are complete: a tree over a group's stars, each joined to the nearest one
 * already joined, so the shape is a constellation and not a chain. `aspect` is the width over height of the unit the
 * stars are in, so distances are measured as drawn.
 */
export function clusterLines(
  clusters: readonly (readonly ClusterStar[])[],
  known: ReadonlySet<string>,
  aspect = 1,
): [string, string][] {
  return clusters.flatMap((stars) => {
    if (stars.length < 2 || !stars.every((star) => known.has(star.id))) return [];
    const joined = [stars[0]!];
    const lines: [string, string][] = [];
    const rest = stars.slice(1);
    while (rest.length > 0) {
      let best = { from: joined[0]!, to: 0, gap: Number.POSITIVE_INFINITY };
      rest.forEach((star, to) => {
        for (const from of joined) {
          const gap = Math.hypot((star.x - from.x) * aspect, star.y - from.y);
          if (gap < best.gap) best = { from, to, gap };
        }
      });
      const [next] = rest.splice(best.to, 1);
      joined.push(next!);
      lines.push([best.from.id, next!.id]);
    }
    return lines;
  });
}
