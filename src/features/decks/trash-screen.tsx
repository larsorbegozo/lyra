import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { listTrash, setDeleted } from '@/data/deck-repository';
import { useReloadableFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { ThemedText } from '@/ui/themed-text';

import { EditingPage } from './decks-page';
import { useChange } from './use-change';

/** What was deleted in the last 30 days, each row with its way back. */
export function TrashScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { change, failed } = useChange();
  const load = useCallback(() => listTrash(db, new Date()), [db]);
  const [trash, reload] = useReloadableFocusLoad(load, 'The trash');
  return (
    <EditingPage title={t('decks.trash.title')}>
      <ThemedText variant="body" color="textMuted">
        {t(trash.status === 'ready' && trash.data.length === 0 ? 'decks.trash.empty' : 'decks.trash.intro')}
      </ThemedText>
      {trash.status === 'failed' && <ThemedText variant="body">{t('decks.loadFailed')}</ThemedText>}
      {failed && <ThemedText variant="body">{t('decks.failed')}</ThemedText>}
      {trash.status === 'ready' && trash.data.length > 0 && (
        <RowGroup>
          {trash.data.map((item) => (
            <SettingRow
              key={item.id}
              title={item.name}
              note={t(item.table === 'decks' ? 'decks.trash.restoreDeck' : 'decks.trash.restoreCard')}
              onPress={() => void change((db) => setDeleted(db, item.table, item.id, false, new Date())).then(reload)}
            />
          ))}
        </RowGroup>
      )}
    </EditingPage>
  );
}
