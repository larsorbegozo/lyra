import { router } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { countByState } from '@/core/stats';
import { loadTaughtWords } from '@/data/session-candidates';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Tile } from '@/ui/tile';

/**
 * Home's way into a Repaso of every taught word (design/DESIGN.md §14, Home). It counts the weak words, those
 * Aprendiendo, and takes the screen's light when Aprender has nothing due. Left out until a word is taught.
 */
export function RepasoTile({ lit }: { lit: boolean }) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(async () => {
    const taught = await loadTaughtWords(db, new Date(), null);
    // Counted as Estadísticas counts its states, so the two never disagree.
    const states = countByState(
      taught.map(({ wordId }) => wordId),
      new Map(taught.map(({ wordId, card }) => [wordId, card])),
    );
    return { taught: taught.length, weak: states.learning };
  }, [db]);
  const loaded = useFocusLoad(load, 'The Repaso tile');
  if (loaded.status !== 'ready' || loaded.data.taught === 0) return null;
  const { weak } = loaded.data;

  return (
    <Tile
      title={t('repaso.row')}
      line={weak > 0 ? t('repaso.weakShort', { count: weak }) : t('repaso.anytime')}
      tone={lit ? 'lit' : 'plain'}
      onPress={() => router.push('/repaso')}
    />
  );
}
