import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  createDeck,
  DEFAULT_NEW_PER_DAY,
  loadDeck,
  MAX_NAME_LENGTH,
  MAX_NEW_PER_DAY,
  setDeleted,
  updateDeck,
} from '@/data/deck-repository';
import type { Deck } from '@/data/deck-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { hasLanguageTitle } from '@/i18n/language-name';
import { fallbackLanguage, resources } from '@/i18n/resources';
import { Button } from '@/ui/button';
import { ChoiceList } from '@/ui/choice-list';
import { TextField } from '@/ui/text-field';
import { ThemedText } from '@/ui/themed-text';

import { EditingPage } from './decks-page';
import { DeleteButton } from './delete-button';
import { useChange } from './use-change';

const LANGUAGES = Object.keys(resources[fallbackLanguage].common.languageTitles).filter(hasLanguageTitle);

type Language = (typeof LANGUAGES)[number];

function LanguageField({ label, value, onChange }: { label: string; value: Language | null; onChange: (code: Language) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <ThemedText variant="heading" accessibilityRole="header">
        {label}
      </ThemedText>
      <ChoiceList
        accessibilityLabel={label}
        value={value}
        onChange={onChange}
        options={LANGUAGES.map((code) => ({ value: code, label: t(`languageTitles.${code}`) }))}
      />
    </>
  );
}

function DeckForm({ deck }: { deck: Deck | null }) {
  const { t } = useTranslation();
  const { change, failed } = useChange();
  const [name, setName] = useState(deck?.name ?? '');
  const [perDay, setPerDay] = useState(String(deck?.newPerDay ?? DEFAULT_NEW_PER_DAY));
  const [target, setTarget] = useState<Language | null>(null);
  const [learner, setLearner] = useState<Language | null>(null);
  const [tried, setTried] = useState(false);

  const newPerDay = /^\d+$/.test(perDay) && Number(perDay) <= MAX_NEW_PER_DAY ? Number(perDay) : null;
  const cleanName = name.trim();
  const languagesMissing = deck === null && (target === null || learner === null);

  const save = () => {
    setTried(true);
    if (cleanName === '' || newPerDay === null || languagesMissing) return;
    void change(async (db) => {
      if (deck === null) {
        if (target === null || learner === null) return;
        const id = await createDeck(db, { name: cleanName, newPerDay, targetLanguage: target, learnerLanguage: learner }, new Date());
        router.replace({ pathname: '/decks/deck', params: { id } });
      } else {
        await updateDeck(db, deck.id, { name: cleanName, newPerDay }, new Date());
        router.back();
      }
    });
  };

  return (
    <>
      <TextField
        label={t('decks.form.name')}
        value={name}
        onChangeText={setName}
        maxLength={MAX_NAME_LENGTH}
        error={tried && cleanName === '' ? t('decks.form.nameMissing') : undefined}
      />
      {deck === null && (
        <>
          <LanguageField label={t('decks.form.target')} value={target} onChange={setTarget} />
          <LanguageField label={t('decks.form.learner')} value={learner} onChange={setLearner} />
          {tried && languagesMissing && (
            <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite">
              {t('decks.form.languagesMissing')}
            </ThemedText>
          )}
        </>
      )}
      <TextField
        label={t('decks.form.newPerDay')}
        value={perDay}
        onChangeText={setPerDay}
        inputMode="numeric"
        maxLength={3}
        error={tried && newPerDay === null ? t('decks.form.newPerDayInvalid') : undefined}
      />
      {failed && <ThemedText variant="body">{t('decks.failed')}</ThemedText>}
      <Button variant="primary" label={t(deck === null ? 'decks.create' : 'decks.save')} onPress={save} />
      {deck !== null && (
        <DeleteButton
          label={t('decks.deleteDeck')}
          onDelete={() =>
            void change(async (db) => {
              await setDeleted(db, 'decks', deck.id, true, new Date());
              router.dismissTo('/decks');
            })
          }
        />
      )}
    </>
  );
}

/** Makes a deck, or changes the one named by `id`. */
export function DeckFormScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const load = useCallback(async () => ({ deck: id === undefined ? null : await loadDeck(db, id) }), [db, id]);
  const loaded = useFocusLoad(load, 'The deck');
  return (
    <EditingPage title={t(id === undefined ? 'decks.form.newTitle' : 'decks.editDeck')}>
      {loaded.status === 'failed' && <ThemedText variant="body">{t('decks.loadFailed')}</ThemedText>}
      {loaded.status === 'ready' && (id === undefined || loaded.data.deck !== null) && <DeckForm deck={loaded.data.deck} />}
    </EditingPage>
  );
}
