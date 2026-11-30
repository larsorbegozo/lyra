import { router } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { loadTaughtWords } from '@/data/session-candidates';
import { loadRunChoice } from '@/data/settings-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Tile } from '@/ui/tile';

import { clockOf, formatOf, MIN_RUN_WORDS, RUN_FORMATS } from './formats';
import { loadRecords, loadRunWords, runCategory } from './run-data';

/**
 * Home's way into Contrarreloj (design/DESIGN.md §14): a tile showing the record of the clock and format played last.
 * Left out until a word is taught, and muted until enough are.
 */
export function ContrarrelojTile({ invite }: { invite: boolean }) {
  const { t, i18n } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(async () => {
    const now = new Date();
    const taught = (await loadTaughtWords(db, now, null)).length;
    if (taught < MIN_RUN_WORDS) return { taught, record: null };
    const [words, last] = await Promise.all([loadRunWords(db, now), loadRunChoice(db)]);
    // Taught words of another pack can leave this one short of a run: there is no record to show then.
    if (words === null) return { taught, record: null };
    const category = runCategory(clockOf(last.clock), RUN_FORMATS[formatOf(last.format).id], words);
    const [record = null] = await loadRecords(db, [category]);
    return { taught, record };
  }, [db]);
  const loaded = useFocusLoad(load, 'The Contrarreloj tile');
  if (loaded.status !== 'ready' || loaded.data.taught === 0) return null;
  const { taught, record } = loaded.data;
  const locked = taught < MIN_RUN_WORDS;
  const line = locked
    ? t('contrarreloj.locked', { total: MIN_RUN_WORDS })
    : record === null
      ? t('contrarreloj.pitch')
      : t('contrarreloj.record', { score: new Intl.NumberFormat(i18n.language).format(record) });

  return (
    <Tile
      title={t('contrarreloj.title')}
      line={line}
      tone={locked ? 'muted' : invite ? 'invite' : 'plain'}
      onPress={() => router.push('/contrarreloj')}
    />
  );
}
