import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { MIN_CARDS_TO_STUDY, deckCandidates } from '@/data/deck-study';
import type { DeckStudy } from '@/data/deck-study';
import { Button } from '@/ui/button';
import { ThemedText } from '@/ui/themed-text';

/** What there is to study in a deck today and the way in, or why there is nothing yet. */
export function DeckStudyActions({ deckId, study }: { deckId: string; study: DeckStudy }) {
  const { t } = useTranslation();
  const missing = MIN_CARDS_TO_STUDY - study.words.length;
  if (missing > 0) {
    return (
      <ThemedText variant="body" color="textMuted">
        {t('decks.study.needCards', { count: missing })}
      </ThemedText>
    );
  }
  const { dueWordIds, newWords } = deckCandidates(study, new Date());
  if (dueWordIds.length + newWords.length === 0) {
    return (
      <ThemedText variant="body" color="textMuted">
        {t('decks.study.doneToday')}
      </ThemedText>
    );
  }
  return (
    <>
      <ThemedText variant="body" color="textMuted">
        {[
          ...(dueWordIds.length > 0 ? [t('decks.study.due', { count: dueWordIds.length })] : []),
          ...(newWords.length > 0 ? [t('decks.study.new', { count: newWords.length })] : []),
        ].join(' · ')}
      </ThemedText>
      <Button variant="primary" label={t('decks.study.start')} onPress={() => router.push({ pathname: '/decks/study', params: { id: deckId } })} />
    </>
  );
}
