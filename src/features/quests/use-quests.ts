import { useCallback } from 'react';

import { createScheduler } from '@/core/learning';
import { achievements, dailyQuests, questHistory, weeklyQuests } from '@/core/quests';
import type { Achievement, Quest } from '@/core/quests';
import { localDateOf } from '@/core/time/local-date';
import { loadQuestFacts } from '@/data/quest-facts';
import { QUICK_CHECK_EXERCISE } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { GAMES } from '@/features/games/registry';

/** The games quests count: the quick check is a placed learner's test of a word, not a game they play. */
const QUEST_GAMES = GAMES.map((game) => game.exerciseType).filter((type) => type !== QUICK_CHECK_EXERCISE);

export interface Quests {
  daily: Quest[];
  weekly: Quest[];
  /** Earned first, newest first; the rest in the catalog's order. */
  achievements: Achievement[];
}

/** Everything the Misiones screen shows, worked out from storage again each time it comes into focus. */
export function useQuests(db: SqlDatabase): Loaded<Quests> {
  const load = useCallback(async () => {
    const [scheduler, facts] = await Promise.all([createScheduler(), loadQuestFacts(db, QUEST_GAMES)]);
    const history = questHistory(scheduler, facts);
    const today = localDateOf(new Date());
    return {
      daily: dailyQuests(history, today),
      weekly: weeklyQuests(history, today),
      // Unearned have no date, which sorts after every date; the sort is stable.
      achievements: achievements(history).sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? '')),
    };
  }, [db]);
  return useFocusLoad(load, 'The quests');
}
