import { keyState } from '../keys';
import { wordState } from '../learning';
import { streaks } from '../stats';
import { addDays, localDateOf, weekdayOf } from '../time/local-date';

import { ACHIEVEMENTS, DAILY_TIERS, WEEKLY_COUNT, WEEKLY_QUESTS } from './catalog';
import type { AchievementTemplate, QuestTemplate } from './catalog';
import { firstAnsweredAt } from './history';
import type { Gain, QuestHistory } from './history';

// Which quests are on and how far they are (docs/ARCHITECTURE.md, Misiones). Nothing is stored: the same history and
// date give the same answer on every device.

export interface QuestProgress {
  id: string;
  target: number;
  /** Never above `target`. */
  progress: number;
  /** The local date the target was reached, or null. */
  completedOn: string | null;
}

export type Quest = QuestTemplate & QuestProgress;
export type Achievement = AchievementTemplate & QuestProgress;

interface Period {
  from: string;
  to: string;
}

/** Counts the different keys gained in the period, and says when the target-th was. */
function measure(gains: readonly Gain[], target: number, { from, to }: Period) {
  const seen = new Set<string>();
  let completedOn: string | null = null;
  const inPeriod = gains.filter(({ date }) => date >= from && date <= to).sort((a, b) => a.date.localeCompare(b.date));
  for (const { key, date } of inPeriod) {
    seen.add(key);
    if (seen.size >= target) {
      completedOn = date;
      break;
    }
  }
  return { progress: Math.min(seen.size, target), completedOn };
}

/** The parts open when the period started, with whether each was already finished. */
function openAtStart({ facts, learnedOn, firstAnswers }: QuestHistory, { from }: Period) {
  const learned = new Set([...learnedOn].filter(([, date]) => date < from).map(([wordId]) => wordId));
  return facts.packs.flatMap(({ groups, unlocks }) => {
    const before = unlocks.filter((unlock) => unlock.localDate < from);
    const state = keyState(groups, before, { learned, firstAnsweredAt: firstAnsweredAt(firstAnswers, groups, from) });
    return groups
      .flatMap((group) => group.parts)
      .filter((part) => state.openPartIds.has(part.id))
      .map((part) => ({ wordIds: part.wordIds, finished: state.finishedPartIds.has(part.id) }));
  });
}

/** Whether the quest can progress in the period, judged on the state before it, so the choice never changes within it. */
function canProgress({ metric, target }: QuestTemplate, history: QuestHistory, period: Period): boolean {
  const { from, to } = period;
  switch (metric) {
    case 'newWords': {
      const unmet = openAtStart(history, period)
        .flatMap((part) => part.wordIds)
        .filter((wordId) => !((history.firstAnswers.get(wordId)?.localDate ?? from) < from));
      return unmet.length >= target;
    }
    case 'partsFinished':
      return openAtStart(history, period).some((part) => !part.finished);
    case 'statesUp': {
      // Words with a review waiting in the period that still have a state above them.
      const waiting = [...history.cards.values()].filter((log) => {
        const card = [...log].reverse().find(({ date }) => date < from)?.card;
        return card !== undefined && wordState(card) !== 'mastered' && localDateOf(new Date(card.dueAt)) <= to;
      });
      return waiting.length >= target;
    }
    default:
      return true;
  }
}

/** FNV-1a: a small, stable number from a string, the same in every JavaScript engine. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return value;
}

/** One quest of `templates` for the period, preferring a metric not already picked. */
function pick(
  templates: readonly QuestTemplate[],
  picked: readonly QuestTemplate[],
  history: QuestHistory,
  period: Period,
  seed: string,
): QuestTemplate {
  const possible = templates.filter((t) => !picked.includes(t) && canProgress(t, history, period));
  const fresh = possible.filter((t) => !picked.some((other) => other.metric === t.metric));
  const choices = fresh.length > 0 ? fresh : possible;
  return choices[hash(seed) % choices.length];
}

const withProgress = (history: QuestHistory, period: Period) => (template: QuestTemplate): Quest => ({
  ...template,
  ...measure(history[template.metric], template.target, period),
});

/** The three quests of a local date, easiest first. */
export function dailyQuests(history: QuestHistory, date: string): Quest[] {
  const period = { from: date, to: date };
  const picked: QuestTemplate[] = [];
  DAILY_TIERS.forEach((tier, index) => picked.push(pick(tier, picked, history, period, `${date}/${index}`)));
  return picked.map(withProgress(history, period));
}

/** The quests of the Monday-to-Sunday week `date` is in. */
export function weeklyQuests(history: QuestHistory, date: string): Quest[] {
  const monday = addDays(date, -weekdayOf(date));
  const period = { from: monday, to: addDays(monday, 6) };
  const picked: QuestTemplate[] = [];
  for (let index = 0; index < WEEKLY_COUNT; index += 1) {
    picked.push(pick(WEEKLY_QUESTS, picked, history, period, `${monday}/${index}`));
  }
  return picked.map(withProgress(history, period));
}

/** The best run of days with a session, and the first day a run reached `target`. */
function measureStreak(sessionDates: readonly string[], target: number) {
  const dates = new Set(sessionDates);
  let run = 0;
  let previous = '';
  let completedOn: string | null = null;
  for (const date of [...dates].sort()) {
    run = previous !== '' && addDays(previous, 1) === date ? run + 1 : 1;
    previous = date;
    if (run === target) {
      completedOn = date;
      break;
    }
  }
  // `best` does not depend on today, which is only needed to be a date.
  const best = previous === '' ? 0 : streaks(dates, previous).best;
  return { progress: Math.min(best, target), completedOn };
}

/** Every achievement over all history, in the catalog's order. */
export function achievements(history: QuestHistory): Achievement[] {
  const always = { from: '0000-00-00', to: '9999-99-99' };
  return ACHIEVEMENTS.map((template) => ({
    ...template,
    ...(template.metric === 'streak'
      ? measureStreak(history.facts.sessionDates, template.target)
      : measure(history[template.metric], template.target, always)),
  }));
}
