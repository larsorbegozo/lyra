import { router } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { countByState } from '@/core/stats';
import { loadTaughtWords } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { CornerButton } from '@/ui/corner-button';

interface RepasoWords {
  taught: number;
  weak: number;
}

/** What the Repaso button counts, read each time Inicio comes into focus. */
export function useRepasoWords(db: SqlDatabase): Loaded<RepasoWords> {
  const load = useCallback(async () => {
    const taught = await loadTaughtWords(db, new Date(), null);
    // Counted as Estadísticas counts its states, so the two never disagree.
    const states = countByState(
      taught.map(({ wordId }) => wordId),
      new Map(taught.map(({ wordId, card }) => [wordId, card])),
    );
    return { taught: taught.length, weak: states.learning };
  }, [db]);
  return useFocusLoad(load, 'The Repaso button');
}

/**
 * Inicio's way into a Repaso of every taught word (design/DESIGN.md §14). It counts the weak words, those Aprendiendo.
 * Left out until a word is taught.
 */
export function RepasoButton({ loaded }: { loaded: Loaded<RepasoWords> }) {
  const { t } = useTranslation();
  if (loaded.status !== 'ready' || loaded.data.taught === 0) return null;
  const { weak } = loaded.data;

  return (
    <CornerButton
      icon="repeat"
      label={t('repaso.row')}
      hint={weak > 0 ? t('repaso.weakShort', { count: weak }) : t('repaso.anytime')}
      onPress={() => router.push('/repaso')}
    />
  );
}
