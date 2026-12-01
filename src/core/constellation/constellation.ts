import { isRated } from '../learning';
import type { ReviewEvent, WordState } from '../learning';
import { hash, seeded } from '../random';

// The constellation of design/DESIGN.md §9 as plain data: which words share a sky, where their stars sit, how bright
// each one is and which stars are joined. Pure and deterministic, so a chapter looks the same on every device and after a
// reinstall. Nothing here draws; the Skia view in src/ui does.

/** The shape of a constellation card (width over height), shared by the layout and the view so they always agree. */
export const SKY_ASPECT = 4 / 3;

export interface Point {
  /** 0 (left) to 1 (right). */
  x: number;
  /** 0 (top) to 1 (bottom). */
  y: number;
}

const MARGIN = 0.09;
const CANDIDATES = 32;
/** How far from the previous star the next one tries to land, as a share of the card's height. */
const STEP_MIN = 0.16;
const STEP_MAX = 0.34;

const onCard = (value: number): boolean => value >= MARGIN && value <= 1 - MARGIN;

/** `from` moved by `offset`, turned back the other way when that would leave the card, so stars do not pile up on the edge. */
const stepOnCard = (from: number, offset: number): number => {
  if (onCard(from + offset)) return from + offset;
  if (onCard(from - offset)) return from - offset;
  return Math.min(Math.max(from + offset, MARGIN), 1 - MARGIN);
};

/**
 * A point in the sky for each id, in order. The words are taught (and so learned) in this order and the lines join them
 * in it, so each star lands a short way from the one before it: the lines then run along the sky like a constellation
 * instead of crossing it. Each star tries a few spots drawn from a generator seeded with its own id and keeps the one
 * farthest from the stars already placed. The same ids in the same order always give the same points.
 */
export function layoutStars(ids: readonly string[]): Point[] {
  const placed: Point[] = [];
  for (const id of ids) {
    const random = seeded(hash(id));
    const previous = placed.at(-1);
    let best: Point = { x: 0.5, y: 0.5 };
    let bestGap = -1;
    for (let attempt = 0; attempt < CANDIDATES; attempt += 1) {
      const angle = random() * 2 * Math.PI;
      const step = STEP_MIN + random() * (STEP_MAX - STEP_MIN);
      const free = { x: MARGIN + random() * (1 - 2 * MARGIN), y: MARGIN + random() * (1 - 2 * MARGIN) };
      // A step from the previous star, kept on the card.
      const spot =
        previous === undefined
          ? free
          : {
              x: stepOnCard(previous.x, (Math.cos(angle) * step) / SKY_ASPECT),
              y: stepOnCard(previous.y, Math.sin(angle) * step),
            };
      // Distances are measured as drawn, on a card wider than it is tall.
      const gap = Math.min(
        Number.POSITIVE_INFINITY,
        ...placed.map((other) => Math.hypot((spot.x - other.x) * SKY_ASPECT, spot.y - other.y)),
      );
      if (gap > bestGap) {
        best = spot;
        bestGap = gap;
      }
    }
    placed.push(best);
  }
  return placed;
}

/**
 * `count` points scattered over a card, for a decorative night sky that holds no data. The same seed always gives the
 * same sky.
 */
export function scatterStars(count: number, seed: string): Point[] {
  const random = seeded(hash(seed));
  return Array.from({ length: count }, () => ({ x: random(), y: random() }));
}

export type StarLevel = 0 | 1 | 2 | 3;

const BASE_LEVEL: Record<WordState, StarLevel> = { new: 0, learning: 1, familiar: 2, mastered: 3 };
/** The level one step dimmer. */
const STEP_DOWN: Record<StarLevel, StarLevel> = { 0: 0, 1: 0, 2: 1, 3: 2 };

/**
 * How bright a star is, from 0 (a dim outline) to 3 (a bright gold star with eight points): the word's state, one step
 * dimmer while a review is waiting. A word never studied has nothing to dim. 🔒 Never brighter than the data supports (DESIGN §9).
 */
export function starLevel(state: WordState, due: boolean): StarLevel {
  const base = BASE_LEVEL[state];
  return due && base > 0 ? STEP_DOWN[base] : base;
}

/**
 * What a star is drawn from: its word's state gives its color, which it keeps while a review is due, and `starLevel` of
 * both gives its size and brightness (DESIGN §9).
 */
