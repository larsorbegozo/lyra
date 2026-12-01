import { hash, seeded } from '../random';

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

/** How many places are tried for a star, and how many whole arrangements for a group, before the roomiest is taken. */
const PLACES = 40;
const ARRANGEMENTS = 80;

/**
 * Scatters `count` points over a `width` by `height` area, one after another from a seeded generator, each in the first
 * place tried that `apart` accepts against the points already placed. When a star finds no place the whole group is
 * tried again from the generator's next numbers, and when no try fits all, the roomiest is taken. `apart` says how far
 * past what two points need they are (0 or more is enough). The same `seed` always gives the same points.
 */
function scatter(
  seed: string,
  count: number,
  width: number,
  height: number,
  apart: (dx: number, dy: number) => number,
): { x: number; y: number }[] {
  const random = seeded(hash(seed));
  let best: { x: number; y: number }[] = [];
  let bestRoom = Number.NEGATIVE_INFINITY;
  for (let arrangement = 0; arrangement < ARRANGEMENTS; arrangement += 1) {
    const placed: { x: number; y: number }[] = [];
    let tightest = Number.POSITIVE_INFINITY;
    for (let star = 0; star < count; star += 1) {
      let spot = { x: 0, y: 0 };
      let spotRoom = Number.NEGATIVE_INFINITY;
      for (let place = 0; place < PLACES && spotRoom < 0; place += 1) {
        const candidate = { x: random() * width, y: random() * height };
        const room = Math.min(Number.POSITIVE_INFINITY, ...placed.map((other) => apart(candidate.x - other.x, candidate.y - other.y)));
        if (room > spotRoom) {
          spot = candidate;
          spotRoom = room;
        }
      }
      placed.push(spot);
      tightest = Math.min(tightest, spotRoom);
    }
    if (tightest > bestRoom) {
      best = placed;
      bestRoom = tightest;
    }
    if (bestRoom >= 0) break;
  }
  return best.map((point) => ({ ...point }));
}

/** The width over height of the preview: a strip, since its clusters run from left to right. */
export const STRIP_ASPECT = 3;
const STRIP_MARGIN_X = 0.04;
const STRIP_MARGIN_Y = 0.12;
/** The share of an even spread's spacing that two stars of the preview keep apart. */
const STRIP_SPACING = 0.7;

/**
 * The preview: each small constellation takes a band of the strip, in the order the words are taught, so the stars light
 * from the left as the part is learned. Inside its band the stars are scattered, and the band's words go from left to
 * right in the order they are taught, in 0 to 1 of the card's width and height.
 */
export function layoutStrip(ids: readonly string[]): ClusterStar[][] {
  const groups = splitClusters(ids);
  const bandWidth = (1 - 2 * STRIP_MARGIN_X) / groups.length;
  const height = 1 - 2 * STRIP_MARGIN_Y;
  return groups.map((group, index) => {
    // Measured as drawn, on a card wider than it is tall.
    const wide = bandWidth * STRIP_ASPECT;
    const gap = STRIP_SPACING * Math.sqrt((wide * height) / group.length);
    const inside = scatter(group.join('|'), group.length, wide - gap, height - gap / 2, (dx, dy) => Math.hypot(dx, dy) - gap);
    return inside
      .sort((a, b) => a.x - b.x)
      .map((point, star) => ({
        id: group[star]!,
        x: STRIP_MARGIN_X + index * bandWidth + (point.x + gap / 2) / STRIP_ASPECT,
        y: STRIP_MARGIN_Y + point.y + gap / 4,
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
  /** The room between two small constellations. */
  gap: number;
}

/** How much taller than its rows a small constellation's area is, so its stars are not forced into rows. */
const SLACK_ROWS = 0.75;
/** Two names that are on the same level need this share of a column between them, and this share of a row otherwise. */
const NAME_WIDTH = 0.85;
const NAME_HEIGHT = 0.85;

/**
 * The full screen: the small constellations one under the other, each scattered over a few rows of room, with each star
 * far enough from the others for its name not to run into theirs. A group's words go from top to bottom in the order they
 * are taught. In dp.
 */
export function layoutClusters(ids: readonly string[], layout: ClustersLayout): { clusters: ClusterStar[][]; height: number } {
  const { width, columns, rowHeight, starArea, gap } = layout;
  const column = width / columns;
  let top = 0;
  const clusters = splitClusters(ids).map((group) => {
    const rows = Math.ceil(group.length / columns);
    const room = (rows + SLACK_ROWS) * rowHeight;
    const inside = scatter(group.join('|'), group.length, width - column, room - rowHeight, (dx, dy) =>
      Math.max(Math.abs(dx) / (column * NAME_WIDTH), Math.abs(dy) / (rowHeight * NAME_HEIGHT)) - 1,
    );
    const stars = inside
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((point, star) => ({ id: group[star]!, x: point.x + column / 2, y: top + point.y + starArea / 2 }));
    top += room + gap;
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
