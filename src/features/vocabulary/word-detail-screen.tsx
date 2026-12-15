import { router } from 'expo-router';
import { use } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import Animated, { Keyframe } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isDue, wordState } from '@/core/learning';
import type { ReviewEvent, WordState } from '@/core/learning';
import { useWordClips } from '@/features/audio/use-word-clips';
import { useDatabase } from '@/features/startup/database-provider';
import { ArrivalWait } from '@/ui/arrive';
import { CloseButton } from '@/ui/close-button';
import { NightScreen } from '@/ui/night-screen';
import { StateBadge } from '@/ui/state-badge';
import { duration, screenGutter, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import completeIcon from '../../../assets/words/group/complete.png';
import familiarIcon from '../../../assets/words/group/familiar.png';
import learningIcon from '../../../assets/words/group/learning.png';
import bookIcon from '../../../assets/words/detail/book.png';
import noIcon from '../../../assets/words/detail/no.png';
import yesIcon from '../../../assets/words/detail/yes.png';
import { exerciseNameKey } from './exercise-names';
import { formatDay, parseLocalDate } from './format-date';
import { WordFace } from './word-face';
import { useWordDetail } from './use-word-detail';
import type { WordDetail } from './use-word-detail';

/** A Nueva word has no pixel star: it keeps the badge's outline icon. */
const stateLooks = {
  learning: { icon: learningIcon, color: 'primaryText' },
  familiar: { icon: familiarIcon, color: 'familiarText' },
  mastered: { icon: completeIcon, color: 'starText' },
} as const;

/** How many of the history's marks pop as the screen opens. */
const POPPING_MARKS = 3;

/** A pixel icon that grows once and settles back. Reanimated leaves it still with reduce motion. */
function Pop({ source, side, delay }: { source: ImageSourcePropType; side: number; delay: number | null }) {
  const wait = use(ArrivalWait);
  const entering =
    delay === null
      ? undefined
      : new Keyframe({
          0: { transform: [{ scale: 1 }] },
          40: { transform: [{ scale: 1.16 }] },
          100: { transform: [{ scale: 1 }] },
        })
          .duration(duration.slow)
          .delay(wait + delay);
  return <Animated.Image entering={entering} source={source} resizeMode="contain" style={{ width: side, height: side }} />;
}

/** When the word is next due, in words. Judged at the moment the word was read. */
function nextReviewText(detail: WordDetail, t: TFunction, language: string): string {
  const { card, loadedAt } = detail;
  if (card === null) return t('wordDetail.neverStudied');
  if (isDue(card, loadedAt)) return t('wordDetail.dueNow');
  return t('wordDetail.dueOn', { date: formatDay(language, new Date(card.dueAt)) });
}

function State({ state }: { state: WordState }) {
  const { t } = useTranslation();
  if (state === 'new') return <StateBadge state={state} />;
  const look = stateLooks[state];
  return (
    <View style={styles.inline}>
      <Pop source={look.icon} side={size.iconMd} delay={duration.fast} />
      <ThemedText variant="bodyStrong" color={look.color}>
        {t(`wordState.${state}`)}
      </ThemedText>
    </View>
  );
}

function HistoryRow({ event, index }: { event: ReviewEvent; index: number }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const nameKey = exerciseNameKey(event.exerciseType);
  return (
    <View style={[styles.historyRow, index > 0 && [styles.divider, { borderTopColor: colors.border }]]}>
      <View style={styles.historyText}>
        <ThemedText variant="bodyStrong">{formatDay(i18n.language, parseLocalDate(event.localDate))}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {nameKey === null ? event.exerciseType : t(nameKey)}
        </ThemedText>
      </View>
      {/* The result is an icon and a word, never color alone (design/DESIGN.md §1). */}
      <View style={styles.inline}>
        <Pop
          source={event.correct ? yesIcon : noIcon}
          side={size.iconSm}
          delay={index < POPPING_MARKS ? duration.slow + index * duration.fast : null}
        />
        <ThemedText variant="body">{event.correct ? t('wordDetail.right') : t('wordDetail.wrong')}</ThemedText>
      </View>
    </View>
  );
}

function WordPage({ wordId }: { wordId: string }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const loaded = useWordDetail(db, wordId);
  const clips = useWordClips();
  const detail = loaded.status === 'ready' ? loaded.data : null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Image source={bookIcon} style={styles.book} />
        <ThemedText variant="title" accessibilityRole="header" style={styles.title}>
          {t('wordDetail.title')}
        </ThemedText>
        <CloseButton label={t('words.backToList')} onPress={() => router.back()} style={styles.close} />
      </View>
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
            <WordFace
              key={detail.word.id}
              word={detail.word}
              clip={(path) => clips.clipFor(detail.word.packId, path)}
            />
            <View style={styles.state}>
              <State state={wordState(detail.card)} />
              <ThemedText variant="body" color="textMuted" style={styles.shrink}>
                {nextReviewText(detail, t, i18n.language)}
              </ThemedText>
            </View>
            <View style={styles.history}>
              <ThemedText variant="heading" accessibilityRole="header">
                {t('wordDetail.history')}
              </ThemedText>
              <View style={[styles.panel, theme.raised?.panel, { borderRadius: theme.radius.xl }]}>
                {detail.history.length === 0 ? (
                  <ThemedText variant="body" color="textMuted" style={styles.empty}>
                    {t('wordDetail.noHistory')}
                  </ThemedText>
                ) : (
                  detail.history.map((event, index) => <HistoryRow key={event.id} event={event} index={index} />)
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** One word (design/DESIGN.md §14, Word page). */
export function WordDetailScreen({ wordId }: { wordId: string }) {
  return (
    <NightScreen seed="word" look="game">
      <WordPage wordId={wordId} />
    </NightScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // The title stays in the middle: the close button's width is kept free on both sides of it.
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s3, minHeight: size.touchMin, paddingHorizontal: size.touchMin + space.s2 },
  book: { width: 44, height: 40 },
  title: { flexShrink: 1 },
  close: { position: 'absolute', right: space.s2 },
  content: { gap: space.s6, paddingHorizontal: screenGutter, paddingTop: space.s5 },
  state: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.s2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  shrink: { flexShrink: 1 },
  history: { gap: space.s3 },
  panel: { paddingHorizontal: space.s4 },
  empty: { paddingVertical: space.s4 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: space.s3, minHeight: size.listRowMin, paddingVertical: space.s2 },
  historyText: { flex: 1 },
  divider: { borderTopWidth: 1 },
});
