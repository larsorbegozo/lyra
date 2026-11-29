import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isDue, wordState } from '@/core/learning';
import type { ReviewEvent } from '@/core/learning';
import { useWordClips } from '@/features/audio/use-word-clips';
import { useDatabase } from '@/features/startup/database-provider';
import { GameCard } from '@/ui/game-card';
import { Icon } from '@/ui/icon';
import { ScreenHeader } from '@/ui/screen-header';
import { StateBadge } from '@/ui/state-badge';
import { screenGutter, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { exerciseNameKey } from './exercise-names';
import { formatDay, parseLocalDate } from './format-date';
import { otherTranslations, shownTerm, shownTranslation } from './word-text';
import { useWordDetail } from './use-word-detail';
import type { WordDetail } from './use-word-detail';

/** The line under the state: when the word is next due, in words. Judged at the moment the word was read. */
function nextReviewText(detail: WordDetail, t: TFunction, language: string): string {
  const { card, loadedAt } = detail;
  if (card === null) return t('wordDetail.neverStudied');
  if (isDue(card, loadedAt)) return t('wordDetail.dueNow');
  return t('wordDetail.dueOn', { date: formatDay(language, new Date(card.dueAt)) });
}

function HistoryRow({ event }: { event: ReviewEvent }) {
  const { t, i18n } = useTranslation();
  const { colors, size: sizes } = useTheme();
  const nameKey = exerciseNameKey(event.exerciseType);
  return (
    <View style={styles.historyRow}>
      <View style={styles.historyText}>
        <ThemedText variant="bodyStrong">{formatDay(i18n.language, parseLocalDate(event.localDate))}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {nameKey === null ? event.exerciseType : t(nameKey)}
        </ThemedText>
      </View>
      {/* The result is an icon and a word, never color alone (design/DESIGN.md §1). */}
      <View style={styles.result}>
        <Icon
          name={event.correct ? 'check' : 'close'}
          color={event.correct ? colors.correct : colors.wrong}
          size={sizes.iconSm}
        />
        <ThemedText variant="body">{event.correct ? t('wordDetail.right') : t('wordDetail.wrong')}</ThemedText>
      </View>
    </View>
  );
}

/**
 * One word (design/DESIGN.md §14, Learn): the word with its translation, audio and example, its state, when it is next
 * due and the history of its answers.
 */
export function WordDetailScreen({ wordId }: { wordId: string }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const loaded = useWordDetail(db, wordId);
  const clips = useWordClips();
  const detail = loaded.status === 'ready' ? loaded.data : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader closeLabel={t('words.backToList')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('words.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('words.failed')}</ThemedText>}
        {loaded.status === 'ready' && detail === null && (
          <ThemedText variant="body">{t('wordDetail.missing')}</ThemedText>
        )}
        {detail !== null && (
          <>
            <GameCard
              key={detail.word.id}
              term={shownTerm(detail.word)}
              translation={shownTranslation(detail.word)}
              otherTranslations={otherTranslations(detail.word)}
              hint={detail.word.hint}
              example={detail.word.example}
              exampleTranslation={detail.word.exampleTranslation}
              termAudio={clips.clipFor(detail.word.packId, detail.word.audio)}
              exampleAudio={clips.clipFor(detail.word.packId, detail.word.exampleAudio)}
              exampleSlowAudio={clips.clipFor(detail.word.packId, detail.word.exampleSlowAudio)}
              accent="primary"
            />
            <View style={styles.section}>
              <StateBadge state={wordState(detail.card)} />
              <ThemedText variant="body" color="textMuted">
                {nextReviewText(detail, t, i18n.language)}
              </ThemedText>
            </View>
            <View style={styles.section}>
              <ThemedText variant="heading" accessibilityRole="header">
                {t('wordDetail.history')}
              </ThemedText>
              {detail.history.length === 0 ? (
                <ThemedText variant="body" color="textMuted">
                  {t('wordDetail.noHistory')}
                </ThemedText>
              ) : (
                detail.history.map((event) => <HistoryRow key={event.id} event={event} />)
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s6, paddingHorizontal: screenGutter, paddingTop: space.s2 },
  section: { gap: space.s3 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: space.s3, minHeight: size.touchMin },
  historyText: { flex: 1 },
  result: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
});
