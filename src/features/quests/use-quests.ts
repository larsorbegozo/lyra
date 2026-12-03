import { useCallback, useEffect, useRef } from 'react';

import { createScheduler } from '@/core/learning';
import { achievements, dailyQuests, questHistory, weeklyQuests } from '@/core/quests';
import type { Achievement } from '@/core/quests';
import { localDateOf } from '@/core/time/local-date';
import { loadQuestFacts } from '@/data/quest-facts';
import { loadQuestsSeen, saveQuestsSeen } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { QUEST_GAMES } from './quest-games';
import { progressOf, shownQuests } from './quests-seen';
import type { ShownQuest } from './quests-seen';

export interface Quests {
  /** The local date these are for. */
  date: string;
  daily: ShownQuest[];
  weekly: ShownQuest[];
  /** What the tab showed before it was first opened in this run of the app: where its motion starts from. */
  seen: Record<string, number>;
  /** Earned first, newest first; the rest in the catalog's order. */
  achievements: Achievement[];
}

/** Everything the Misiones screen shows, worked out from storage again each time it comes into focus. */
export function useQuests(db: SqlDatabase): Loaded<Quests> {
  // Read once: after that, what is on screen is what was seen.
  const seenAtOpen = useRef<Record<string, number>>(undefined);
  const load = useCallback(async () => {
    const [scheduler, facts] = await Promise.all([createScheduler(), loadQuestFacts(db, QUEST_GAMES)]);
    seenAtOpen.current ??= await loadQuestsSeen(db);
    const history = questHistory(scheduler, facts);
    const today = localDateOf(new Date());
    return {
      date: today,
      ...shownQuests(today, dailyQuests(history, today), weeklyQuests(history, today)),
      seen: seenAtOpen.current,
      // Unearned have no date, which sorts after every date; the sort is stable.
      achievements: achievements(history).sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? '')),
    };
  }, [db]);
  const loaded = useFocusLoad(load, 'The quests');
  const shown = loaded.status === 'ready' ? loaded.data : null;
  useEffect(() => {
    if (shown === null) return;
    // Only the motion depends on it, so a failure is not the learner's to see.
    saveQuestsSeen(db, progressOf([...shown.daily, ...shown.weekly]), new Date()).catch((error: unknown) => {
      console.error('What Misiones showed could not be saved.', error);
    });
  }, [db, shown]);
  return loaded;
}