export interface StarLook {
  state: WordState;
  /** A review is waiting: one step dimmer, and the star pulses. */
  due: boolean;
}

/**
 * The words in the order each was first answered, oldest first. Words never answered are absent. Answers with no rating
 * (the placement test) are left out: they measure, they do not teach, and they never light a star.
 */
export function learningOrder(events: readonly ReviewEvent[]): string[] {
  const first = new Map<string, ReviewEvent>();
  for (const event of events.filter(isRated)) {
    const seen = first.get(event.wordId);
    if (seen === undefined || event.answeredAt.localeCompare(seen.answeredAt) < 0) first.set(event.wordId, event);
  }
  return [...first.values()]
    .sort((a, b) => a.answeredAt.localeCompare(b.answeredAt) || a.id.localeCompare(b.id))
    .map((event) => event.wordId);
}

/** Lines that join each star to the next one learned, in that order. */
export function constellationLines(learned: readonly string[]): [string, string][] {
  return learned.slice(1).map((wordId, index): [string, string] => [learned[index] ?? wordId, wordId]);
}

/**
 * The chapter the learner is working on: the one holding the word learned most recently, or `start` (where teaching
 * begins) while none has been.
 */
export function currentChapter(
  chapters: readonly (readonly string[])[],
  learned: readonly string[],
  start = 0,
): number {
  const latest = learned.at(-1);
  if (latest === undefined) return start;
  const index = chapters.findIndex((chapter) => chapter.includes(latest));
  return index === -1 ? start : index;
}

export interface PlacedStar extends Point {
  id: string;
}

/**
 * The star nearest to a tap, or null when none is within `reach`. Coordinates are in the same unit (dp on the card), so a
 * finger, which is wider than a star, can still choose one.
 */
export function nearestStar(stars: readonly PlacedStar[], tap: Point, reach: number): string | null {
  let nearest: { id: string; gap: number } | null = null;
  for (const star of stars) {
    const gap = Math.hypot(star.x - tap.x, star.y - tap.y);
    if (gap <= reach && (nearest === null || gap < nearest.gap)) nearest = { id: star.id, gap };
  }
  return nearest === null ? null : nearest.id;
}

/** The side margin of a path, and the two bands its stars take turns in. */
const PATH_MARGIN = 0.04;
const BAND_TOP = 0.14;
const BAND_BOTTOM = 0.52;
const BAND_HEIGHT = 0.34;

/**
 * A part's preview (design/DESIGN.md §9, "Inside a group, redesigned"): each word has a fixed place from left to right in
 * the order it is taught, taking turns high and low at a height seeded from its id.
 */
export function layoutPath(ids: readonly string[]): Point[] {
  const step = ids.length > 1 ? (1 - 2 * PATH_MARGIN) / (ids.length - 1) : 0;
  return ids.map((id, index) => ({
    x: ids.length > 1 ? PATH_MARGIN + index * step : 0.5,
    y: (index % 2 === 0 ? BAND_TOP : BAND_BOTTOM) + seeded(hash(id))() * BAND_HEIGHT,
  }));
}

export interface RowPlace {
  /** The column and row, from 0: the first row runs left to right, the next right to left, and so on. */
  column: number;
  row: number;
  /** How far up (-1) or down (1) of the row's middle the star sits, seeded from the id. */
  drift: number;
}

/**
 * The same path folded into rows, for the full screen. A row turns back where the one above ended, so the last word of a
 * row has the next one directly under it and the path never jumps across the screen.
 */
export function layoutRows(ids: readonly string[], columns: number): RowPlace[] {
  return ids.map((id, index) => ({
    column: Math.floor(index / columns) % 2 === 0 ? index % columns : columns - 1 - (index % columns),
    row: Math.floor(index / columns),
    drift: seeded(hash(id))() * 2 - 1,
  }));
}

/** The path's lines: each word joined to the next once both are started, so the route lights up as it is learned. */
export function pathLines(stars: readonly { id: string; state: WordState }[]): [string, string][] {
  return stars.flatMap((star, index): [string, string][] => {
    const next = stars[index + 1];
    return next !== undefined && star.state !== 'new' && next.state !== 'new' ? [[star.id, next.id]] : [];
  });
}
