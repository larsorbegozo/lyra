import type { Quest } from '@/core/quests';
import { addDays, weekdayOf } from '@/core/time/local-date';

// What Misiones remembers of its quests between visits, for its motion (docs/ARCHITECTURE.md, Misiones). A quest is
// known by its period's first day as well as its id, so another day's or week's reads as never seen.

export interface ShownQuest {
  quest: Quest;
  /** Stable for the quest in its day or week. */
  key: string;
}

const keyed = (period: string, quests: readonly Quest[]): ShownQuest[] =>
  quests.map((quest) => ({ quest, key: `${period}/${quest.id}` }));

/** The quests of a local date and of its week, each with its key. */
export const shownQuests = (date: string, daily: readonly Quest[], weekly: readonly Quest[]) => ({
  daily: keyed(date, daily),
  weekly: keyed(addDays(date, -weekdayOf(date)), weekly),
});

/** What to remember once these have been shown. */
export const progressOf = (shown: readonly ShownQuest[]): Record<string, number> =>
  Object.fromEntries(shown.map(({ key, quest }) => [key, quest.progress]));
