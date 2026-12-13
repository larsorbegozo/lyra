import type { Quest } from '@/core/quests';
import { addDays, weekdayOf } from '@/core/time/local-date';

// What Misiones remembers of its quests between visits, for its motion (docs/ARCHITECTURE.md, Misiones). A quest is
// known by its period's first day as well as its id, so another day's or week's reads as never seen.

export interface ShownQuest {
  quest: Quest;
  /** Stable for the quest in its day or week. */
  key: string;
  /** Its progress the last time the tab showed it, 0 if never: where its motion starts from. */
  seen: number;
}

const keyed = (period: string, quests: readonly Quest[], remembered: Record<string, number>): ShownQuest[] =>
  quests.map((quest) => {
    const key = `${period}/${quest.id}`;
    return { quest, key, seen: remembered[key] ?? 0 };
  });

/** The quests of a local date and of its week, each with its key and what was remembered of it. */
export const shownQuests = (
  date: string,
  daily: readonly Quest[],
  weekly: readonly Quest[],
  remembered: Record<string, number>,
) => ({
  daily: keyed(date, daily, remembered),
  weekly: keyed(addDays(date, -weekdayOf(date)), weekly, remembered),
});

/** What to remember once these have been shown. */
export const progressOf = (shown: readonly ShownQuest[]): Record<string, number> =>
  Object.fromEntries(shown.map(({ key, quest }) => [key, quest.progress]));

/** As `progressOf`, but the week's quests keep what was remembered until their tab has been shown. */
export const toRemember = (daily: readonly ShownQuest[], weekly: readonly ShownQuest[], weeklyShown: boolean) => ({
  ...progressOf(daily),
  ...(weeklyShown ? progressOf(weekly) : Object.fromEntries(weekly.map(({ key, seen }) => [key, seen]))),
});
