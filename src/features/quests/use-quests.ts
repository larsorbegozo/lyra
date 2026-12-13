import { useCallback, useEffect, useRef } from 'react';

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
import { sharedScheduler } from './shared-scheduler';

export interface Quests {
  /** The local date these are for. */
  date: string;
  daily: ShownQuest[];
  weekly: ShownQuest[];
  /** In the catalog's order. */
  achievements: Achievement[];
}

/**
 * Everything the Misiones screen shows, worked out from storage again each time it comes into focus. The week's quests
 * count as seen only once their tab has been opened (`weeklyShown`).
 */
export function useQuests(db: SqlDatabase, weeklyShown: boolean): Loaded<Quests> {
  // What was remembered when the tab was first opened. Read once: after that, what is on screen is what was seen.
  const seenAtOpen = useRef<Record<string, number>>(undefined);
  const load = useCallback(async () => {
    const [scheduler, facts] = await Promise.all([sharedScheduler(), loadQuestFacts(db, QUEST_GAMES)]);
    seenAtOpen.current ??= await loadQuestsSeen(db);
    const history = questHistory(scheduler, facts);
    const today = localDateOf(new Date());
    return {
      date: today,
      ...shownQuests(today, dailyQuests(history, today), weeklyQuests(history, today), seenAtOpen.current),
      achievements: achievements(history),
    };
  }, [db]);
  const loaded = useFocusLoad(load, 'The quests');
  const shown = loaded.status === 'ready' ? loaded.data : null;
  useEffect(() => {
    if (shown === null) return;
    // Only the motion depends on it, so a failure is not the learner's to see.
    const weekly = progressOf(shown.weekly);
    if (!weeklyShown) for (const { key, seen } of shown.weekly) weekly[key] = seen;
    saveQuestsSeen(db, { ...progressOf(shown.daily), ...weekly }, new Date()).catch((error: unknown) => {
      console.error('What Misiones showed could not be saved.', error);
    });
  }, [db, shown, weeklyShown]);
  return loaded;
}
