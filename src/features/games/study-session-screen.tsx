import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { audioSource } from '@/data/audio-source';
import type { StoredWord } from '@/data/word-repository';
import { useWordClips } from '@/features/audio/use-word-clips';
import { useDatabase } from '@/features/startup/database-provider';
import { otherTranslations, shownTerm, shownTranslation } from '@/features/vocabulary/word-text';
import { Button } from '@/ui/button';
import { GameCard } from '@/ui/game-card';
import { NightScreen } from '@/ui/night-screen';
import { SessionHeader } from '@/ui/session-header';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { exerciseFade, exerciseMotion } from './exercise-motion';
import { KeyboardScreen } from './keyboard-screen';
import { ResultsFlow } from './results-flow';
import type { SessionPlan } from './session-runner';
import { RevealBottomContext } from './sheet-dock';
import { useStudySession } from './use-study-session';

/** A session that is a step of something else, such as onboarding's first one. */
export interface GuidedSession {
  onClose: () => void;
  /** Called when the results appear. Must be stable. */
  onResults: () => void;
  /** The results' one button, instead of "Listo" and another session. */
  onContinue: () => void;
}

const APRENDER: SessionPlan = { kind: 'aprender' };

/** The words that differ between an Aprender session and a Repaso (design/DESIGN.md §14). */
const COPY = {
  aprender: { complete: 'study.complete', more: 'study.more', emptyTitle: 'study.emptyTitle', empty: 'study.empty' },
  repaso: { complete: 'repaso.complete', more: 'repaso.again', emptyTitle: 'repaso.emptyTitle', empty: 'repaso.empty' },
} as const;

/**
 * An Aprender session or a Repaso (design/DESIGN.md §14). `useStudySession` runs it; this screen renders each phase.
 * Every answer is saved as it is given, so closing never loses one and needs no confirmation.
 */
export function StudySessionScreen({ plan = APRENDER, guided }: { plan?: SessionPlan; guided?: GuidedSession }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const clips = useWordClips();
  const study = useStudySession(db, plan);
  const copy = COPY[plan.kind];
  const { phase } = study;
  const onResults = guided?.onResults;
  useEffect(() => {
    if (phase.kind === 'results') onResults?.();
  }, [phase.kind, onResults]);

  const clip = (word: StoredWord, path: string | null) => clips.clipFor(word.packId, path);
  const close = guided?.onClose ?? (() => router.back());

  const scroll = useRef<ScrollViewInstance>(null);
  const reduceMotion = useReducedMotion();
  const revealBottom = useCallback(() => scroll.current?.scrollToEnd({ animated: !reduceMotion }), [reduceMotion]);
  const motion = reduceMotion ? exerciseFade : exerciseMotion;
  // Each exercise starts at the top, even when the one before ended scrolled to its feedback. The scroll view itself
  // stays: a new one would take the exercise that is leaving with it before its exit could play.
  const step = phase.kind === 'play' ? phase.roundNumber : phase.kind === 'intro' ? phase.card.id : phase.kind;
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [step]);

  // A new word's recording plays once, by itself, when its card appears (design/DESIGN.md §7). The same switch lets a
  // board play one by itself (a quick check, which has no card); everything else plays only on a tap.
  const introCard = phase.kind === 'intro' && study.newWordAudio ? phase.card : null;
  const { play } = clips;
  useEffect(() => {
    const source = introCard === null ? null : audioSource(introCard.packId, introCard.audio);
    if (source !== null) play(source);
  }, [introCard, play]);

  if (phase.kind === 'finishing') {
    // The same night the results open on, so there is no flash between the last question and them.
    return (
      <NightScreen seed="streak" fadeIn>
        <View style={styles.screen} />
      </NightScreen>
    );
  }

  if (phase.kind === 'results') {
    return (
      <ResultsFlow
        phase={phase}
        title={t(copy.complete)}
        moreLabel={t(copy.more)}
        onClose={close}
        onMore={study.restart}
        onContinue={guided?.onContinue}
      />
    );
  }

  return (
    <KeyboardScreen style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      {(phase.kind === 'intro' || phase.kind === 'play') && (
        <SessionHeader done={study.progress.done} total={study.progress.total} onClose={close} />
      )}
      <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {phase.kind === 'loading' && (
          <ThemedText variant="body" color="textMuted" style={styles.centerText}>
            {t('study.loading')}
          </ThemedText>
        )}

        {phase.kind === 'intro' && (
          <Animated.View
            key={phase.card.id}
            entering={motion.entering}
            exiting={motion.exiting}
            style={styles.stack}
          >
            <ThemedText variant="label" color="primaryText">
              {t('study.newWord')}
            </ThemedText>
            <GameCard
              key={phase.card.id}
              term={shownTerm(phase.card)}
              translation={shownTranslation(phase.card)}
              otherTranslations={otherTranslations(phase.card)}
              hint={phase.card.hint}
              example={phase.card.example}
              exampleTranslation={phase.card.exampleTranslation}
              termAudio={clip(phase.card, phase.card.audio)}
              exampleAudio={clip(phase.card, phase.card.exampleAudio)}
              exampleSlowAudio={clip(phase.card, phase.card.exampleSlowAudio)}
              accent="primary"
            />
          </Animated.View>
        )}

        {phase.kind === 'play' && (
          <Animated.View
            key={phase.roundNumber}
            entering={motion.entering}
            exiting={motion.exiting}
            style={styles.round}
          >
            <RevealBottomContext value={revealBottom}>
              {phase.round.render({
                onResult: study.onResult,
                onComplete: study.onRoundComplete,
                onCannotListen: study.onCannotListen,
                autoplayAudio: study.newWordAudio,
              })}
            </RevealBottomContext>
          </Animated.View>
        )}

        {phase.kind === 'empty' && (
          <View style={styles.stack}>
            <ThemedText variant="title" accessibilityRole="header">
              {t(copy.emptyTitle)}
            </ThemedText>
            <ThemedText variant="body" color="textMuted">
              {t(copy.empty)}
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
        <Animated.View
          entering={exerciseFade.entering}
          exiting={exerciseFade.exiting}
          style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}
        >
          {phase.kind === 'intro' && (
            <Button variant="primary" label={t('study.continue')} onPress={study.continueIntro} />
          )}
          {(phase.kind === 'empty' || phase.kind === 'failed') && (
            <Button variant="primary" label={t('study.back')} onPress={close} />
          )}
        </Animated.View>
      )}
    </KeyboardScreen>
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
