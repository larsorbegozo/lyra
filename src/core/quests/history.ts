import { keyState, learnedDates } from '../keys';
import type { GroupParts, PartUnlock } from '../keys';
import { compareEvents, isRated, replayEvents, WORD_STATES, wordState } from '../learning';
import type { CardState, ReviewEvent, Scheduler } from '../learning';
import { zonesOf } from '../path';
import { addDays } from '../time/local-date';

// The learner's history as quests read it: for each thing a quest counts, the local date of every time it happened.
// Learned words, word states, finished parts and cards keep their one definition in `keys` and `learning`.

export interface QuestFacts {
  /** Every stored answer, in any order. Unrated ones are ignored here, so no caller can count them by mistake. */
  events: readonly ReviewEvent[];
  /** The local date of every finished session, one entry per session. */
  sessionDates: readonly string[];
  /** Each installed pack's groups and its unlocks. */
  packs: readonly { groups: readonly GroupParts[]; unlocks: readonly PartUnlock[] }[];
  /** The exercise types that count as games. Passed in because core cannot read the games registry. */
  games: readonly string[];
}

/** One thing that happened. A quest counts different `key`s, so a repeated one (the same game twice) counts once. */
export interface Gain {
  key: string;
  date: string;
}

export interface QuestHistory {
  facts: QuestFacts;
  rightAnswers: Gain[];
  sessions: Gain[];
  studyDays: Gain[];
  newWords: Gain[];
  statesUp: Gain[];
  games: Gain[];
  partsFinished: Gain[];
  wordsLearned: Gain[];
  /** Parts of each zone whose words were all met, or that the placement test skipped, as on the path. */
  zone1: Gain[];
  zone2: Gain[];
  zone3: Gain[];
  /** One gain per day with a session, keyed by how long the run was that day: n different keys is a best run of n. */
  streak: Gain[];
  /** Each answered word's first rated answer. */
  firstAnswers: ReadonlyMap<string, ReviewEvent>;
  /** The date each word was learned. */
  learnedOn: ReadonlyMap<string, string>;
  /** Each word's card after each of its answers, oldest first. */
  cards: ReadonlyMap<string, readonly { date: string; card: CardState }[]>;
}

/** The word's card after this answer, from the card it had before (null for its first answer). */
const cardAfter = (scheduler: Scheduler, event: ReviewEvent, before: CardState | null) =>
  replayEvents(scheduler, [event], new Map(before ? [[event.wordId, before]] : [])).get(event.wordId);

/**
 * Replays every rated answer the way `questHistory` does, handing control back after each `step` answers so a caller can
 * do it between frames. Through a memoizing scheduler (`memoizeScheduler`), the `questHistory` that follows finds all of
 * it worked out already.
 */
export function* replayInSteps(scheduler: Scheduler, events: readonly ReviewEvent[], step: number): Generator<void> {
  const cards = new Map<string, CardState>();
  let answered = 0;
  for (const event of events.filter(isRated).sort(compareEvents)) {
    const after = cardAfter(scheduler, event, cards.get(event.wordId) ?? null);
    if (after !== undefined) cards.set(event.wordId, after);
    answered += 1;
    if (answered % step === 0) yield;
  }
}

const latest = (dates: readonly string[]) => dates.reduce((a, b) => (a > b ? a : b), '');

/** When the first of these words was answered, as `keyState` reads it, counting only answers dated before `before`. */
export function firstAnsweredAt(
  firstAnswers: ReadonlyMap<string, ReviewEvent>,
  groups: readonly GroupParts[],
  before?: string,
): string | null {
  const times = groups
    .flatMap((group) => group.parts.flatMap((part) => part.wordIds))
    .flatMap((wordId) => {
      const first = firstAnswers.get(wordId);
      return first && (before === undefined || first.localDate < before) ? [first.answeredAt] : [];
    });
  return times.sort()[0] ?? null;
}

