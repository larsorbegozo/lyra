import { WORD_STATES } from '../learning';
import type { WordState } from '../learning';
import { starLevel } from './constellation';
import type { StarLook } from './constellation';

// The results screen of design/DESIGN.md §9: the stars a session brightened light one by one, and the lines it added are
// drawn when the last star of their small constellation lights. This file only decides what changes and in which order; the Skia view in src/ui animates it.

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
  /** The lines this session added that are finished by this star (it was the last of its small constellation to light), drawn just before it lights. */
  lines: Line[];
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
  const steps = answered.flatMap((id): RevealStep[] => {
    const to = now.get(id);
    const from = was.get(id) ?? NEVER_STUDIED;
    return to !== undefined && brighter(to, from) ? [{ id, from, to, lines: [] }] : [];
  });
  // The lines a session adds are those of small constellations it completed; a group's lines are drawn together, by the
  // step of the last of its stars to light.
  const hadLines = new Set((before?.lines ?? []).map(lineKey));
  const added = after.lines.filter((line) => !hadLines.has(lineKey(line)));
  const stepOf = new Map(steps.map((step, index) => [step.id, index]));
  const last = steps.length - 1;
  for (const group of connected(added)) {
    const index = Math.max(-1, ...group.flatMap((line) => line.map((id) => stepOf.get(id) ?? -1)));
    steps[index === -1 ? last : index]?.lines.push(...group);
  }
  return steps;
}

/** Lines grouped by the stars they join into one piece: a small constellation's lines are one group. */
function connected(lines: readonly Line[]): Line[][] {
  const groups: { ids: Set<string> }[] = [];
  for (const line of lines) {
    const touching = groups.filter((group) => group.ids.has(line[0]) || group.ids.has(line[1]));
    const merged = { ids: new Set(line) };
    for (const group of touching) group.ids.forEach((id) => merged.ids.add(id));
    groups.splice(0, groups.length, ...groups.filter((group) => !touching.includes(group)), merged);
  }
  // In the order the lines were given, whichever order they were joined in.
  return groups.map((group) => lines.filter((line) => group.ids.has(line[0])));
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
