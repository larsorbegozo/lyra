import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { audioSource } from '@/data/audio-source';
import type { StoredWord } from '@/data/word-repository';
import { useClipPlayer } from '@/features/audio/use-clip-player';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { GameCard } from '@/ui/game-card';
import { SessionHeader } from '@/ui/session-header';
import { duration, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useStudySession } from './use-study-session';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/**
 * An Aprender session (design/DESIGN.md §14). `useStudySession` runs it; this screen renders each phase. Every answer
 * is saved as it is given, so closing never loses one and needs no confirmation.
 */
export function StudySessionScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const clips = useClipPlayer();
  const study = useStudySession(db);
  const { phase } = study;

  const clip = (word: StoredWord, path: string | null) => {
    const source = audioSource(word.packId, path);
    return source === null ? null : { onPlay: () => clips.play(source), playing: clips.isPlaying(source) };
  };
  const close = () => router.back();

  // A new word's recording plays once, by itself, when its card appears (design/DESIGN.md §7). Everything else plays
  // only when the learner taps a speaker.
  const introCard = phase.kind === 'intro' ? phase.card : null;
  const { play } = clips;
  useEffect(() => {
    const source = introCard === null ? null : audioSource(introCard.packId, introCard.audio);
    if (source !== null) play(source);
  }, [introCard, play]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      {(phase.kind === 'intro' || phase.kind === 'play') && (
        <SessionHeader done={study.progress.done} total={study.progress.total} onClose={close} />
      )}
      <ScrollView contentContainerStyle={styles.content}>
        {phase.kind === 'loading' && (
          <ThemedText variant="body" color="textMuted" style={styles.centerText}>
            {t('study.loading')}
          </ThemedText>
        )}

        {phase.kind === 'intro' && (
          <Animated.View key={phase.card.id} entering={enter} style={styles.stack}>
            <ThemedText variant="label" color="primaryText">
              {t('study.newWord')}
            </ThemedText>
            <GameCard
              key={phase.card.id}
              term={phase.card.term}
              translation={phase.card.translations.join(' / ')}
              hint={phase.card.hint}
              example={phase.card.example}
              exampleTranslation={phase.card.exampleTranslation}
              termAudio={clip(phase.card, phase.card.audio)}
              exampleAudio={clip(phase.card, phase.card.exampleAudio)}
              accent="primary"
            />
          </Animated.View>
        )}

        {phase.kind === 'play' && (
          <Animated.View key={phase.roundNumber} entering={enter} style={styles.round}>
            {phase.round.render({ onResult: study.onResult, onComplete: study.onRoundComplete })}
          </Animated.View>
        )}

        {phase.kind === 'results' && (
          <Animated.View entering={enter} style={styles.stack}>
            <ThemedText variant="display" accessibilityRole="header">
              {t('study.complete')}
            </ThemedText>
            <ThemedText variant="body">
              {t('study.firstTry', { correct: phase.correct, total: phase.total })}
            </ThemedText>
          </Animated.View>
        )}

        {phase.kind === 'empty' && (
          <View style={styles.stack}>
            <ThemedText variant="title" accessibilityRole="header">
              {t('study.emptyTitle')}
            </ThemedText>
            <ThemedText variant="body" color="textMuted">
              {t('study.empty')}
            </ThemedText>
          </View>
        )}

        {phase.kind === 'failed' && (
          <View style={styles.stack}>
            <ThemedText variant="title" accessibilityRole="header">
              {t('study.failedTitle')}
            </ThemedText>
            <ThemedText variant="body">{t('study.failed')}</ThemedText>
          </View>
        )}
      </ScrollView>

      {/* A game has no actions here: it brings its own, and its sheet pads the bottom inset itself. */}
      {phase.kind !== 'play' && phase.kind !== 'loading' && (
        <View style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}>
          {phase.kind === 'intro' && (
            <Button variant="primary" label={t('study.continue')} onPress={study.continueIntro} />
          )}
          {phase.kind === 'results' && (
            <>
              <Button variant="primary" label={t('study.done')} onPress={close} />
              <Button variant="secondary" label={t('study.more')} onPress={study.restart} />
            </>
          )}
          {(phase.kind === 'empty' || phase.kind === 'failed') && (
            <Button variant="primary" label={t('study.back')} onPress={close} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: screenGutter, paddingVertical: space.s6 },
  stack: { gap: space.s4 },
  // A game fills the screen, so one with a bottom sheet can keep it at the bottom.
  round: { flex: 1 },
  centerText: { textAlign: 'center' },
  actions: { gap: space.s3, paddingHorizontal: screenGutter },
});
