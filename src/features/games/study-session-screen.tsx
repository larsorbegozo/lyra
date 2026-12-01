import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { audioSource } from '@/data/audio-source';
import type { StoredWord } from '@/data/word-repository';
import { useWordClips } from '@/features/audio/use-word-clips';
import { ReminderOffer } from '@/features/reminders/reminder-offer';
import { useDatabase } from '@/features/startup/database-provider';
import { otherTranslations, shownTerm, shownTranslation } from '@/features/vocabulary/word-text';
import { Button } from '@/ui/button';
import { GameCard } from '@/ui/game-card';
import { SessionHeader } from '@/ui/session-header';
import { duration, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { KeyboardScreen } from './keyboard-screen';
import { hasCompleted, MissionsScreen } from './missions-screen';
import { SessionResults } from './session-results';
import type { SessionPlan } from './session-runner';
import { StreakScreen } from './streak-screen';
import { RevealSheetContext } from './sheet-dock';
import { useStudySession } from './use-study-session';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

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
  // Which of the results' first screens were seen, so a session's results come in order and never twice.
  const [seen, setSeen] = useState({ streak: false, missions: false });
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
  const revealSheet = useCallback(() => scroll.current?.scrollToEnd({ animated: !reduceMotion }), [reduceMotion]);
  // Keys the scroll view, so each exercise starts at the top even when the one before ended scrolled to its feedback.
  const step = phase.kind === 'play' ? phase.roundNumber : phase.kind === 'intro' ? phase.card.id : phase.kind;

  // A new word's recording plays once, by itself, when its card appears (design/DESIGN.md §7). The same switch lets a
  // board play one by itself (a quick check, which has no card); everything else plays only on a tap.
  const introCard = phase.kind === 'intro' && study.newWordAudio ? phase.card : null;
  const { play } = clips;
  useEffect(() => {
    const source = introCard === null ? null : audioSource(introCard.packId, introCard.audio);
    if (source !== null) play(source);
  }, [introCard, play]);

  // The results are up to three screens in a row (design/DESIGN.md §14, Session results): the streak, on the first finished
  // session of a day; the missions, when the session completed some; then the summary.
  if (phase.kind === 'results') {
    const { day, completed } = phase;
    if (day?.firstOfDay === true && !seen.streak) {
      return (
        <StreakScreen
          day={day}
          offer={<ReminderOffer db={db} />}
          onContinue={() => setSeen((now) => ({ ...now, streak: true }))}
        />
      );
    }
    if (hasCompleted(completed) && !seen.missions) {
      return <MissionsScreen completed={completed} onContinue={() => setSeen((now) => ({ ...now, missions: true }))} />;
    }
    return (
      <Animated.View entering={enter} style={styles.results}>
        <Stack.Screen options={{ headerShown: false }} />
        <SessionResults
          title={t(copy.complete)}
          note={phase.practiceOnly ? t('repaso.practiceNote') : null}
          summary={phase.summary}
          returning={phase.returning}
          day={day}
          // The reminder is offered on the streak screen when there was one.
          offer={day !== null && day.firstOfDay !== true && <ReminderOffer db={db} />}
          // Onboarding's first session cannot earn one (a word is learned on its second day), and has its own exit.
          onSpendKey={guided === undefined ? () => router.replace('/keys') : undefined}
          actions={
            guided !== undefined ? (
              <View style={styles.action}>
                <Button variant="primary" label={t('study.continue')} onPress={guided.onContinue} />
              </View>
            ) : (
              <>
                <View style={styles.action}>
                  <Button
                    variant="secondary"
                    label={t(copy.more)}
                    onPress={() => {
                      setSeen({ streak: false, missions: false });
                      study.restart();
                    }}
                  />
                </View>
                <View style={styles.action}>
                  <Button variant="primary" label={t('study.done')} onPress={close} />
                </View>
              </>
            )
          }
        />
      </Animated.View>
    );
  }

  return (
    <KeyboardScreen style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      {(phase.kind === 'intro' || phase.kind === 'play') && (
        <SessionHeader done={study.progress.done} total={study.progress.total} onClose={close} />
      )}
      <ScrollView key={step} ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
          <Animated.View key={phase.roundNumber} entering={enter} style={styles.round}>
            <RevealSheetContext value={revealSheet}>
              {phase.round.render({
                onResult: study.onResult,
                onComplete: study.onRoundComplete,
                onCannotListen: study.onCannotListen,
                autoplayAudio: study.newWordAudio,
              })}
            </RevealSheetContext>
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
        <View style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}>
          {phase.kind === 'intro' && (
            <Button variant="primary" label={t('study.continue')} onPress={study.continueIntro} />
          )}
          {(phase.kind === 'empty' || phase.kind === 'failed') && (
            <Button variant="primary" label={t('study.back')} onPress={close} />
          )}
        </View>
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
  results: { flex: 1 },
  action: { flex: 1 },
  actions: { gap: space.s3, paddingHorizontal: screenGutter },
});
