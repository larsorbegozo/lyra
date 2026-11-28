import { WORD_STATES } from '../learning';
import type { WordState } from '../learning';
import { starLevel } from './constellation';
import type { StarLook } from './constellation';

// The results screen of design/DESIGN.md §9: the stars a session brightened light one by one, and the lines it added are
// drawn as their star lights. This file only decides what changes and in which order; the Skia view in src/ui animates it.

type Line = readonly [string, string];

/** The part of a chapter's sky a reveal needs: how each star looks, and which stars are joined. */
export interface ChapterSky {
  stars: readonly ({ id: string } & StarLook)[];
  lines: readonly Line[];
}

export interface RevealStep {
  id: string;
  /** How the star looked before the session, and looks now. */
  from: StarLook;
  to: StarLook;
  /** The line this session added that ends at this star, drawn just before the star lights. */
  line: Line | null;
}

/** A line as a string, to tell lines apart in a set. */
export const lineKey = ([from, to]: Line): string => `${from}>${to}`;

const rank = (state: WordState): number => WORD_STATES.indexOf(state);

const NEVER_STUDIED: StarLook = { state: 'new', due: false };

const levelOf = ({ state, due }: StarLook) => starLevel(state, due);

/** Brighter, or a later state at the same brightness (a word that moved up but is already due). */
const brighter = (now: StarLook, was: StarLook): boolean =>
  levelOf(now) > levelOf(was) || (levelOf(now) === levelOf(was) && rank(now.state) > rank(was.state));

/**
 * The stars of one chapter that the session brightened, in the order the learner first answered their words. A star
 * that did not get brighter, or whose word was not answered in the session, does not change. `before` is the chapter as
 * the session found it (undefined when it had no sky yet, so every star started as a Nueva word's).
 */
export function revealSteps(before: ChapterSky | undefined, after: ChapterSky, answered: readonly string[]): RevealStep[] {
  const was = new Map((before?.stars ?? []).map(({ id, state, due }) => [id, { state, due }]));
  const now = new Map(after.stars.map(({ id, state, due }) => [id, { state, due }]));
  const hadLines = new Set((before?.lines ?? []).map(lineKey));
  const addedLineTo = new Map(after.lines.filter((line) => !hadLines.has(lineKey(line))).map((line) => [line[1], line]));
  return answered.flatMap((id): RevealStep[] => {
    const to = now.get(id);
    const from = was.get(id) ?? NEVER_STUDIED;
    return to !== undefined && brighter(to, from) ? [{ id, from, to, line: addedLineTo.get(id) ?? null }] : [];
  });
}

export interface SessionReveal {
  /** Index of the chapter to show. */
  chapter: number;
  steps: RevealStep[];
}

/**
 * The chapter whose constellation the results screen shows: the one the session brightened the most, or `current` (the
 * chapter being worked on) when that ties. With nothing brightened, it is `current` with no steps. `before` and `after`
 * list the same chapters in the same order; a chapter with no sky before the session is undefined in `before`.
 */
export function sessionReveal(
  before: readonly (ChapterSky | undefined)[],
  after: readonly ChapterSky[],
  answered: readonly string[],
  current: number,
): SessionReveal {
  const options = after.map((chapter, index) => ({ chapter: index, steps: revealSteps(before[index], chapter, answered) }));
  let best: SessionReveal = { chapter: current, steps: [] };
  for (const option of options) {
    if (option.steps.length > best.steps.length || (option.steps.length === best.steps.length && option.chapter === current)) {
      best = option;
    }
  }
  return best;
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
