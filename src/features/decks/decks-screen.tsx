import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { listDecks, setDeleted } from '@/data/deck-repository';
import type { Deck } from '@/data/deck-repository';
import { useReloadableFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { DecksPage } from './decks-page';
import { DeleteButton } from './delete-button';
import { useChange } from './use-change';

function Message({ state }: { state: 'signedOut' | 'locked' | 'empty' }) {
  const { t } = useTranslation();
  return (
    <>
      <ThemedText variant="title" accessibilityRole="header" style={styles.text}>
        {t(`decks.${state}.title`)}
      </ThemedText>
      <ThemedText variant="body" color="textMuted" style={styles.text}>
        {t(`decks.${state}.body`)}
      </ThemedText>
    </>
  );
}

function OpenDecks({ decks }: { decks: readonly Deck[] }) {
  const { t } = useTranslation();
  return (
    <>
      {decks.length === 0 ? (
        <Message state="empty" />
      ) : (
        <RowGroup>
          {decks.map((deck) => (
            <SettingRow
              key={deck.id}
              title={deck.name}
              note={t('decks.cards', { count: deck.cards })}
              onPress={() => router.push({ pathname: '/decks/deck', params: { id: deck.id } })}
              chevron
            />
          ))}
        </RowGroup>
      )}
      <Button variant="primary" label={t('decks.create')} onPress={() => router.push('/decks/deck-form')} />
      <Button variant="ghost" label={t('decks.trash.title')} onPress={() => router.push('/decks/trash')} />
    </>
  );
}

/** Without Premium the decks can't be opened, but they can always be deleted. */
function LockedDecks({ decks, onDeleted }: { decks: readonly Deck[]; onDeleted: () => void }) {
  const { t } = useTranslation();
  const { change, failed } = useChange();
  return (
    <>
      <Message state="locked" />
      {decks.map((deck) => (
        <DeleteButton
          key={deck.id}
          label={t('decks.deleteNamed', { name: deck.name })}
          onDelete={() => void change((db) => setDeleted(db, 'decks', deck.id, true, new Date())).then(onDeleted)}
        />
      ))}
      {failed && <ThemedText variant="body">{t('decks.failed')}</ThemedText>}
    </>
  );
}

/** Mis mazos (docs/ARCHITECTURE.md): the learner's decks, or why they are closed. */
export function DecksScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(() => listDecks(db), [db]);
  const [decks, reload] = useReloadableFocusLoad(load, 'The decks');
  return (
    <DecksPage title={t('decks.title')}>
      {(access) => {
        if (access === 'signedOut')
          return (
            <>
              <Message state="signedOut" />
              <Button variant="primary" label={t('decks.signedOut.action')} onPress={() => router.push('/account')} />
            </>
          );
        if (decks.status === 'loading') return null;
        if (decks.status === 'failed') return <ThemedText variant="body">{t('decks.loadFailed')}</ThemedText>;
        return access === 'open' ? <OpenDecks decks={decks.data} /> : <LockedDecks decks={decks.data} onDeleted={() => void reload()} />;
      }}
    </DecksPage>
  );
}

const styles = StyleSheet.create({
  text: { textAlign: 'center', paddingTop: space.s2 },
});
