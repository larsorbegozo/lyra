import { useCallback } from 'react';

import { achievements, questHistory } from '@/core/quests';
import type { Achievement } from '@/core/quests';
import { loadQuestFacts } from '@/data/quest-facts';
import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { QUEST_GAMES } from './quest-games';
import { sharedScheduler } from './shared-scheduler';

/** Every achievement, in the catalog's order. */
export function useAchievements(db: SqlDatabase): Loaded<Achievement[]> {
  const load = useCallback(async () => {
    const [scheduler, facts] = await Promise.all([sharedScheduler(), loadQuestFacts(db, QUEST_GAMES)]);
    return achievements(questHistory(scheduler, facts));
  }, [db]);
  return useFocusLoad(load, 'The achievements');
}
