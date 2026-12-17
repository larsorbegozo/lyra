import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { createScheduler } from '@/core/learning';
import { listCards, loadDeck } from '@/data/deck-repository';
import { loadDeckStudy } from '@/data/deck-study';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { ThemedText } from '@/ui/themed-text';

import { DeckStudyActions } from './deck-study-actions';
import { EditingPage } from './decks-page';

// shortcut: cards are drawn 50 at a time inside the page's ScrollView, move to a FlatList if decks of hundreds feel slow.
const PAGE = 50;

/** One deck: its cards, and the way to add one or change the deck. */
export function DeckScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [shown, setShown] = useState(PAGE);
  const load = useCallback(
    async () => ({
      deck: await loadDeck(db, id),
      cards: await listCards(db, id),
      study: await loadDeckStudy(db, await createScheduler(), id),
    }),
    [db, id],
  );
  const loaded = useFocusLoad(load, 'The deck');

  if (loaded.status === 'ready' && loaded.data.deck === null) return <Redirect href="/decks" />;
  const deck = loaded.status === 'ready' ? loaded.data.deck : null;
  return (
    <EditingPage title={deck?.name ?? t('decks.title')}>
      {loaded.status === 'failed' && <ThemedText variant="body">{t('decks.loadFailed')}</ThemedText>}
      {loaded.status === 'ready' && (
        <>
          {loaded.data.study !== null && <DeckStudyActions deckId={id} study={loaded.data.study} />}
          {loaded.data.cards.length === 0 ? (
            <ThemedText variant="body" color="textMuted">
              {t('decks.noCards')}
            </ThemedText>
          ) : (
            <RowGroup>
              {loaded.data.cards.slice(0, shown).map((card) => (
                <SettingRow
                  key={card.id}
                  title={card.term}
                  note={card.translations.join(', ')}
                  onPress={() => router.push({ pathname: '/decks/card-form', params: { deck: id, id: card.id } })}
                  chevron
                />
              ))}
            </RowGroup>
          )}
          {loaded.data.cards.length > shown && (
            <Button variant="ghost" label={t('decks.more')} onPress={() => setShown(shown + PAGE)} />
          )}
          <Button variant="secondary" label={t('decks.addCard')} onPress={() => router.push({ pathname: '/decks/card-form', params: { deck: id } })} />
          <Button variant="secondary" label={t('decks.editDeck')} onPress={() => router.push({ pathname: '/decks/deck-form', params: { id } })} />
        </>
      )}
    </EditingPage>
  );
}