function finishedParts(
  { packs }: QuestFacts,
  firstAnswers: ReadonlyMap<string, ReviewEvent>,
  learnedOn: ReadonlyMap<string, string>,
) {
  const learned = new Set(learnedOn.keys());
  const partsFinished: Gain[] = [];
  for (const { groups, unlocks } of packs) {
    const parts = groups.flatMap((group) => group.parts);
    // Quests look back at days that are over, so nothing is waiting for another day.
    const history = { learned, waiting: new Set<string>(), firstAnsweredAt: firstAnsweredAt(firstAnswers, groups) };
    const { progress, finishedPartIds } = keyState(groups, unlocks, history);
    for (const { id, wordIds } of parts) {
      const dates = wordIds.flatMap((wordId) => learnedOn.get(wordId) ?? []).sort();
      const needed = progress.get(id)?.needed;
      if (needed === undefined || !finishedPartIds.has(id)) continue;
      // A part opened after its words were learned is finished the day it opens. One open without a stored unlock
      // (a suggested part) was never closed.
      const openedOn = unlocks.filter((unlock) => unlock.partId === id).map((unlock) => unlock.localDate).sort()[0] ?? '';
      partsFinished.push({ key: id, date: latest([dates[needed - 1] ?? '', openedOn]) });
    }
  }
  return partsFinished;
}

/**
 * The completed parts of each zone. A placement counts even if a later quick check took the part back to be taught:
 * what a medal counts may never shrink.
 */
function zoneGains({ packs }: QuestFacts, firstAnswers: ReadonlyMap<string, ReviewEvent>) {
  const zones: [Gain[], Gain[], Gain[]] = [[], [], []];
  for (const { groups, unlocks } of packs) {
    const zoneOf = zonesOf(groups);
    for (const { id, wordIds } of groups.flatMap((group) => group.parts)) {
      const met = wordIds.flatMap((wordId) => firstAnswers.get(wordId)?.localDate ?? []);
      const placedOn = unlocks.filter((unlock) => unlock.partId === id && unlock.source === 'placement').map((unlock) => unlock.localDate);
      const dates = [...placedOn, ...(wordIds.length > 0 && met.length === wordIds.length ? [latest(met)] : [])].sort();
      if (dates.length > 0) zones[zoneOf.get(id) ?? 0]?.push({ key: id, date: dates[0] ?? '' });
    }
  }
  return { zone1: zones[0], zone2: zones[1], zone3: zones[2] };
}

function streakGains(sessionDates: readonly string[]): Gain[] {
  const runs = new Map<string, number>();
  return [...new Set(sessionDates)].sort().map((date) => {
    const run = (runs.get(addDays(date, -1)) ?? 0) + 1;
    runs.set(date, run);
    return { key: String(run), date };
  });
}

export function questHistory(scheduler: Scheduler, facts: QuestFacts): QuestHistory {
  const rated = facts.events.filter(isRated).sort(compareEvents);
  const games = new Set(facts.games);
  const cards = new Map<string, { date: string; card: CardState }[]>();
  const statesUp: Gain[] = [];
  const firstAnswers = new Map<string, ReviewEvent>();

  for (const event of rated) {
    const { wordId, localDate: date } = event;
    const log = cards.get(wordId) ?? [];
    cards.set(wordId, log);
    const before = log.at(-1)?.card ?? null;
    const after = cardAfter(scheduler, event, before);
    if (after === undefined) continue;
    log.push({ date, card: after });
    // Meeting a word is its own count, so leaving Nueva is not also moving up.
    if (before === null) firstAnswers.set(wordId, event);
    else if (WORD_STATES.indexOf(wordState(after)) > WORD_STATES.indexOf(wordState(before))) {
      statesUp.push({ key: wordId, date });
    }
  }

  const learnedOn = learnedDates(rated);
  return {
    facts,
    rightAnswers: rated.filter((event) => event.correct).map((event) => ({ key: event.id, date: event.localDate })),
    sessions: facts.sessionDates.map((date, index) => ({ key: String(index), date })),
    studyDays: facts.sessionDates.map((date) => ({ key: date, date })),
    newWords: [...firstAnswers].map(([key, { localDate }]) => ({ key, date: localDate })),
    statesUp,
    games: rated
      .filter((event) => games.has(event.exerciseType))
      .map((event) => ({ key: event.exerciseType, date: event.localDate })),
    wordsLearned: [...learnedOn].map(([key, date]) => ({ key, date })),
    partsFinished: finishedParts(facts, firstAnswers, learnedOn),
    ...zoneGains(facts, firstAnswers),
    streak: streakGains(facts.sessionDates),
    firstAnswers,
    learnedOn,
    cards,
  };
}
