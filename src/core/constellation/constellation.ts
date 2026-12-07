import { isRated } from '../learning';
import type { ReviewEvent, WordState } from '../learning';
import { hash, seeded } from '../random';
import { compareText } from '../text/compare';

// The constellation of design/DESIGN.md §9 as plain data: how bright each star is, the order words were learned in and
// which star a tap picks; where a part's stars sit and which are joined is in clusters.ts. Pure and deterministic, so a
// sky looks the same on every device and after a reinstall. Nothing here draws; the Skia view in src/ui does.

export interface Point {
  /** 0 (left) to 1 (right). */
  x: number;
  /** 0 (top) to 1 (bottom). */
  y: number;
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
    if (seen === undefined || event.answeredAt < seen.answeredAt) first.set(event.wordId, event);
  }
  return [...first.values()]
    .sort((a, b) => compareText(a.answeredAt, b.answeredAt) || compareText(a.id, b.id))
    .map((event) => event.wordId);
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
