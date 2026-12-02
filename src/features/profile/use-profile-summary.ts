import { useCallback } from 'react';

import { countByState, streaks } from '@/core/stats';
import { localDateOf } from '@/core/time/local-date';
import { listCards, loadFirstAnswerDate } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listStudyDates } from '@/data/study-session-repository';
import { listAllWords } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { loadKeyList } from '@/features/groups/key-list';
import { loadCurrentLanguage } from '@/features/languages/language-menu';

/** What the top of Perfil says about the learner (design/DESIGN.md §14 Profile). All derived, none stored. */
export interface ProfileSummary {
  streakDays: number;
  /** Words at Familiar or Dominada. */
  knownWords: number;
  keys: number;
  /** BCP 47 code of the language being learned, or null before a pack is installed. */
  targetLanguage: string | null;
  /** The local date of the first answer, or null before there is one. */
  since: string | null;
}

/** The numbers and lines at the top of Perfil, read again each time it comes into focus. */
export function useProfileSummary(db: SqlDatabase): Loaded<ProfileSummary> {
  const load = useCallback(async () => {
    const [dates, cards, words, keyList, language, since] = await Promise.all([
      listStudyDates(db),
      listCards(db),
      listAllWords(db),
      loadKeyList(db),
      loadCurrentLanguage(db),
      loadFirstAnswerDate(db),
    ]);
    const states = countByState(
      words.map((word) => word.id),
      cards,
    );
    return {
      streakDays: streaks(dates, localDateOf(new Date())).current,
      knownWords: states.familiar + states.mastered,
      keys: keyList.keys,
      targetLanguage: language?.targetLanguage ?? null,
      since,
    };
  }, [db]);
  return useFocusLoad(load, 'The profile summary');
}
