import { keyState } from '../keys';
import { wordState } from '../learning';
import { hash } from '../random';
import { addDays, localDateOf, weekdayOf } from '../time/local-date';

import { ACHIEVEMENTS, DAILY_TIERS, WEEKLY_COUNT, WEEKLY_QUESTS } from './catalog';
import type { AchievementTemplate, QuestTemplate } from './catalog';
import { firstAnsweredAt } from './history';
import type { Gain, QuestHistory } from './history';
import { compareText } from '../text/compare';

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
  const inPeriod = gains.filter(({ date }) => date >= from && date <= to).sort((a, b) => compareText(a.date, b.date));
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
    const state = keyState(groups, before, {
      learned,
      waiting: new Set<string>(),
      firstAnsweredAt: firstAnsweredAt(firstAnswers, groups, from),
    });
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

/** Every achievement over all history, in the catalog's order. */
export function achievements(history: QuestHistory): Achievement[] {
  const always = { from: '0000-00-00', to: '9999-99-99' };
  return ACHIEVEMENTS.map((template) => ({ ...template, ...measure(history[template.metric], template.target, always) }));
}

/** A quest that was completed, whether it was the day's or the week's, and how far it was when the session began. */
export type CompletedQuest = Quest & { period: 'daily' | 'weekly'; from: number };

export interface Completed {
  quests: CompletedQuest[];
  achievements: Achievement[];
}

/** What is done in `after` and was not in `before`: the quests of `date`'s day and week, and achievements. */
export function newlyCompleted(before: QuestHistory, after: QuestHistory, date: string): Completed {
  const done = (items: readonly QuestProgress[]) =>
    new Set(items.filter(({ completedOn }) => completedOn !== null).map(({ id }) => id));
  const added = <T extends QuestProgress>(of: (history: QuestHistory) => T[]): T[] => {
    const had = done(of(before));
    return of(after).filter(({ id, completedOn }) => completedOn !== null && !had.has(id));
  };
  const tagged = (period: CompletedQuest['period'], of: (history: QuestHistory) => Quest[]): CompletedQuest[] =>
    added(of).map((quest) => ({
      ...quest,
      period,
      from: of(before).find(({ id }) => id === quest.id)?.progress ?? 0,
    }));
  return {
    quests: [
      ...tagged('daily', (history) => dailyQuests(history, date)),
      ...tagged('weekly', (history) => weeklyQuests(history, date)),
    ],
    achievements: added(achievements),
  };
}
