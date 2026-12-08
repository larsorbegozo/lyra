import { WORD_STATES } from '../learning';
import type { WordState } from '../learning';
import { starLevel } from './constellation';
import type { StarLook } from './constellation';

// What a finished session changed (design/DESIGN.md §14, Session results).

/** The part of a chapter's sky this needs: how each star looks. */
export interface ChapterSky {
  stars: readonly ({ id: string } & StarLook)[];
}

const rank = (state: WordState): number => WORD_STATES.indexOf(state);

const NEVER_STUDIED: StarLook = { state: 'new', due: false };

const levelOf = ({ state, due }: StarLook) => starLevel(state, due);

/** Brighter, or a later state at the same brightness (a word that moved up but is already due). */
const brighter = (now: StarLook, was: StarLook): boolean =>
  levelOf(now) > levelOf(was) || (levelOf(now) === levelOf(was) && rank(now.state) > rank(was.state));

/**
 * How many answered words of one chapter the session brightened. `before` is the chapter as the session found it
 * (undefined when it had no sky yet, so every star started as a Nueva word's).
 */
function brightenedCount(before: ChapterSky | undefined, after: ChapterSky, answered: readonly string[]): number {
  const was = new Map((before?.stars ?? []).map((star) => [star.id, star]));
  const now = new Map(after.stars.map((star) => [star.id, star]));
  return answered.filter((id) => {
    const star = now.get(id);
    return star !== undefined && brighter(star, was.get(id) ?? NEVER_STUDIED);
  }).length;
}

/**
 * The index of the chapter the results are about: the one the session brightened the most, or `current` (the chapter
 * being worked on) when that ties. `before` and `after` list the same chapters in the same order; a chapter with no sky
 * before the session is undefined in `before`.
 */
export function brightestChapter(
  before: readonly (ChapterSky | undefined)[],
  after: readonly ChapterSky[],
  answered: readonly string[],
  current: number,
): number {
  let best = { chapter: current, count: 0 };
  for (const [chapter, sky] of after.entries()) {
    const count = brightenedCount(before[chapter], sky, answered);
    if (count > best.count || (count === best.count && chapter === current)) best = { chapter, count };
  }
  return best.chapter;
}

export interface SessionGains {
  /** Words the learner met for the first time in this session. */
  newWords: number;
  /** Words they already knew that reached a higher state (for example Aprendiendo to Familiar). */
  movedUp: number;
}

/** What the session gained, from each answered word's state before and after. A word with no earlier state is new. */
export function sessionGains(
  before: ReadonlyMap<string, WordState>,
  after: ReadonlyMap<string, WordState>,
  answered: readonly string[],
): SessionGains {
  let newWords = 0;
  let movedUp = 0;
  for (const id of answered) {
    const was = before.get(id) ?? 'new';
    const now = after.get(id);
    if (was === 'new') newWords += 1;
    else if (now !== undefined && rank(now) > rank(was)) movedUp += 1;
  }
  return { newWords, movedUp };
}
