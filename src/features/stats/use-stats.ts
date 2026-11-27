import { useCallback } from 'react';

import { accuracy, activityByDate, countByState, retention, streaks } from '@/core/stats';
import type { Share, Streaks } from '@/core/stats';
import type { WordState } from '@/core/learning';
import { localDateOf } from '@/core/time/local-date';
import { listCards, listReviewEvents } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listStudyDates } from '@/data/study-session-repository';
import { listAllWords } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

export interface Stats {
  /** The learner's local date when this was read. */
  today: string;
  words: Record<WordState, number>;
  totalWords: number;
  /** Answers recorded in all, for the empty state. */
  answers: number;
  accuracy: Share;
  retention: Share;
  streaks: Streaks;
  /** Answers per local date. */
  activity: Map<string, number>;
}

/** Everything the stats screen shows, derived from review events, cards and finished sessions, read again each time it comes into focus. */
export function useStats(db: SqlDatabase): Loaded<Stats> {
  const load = useCallback(async () => {
    const [events, cards, words, studyDates] = await Promise.all([
      listReviewEvents(db),
      listCards(db),
      listAllWords(db),
      listStudyDates(db),
    ]);
    const today = localDateOf(new Date());
    const activity = activityByDate(events);
    return {
      today,
      words: countByState(
        words.map((word) => word.id),
        cards,
      ),
      totalWords: words.length,
      answers: events.length,
      accuracy: accuracy(events),
      retention: retention(events),
      streaks: streaks(studyDates, today),
      activity,
    };
  }, [db]);
  return useFocusLoad(load, 'The stats');
}
