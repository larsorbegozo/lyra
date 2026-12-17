import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { saveDeckImage } from '@/data/deck-images';
import { createCard, loadCard, MAX_TEXT_LENGTH, setDeleted, updateCard } from '@/data/deck-repository';
import type { Card, CardFields } from '@/data/deck-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { TextField } from '@/ui/text-field';
import { ThemedText } from '@/ui/themed-text';

import { EditingPage } from './decks-page';
import { DeleteButton } from './delete-button';
import { PictureField } from './picture-field';
import type { PictureDraft } from './picture-field';
import { useChange } from './use-change';

const orNull = (text: string): string | null => text.trim() || null;

function CardForm({ deckId, card }: { deckId: string; card: Card | null }) {
  const { t } = useTranslation();
  const { change, failed } = useChange();
  const [term, setTerm] = useState(card?.term ?? '');
  const [translations, setTranslations] = useState(card?.translations.join('; ') ?? '');
  const [hint, setHint] = useState(card?.hint ?? '');
  const [example, setExample] = useState(card?.example ?? '');
  const [exampleTranslation, setExampleTranslation] = useState(card?.exampleTranslation ?? '');
  const [picture, setPicture] = useState<PictureDraft>(card?.imageId ? { kind: 'stored', id: card.imageId } : null);
  const [tried, setTried] = useState(false);
  const [full, setFull] = useState(false);

  const answers = translations.split(';').map((answer) => answer.trim()).filter(Boolean);
  const orphanTranslation = orNull(example) === null && orNull(exampleTranslation) !== null;

  const save = () => {
    setTried(true);
    setFull(false);
    if (term.trim() === '' || answers.length === 0 || orphanTranslation) return;
    const fields: Omit<CardFields, 'imageId'> = {
      term: term.trim(),
      translations: answers,
      hint: orNull(hint),
      example: orNull(example),
      exampleTranslation: orNull(exampleTranslation),
    };
    void change(async (db) => {
      const now = new Date();
      const imageId = picture === null ? null : picture.kind === 'stored' ? picture.id : await saveDeckImage(db, picture.jpeg, now);
      if (card === null) {
        if (!(await createCard(db, deckId, { ...fields, imageId }, now))) return setFull(true);
      } else await updateCard(db, card.id, { ...fields, imageId }, now);
      router.back();
    });
  };

  return (
    <>
      <TextField label={t('decks.card.term')} value={term} onChangeText={setTerm} maxLength={MAX_TEXT_LENGTH} error={tried && term.trim() === '' ? t('decks.card.termMissing') : undefined} />
      <TextField label={t('decks.card.translations')} value={translations} onChangeText={setTranslations} maxLength={MAX_TEXT_LENGTH} error={tried && answers.length === 0 ? t('decks.card.translationsMissing') : undefined} />
      <ThemedText variant="caption" color="textMuted">
        {t('decks.card.translationsHelp')}
      </ThemedText>
      <TextField label={t('decks.card.hint')} value={hint} onChangeText={setHint} maxLength={MAX_TEXT_LENGTH} />
      <TextField label={t('decks.card.example')} value={example} onChangeText={setExample} maxLength={MAX_TEXT_LENGTH} />
      <TextField label={t('decks.card.exampleTranslation')} value={exampleTranslation} onChangeText={setExampleTranslation} maxLength={MAX_TEXT_LENGTH} error={tried && orphanTranslation ? t('decks.card.exampleMissing') : undefined} />
      <PictureField value={picture} onChange={setPicture} />
      {full && <ThemedText variant="body">{t('decks.card.deckFull')}</ThemedText>}
      {failed && <ThemedText variant="body">{t('decks.failed')}</ThemedText>}
      <Button variant="primary" label={t('decks.save')} onPress={save} />
      {card !== null && (
        <DeleteButton
          label={t('decks.card.delete')}
          onDelete={() =>
            void change(async (db) => {
              await setDeleted(db, 'deck_cards', card.id, true, new Date());
              router.back();
            })
          }
        />
      )}
    </>
  );
}

/** Adds a card to the deck named by `deck`, or changes the card named by `id`. */
export function CardFormScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { deck, id } = useLocalSearchParams<{ deck: string; id?: string }>();
  const load = useCallback(async () => ({ card: id === undefined ? null : await loadCard(db, id) }), [db, id]);
  const loaded = useFocusLoad(load, 'The card');
  return (
    <EditingPage title={t(id === undefined ? 'decks.card.newTitle' : 'decks.card.editTitle')}>
      {loaded.status === 'failed' && <ThemedText variant="body">{t('decks.loadFailed')}</ThemedText>}
      {loaded.status === 'ready' && (id === undefined || loaded.data.card !== null) && <CardForm deckId={deck} card={loaded.data.card} />}
    </EditingPage>
  );
}
