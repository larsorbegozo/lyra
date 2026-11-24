import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { GameResult } from '@/core/learning';
import { isSessionComplete, startSession } from '@/core/session';
import type { SessionState } from '@/core/session';
import { audioSource } from '@/data/audio-source';
import { getWords, listWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { useClipPlayer } from '@/features/audio/use-clip-player';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { GameCard } from '@/ui/game-card';
import { haptics, play as playHaptic } from '@/ui/haptics';
import { SessionHeader } from '@/ui/session-header';
import { duration, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { planRound } from './plan-round';
import { openSessionRunner } from './session-runner';
import type { SessionRunner } from './session-runner';
import type { MatchPair } from './word-match/round';
import { WordMatchBoard } from './word-match/word-match-board';

/** Words outside the session that can fill a round when fewer than three are left. */
const FILLER_POOL = 12;

type Phase =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'failed' }
  | { kind: 'intro'; cards: StoredWord[]; index: number; pairs: MatchPair[] }
  | { kind: 'match'; pairs: MatchPair[]; round: number }
  | { kind: 'results'; correct: number; total: number };

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/**
 * An Aprender session (design/DESIGN.md §14): new words are introduced on a GameCard, then practiced in Word Match
 * rounds. Every first attempt is saved as it happens (session-runner.ts), so leaving never loses an answer.
 */
export function StudySessionScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const { db } = useDatabase();
  const clips = useClipPlayer();

  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [session, setSession] = useState<SessionState>(() => startSession([]));
  const live = useRef({
    runner: null as SessionRunner | null,
    session: startSession([]),
    words: new Map<string, StoredWord>(),
    fillers: [] as StoredWord[],
    introduced: new Set<string>(),
    firstAnswers: new Map<string, boolean>(),
    saving: Promise.resolve(),
    round: 0,
  });

  const fail = useCallback((error: unknown) => {
    console.error('The session could not continue.', error);
    setPhase({ kind: 'failed' });
  }, []);

  const advance = useCallback(() => {
    const state = live.current;
    if (isSessionComplete(state.session)) {
      const answers = [...state.firstAnswers.values()];
      setPhase({
        kind: 'results',
        correct: answers.filter(Boolean).length,
        total: answers.length,
      });
      playHaptic(haptics.sessionComplete);
      return;
    }
    const plan = planRound(state.session, state.words, state.fillers, state.introduced, fontScale);
    plan.intro.forEach((word) => state.introduced.add(word.id));
    state.round += 1;
    setPhase(
      plan.intro.length > 0
        ? { kind: 'intro', cards: plan.intro, index: 0, pairs: plan.pairs }
        : { kind: 'match', pairs: plan.pairs, round: state.round },
    );
  }, [fontScale]);

  // Callers show the loading phase first; the first session starts in it.
  const start = useCallback(async () => {
    const state = live.current;
    state.runner ??= await openSessionRunner({ db, now: () => new Date() });
    const next = await state.runner.begin();
    if (next.queue.length === 0) {
      setPhase({ kind: 'empty' });
      return;
    }
    const ids = next.queue.map((item) => item.wordId);
    const [words, pool] = await Promise.all([getWords(db, ids), listWords(db, FILLER_POOL + ids.length)]);
    Object.assign(state, {
      session: next,
      words,
      fillers: pool.filter((word) => !words.has(word.id)),
      firstAnswers: new Map(),
    });
    setSession(next);
    advance();
  }, [db, advance]);

  useEffect(() => {
    start().catch(fail);
  }, [start, fail]);

  const onResult = (result: GameResult) => {
    const state = live.current;
    if (!state.firstAnswers.has(result.wordId)) state.firstAnswers.set(result.wordId, result.correct);
    // Answers are saved one after another, in the order they were given.
    state.saving = state.saving.then(async () => {
      if (!state.runner) throw new Error('The session runner is not open.');
      state.session = await state.runner.submit(state.session, result);
      setSession(state.session);
    });
    state.saving.catch(fail);
  };

  const onRoundComplete = () => {
    live.current.saving.then(advance, () => undefined);
  };

  const clip = (word: StoredWord, path: string | null) => {
    const source = audioSource(word.packId, path);
    return source === null ? null : { onPlay: () => clips.play(source), playing: clips.isPlaying(source) };
  };

  const close = () => router.back();
  const showsHeader = phase.kind === 'intro' || phase.kind === 'match';

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      {showsHeader && (
        <SessionHeader done={session.answered} total={session.answered + session.queue.length} onClose={close} />
      )}
      <ScrollView contentContainerStyle={styles.content}>
        {phase.kind === 'loading' && (
          <ThemedText variant="body" color="textMuted" style={styles.centerText}>
            {t('study.loading')}
          </ThemedText>
        )}

        {phase.kind === 'intro' && (
          <Animated.View key={phase.cards[phase.index].id} entering={enter} style={styles.stack}>
            <ThemedText variant="label" color="primaryText">
              {t('study.newWord')}
            </ThemedText>
            <GameCard
              key={phase.cards[phase.index].id}
              term={phase.cards[phase.index].term}
              translation={phase.cards[phase.index].translations.join(' / ')}
              hint={phase.cards[phase.index].hint}
              example={phase.cards[phase.index].example}
              exampleTranslation={phase.cards[phase.index].exampleTranslation}
              termAudio={clip(phase.cards[phase.index], phase.cards[phase.index].audio)}
              exampleAudio={clip(phase.cards[phase.index], phase.cards[phase.index].exampleAudio)}
              accent="primary"
            />
          </Animated.View>
        )}

        {phase.kind === 'match' && (
          <Animated.View key={phase.round} entering={enter} style={styles.stack}>
            <ThemedText variant="heading">{t('wordMatch.prompt')}</ThemedText>
            <WordMatchBoard pairs={phase.pairs} onResult={onResult} onComplete={onRoundComplete} />
          </Animated.View>
        )}

        {phase.kind === 'results' && (
          <Animated.View entering={enter} style={styles.stack}>
            <ThemedText variant="display" accessibilityRole="header">
              {t('study.complete')}
            </ThemedText>
            <ThemedText variant="body">
              {t('study.firstTry', {
                correct: phase.correct,
                total: phase.total,
              })}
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

      <View style={styles.actions}>
        {phase.kind === 'intro' && (
          <Button
            variant="primary"
            label={t('study.continue')}
            onPress={() =>
              setPhase(
                phase.index + 1 < phase.cards.length
                  ? { ...phase, index: phase.index + 1 }
                  : {
                      kind: 'match',
                      pairs: phase.pairs,
                      round: live.current.round,
                    },
              )
            }
          />
        )}
        {phase.kind === 'results' && (
          <>
            <Button variant="primary" label={t('study.done')} onPress={close} />
            <Button
              variant="secondary"
              label={t('study.more')}
              onPress={() => {
                setPhase({ kind: 'loading' });
                start().catch(fail);
              }}
            />
          </>
        )}
        {(phase.kind === 'empty' || phase.kind === 'failed') && (
          <Button variant="primary" label={t('study.back')} onPress={close} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: screenGutter,
    paddingVertical: space.s6,
  },
  stack: { gap: space.s4 },
  centerText: { textAlign: 'center' },
  actions: {
    gap: space.s3,
    paddingHorizontal: screenGutter,
    paddingBottom: space.s4,
  },
});
