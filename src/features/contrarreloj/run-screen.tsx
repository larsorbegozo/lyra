import type { ParseKeys } from 'i18next';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, Image, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TimedClock } from '@/core/contrarreloj';
import { IntroGate } from '@/features/games/intro-gate';
import { CONTRARRELOJ_SCENE } from '@/features/games/session-scenes';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { IconButton } from '@/ui/icon-button';
import { NightScreen } from '@/ui/night-screen';
import { duration, screenGutter, space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import trophy from '../../../assets/games/trophy.png';
import { clockOf, clockRules, formatOf, MIN_RUN_WORDS } from './formats';
import type { RunFormat } from './formats';
import { RunClock } from './run-clock';
import { RunResults } from './run-results';
import { useTimedRun } from './use-timed-run';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);
const cardEnter = FadeIn.duration(duration.instant).reduceMotion(ReduceMotion.Never);

/** A combo of these lengths pops. */
const COMBO_POPS = [5, 10, 20];

/** The score, with the combo under it while there is one. */
function Score({ score, combo }: { score: number; combo: number }) {
  const { t, i18n } = useTranslation();
  const { style, pop } = usePop();
  const number = new Intl.NumberFormat(i18n.language);

  useEffect(() => {
    if (COMBO_POPS.includes(combo)) pop();
  }, [combo, pop]);

  return (
    <View accessible accessibilityLabel={t('contrarreloj.score', { count: score })} style={styles.score}>
      <View style={styles.tally}>
        <Image source={trophy} />
        <ThemedText variant="title" style={tabularNumbers}>
          {number.format(score)}
        </ThemedText>
      </View>
      {combo > 1 && (
        <Animated.View style={style}>
          <ThemedText variant="label" color="primaryText" style={tabularNumbers}>
            {t('contrarreloj.combo', { count: combo })}
          </ThemedText>
        </Animated.View>
      )}
    </View>
  );
}

/** The start count's number, popping as it changes. */
function Count({ count }: { count: number }) {
  const { style, pop } = usePop();

  useEffect(() => pop(), [count, pop]);

  return (
    <Animated.View key={count} entering={enter} style={style}>
      <ThemedText variant="wordHero" color="headword" style={[styles.centered, tabularNumbers]}>
        {count}
      </ThemedText>
    </Animated.View>
  );
}

/**
 * A Contrarreloj run (design/DESIGN.md §14). It opens on its scene, the stopwatch, named by the mode being played
 * ("Sí o no · 60 segundos"), while the run loads behind it; the count starts when the scene leaves.
 */
export function ContrarrelojRunScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ format?: string; clock?: string }>();
  const format = formatOf(params.format);
  const timed = clockOf(params.clock);
  const intro = {
    icon: 'timer',
    group: CONTRARRELOJ_SCENE,
    name: t('contrarreloj.title'),
    subtitle: t('contrarreloj.mode', { format: t(format.title), clock: t(clockLabel[timed]) }),
  };
  return <IntroGate intro={intro}>{(held) => <Run format={format} timed={timed} held={held} />}</IntroGate>;
}

const clockLabel = { 'fixed-60': 'contrarreloj.clockMinute', refill: 'contrarreloj.clockRefill' } as const satisfies Record<TimedClock, ParseKeys>;

/** The run itself: `useTimedRun` runs it and this renders each phase. */
function Run({ format, timed, held }: { format: RunFormat; timed: TimedClock; held: boolean }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const { phase, answer, next, stop, restart } = useTimedRun(db, format, timed, held);
  const running = phase.kind === 'countdown' || phase.kind === 'playing';

  // Android's back ends the run like the close button, instead of leaving it half way.
  useEffect(() => {
    if (!running) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      stop();
      return true;
    });
    return () => subscription.remove();
  }, [running, stop]);

  const screenOptions = <Stack.Screen options={{ headerShown: false, gestureEnabled: !running }} />;

  if (phase.kind === 'results') {
    return (
      // Its own key, so the results' sky fades in over the game's.
      <NightScreen key="results" seed="contrarreloj" fadeIn>
        {screenOptions}
        <ScrollView
          contentContainerStyle={[
            styles.results,
            { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + space.s6 },
          ]}
        >
          <Animated.View entering={enter}>
            <RunResults results={phase} onDone={() => router.back()} onAgain={restart} />
          </Animated.View>
        </ScrollView>
      </NightScreen>
    );
  }

  return (
    <NightScreen seed="contrarreloj" look="game">
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space.s4 }]}>
        {screenOptions}
        {running && (
          <View style={styles.header}>
            <IconButton icon="close" accessibilityLabel={t('contrarreloj.finish')} onPress={stop} />
            {phase.kind === 'playing' && (
              <>
                <RunClock endsAtMs={phase.endsAtMs} totalMs={clockRules(timed, format).capMs} change={phase.change} />
                <Score score={phase.score} combo={phase.combo} />
              </>
            )}
          </View>
        )}
        <ScrollView contentContainerStyle={styles.content}>
          {phase.kind === 'loading' && (
            <ThemedText variant="body" color="textMuted" style={styles.centered}>
              {t('contrarreloj.loading')}
            </ThemedText>
          )}
          {phase.kind === 'countdown' && (
            <View style={styles.count}>
              <ThemedText variant="body" color="textMuted" style={styles.centered}>
                {t('contrarreloj.countdown')}
              </ThemedText>
              <Count count={phase.count} />
            </View>
          )}
          {phase.kind === 'playing' && (
            <Animated.View key={phase.number} entering={cardEnter} style={styles.round}>
              {phase.card.render({ onAnswer: answer, onComplete: next })}
            </Animated.View>
          )}
          {(phase.kind === 'locked' || phase.kind === 'failed') && (
            <View style={styles.message}>
              <ThemedText variant="body">
                {phase.kind === 'locked' ? t('contrarreloj.locked', { total: MIN_RUN_WORDS }) : t('study.failed')}
              </ThemedText>
              <Button variant="primary" label={t('study.back')} onPress={() => router.back()} />
            </View>
          )}
        </ScrollView>
      </View>
    </NightScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingStart: space.s2, paddingEnd: screenGutter },
  score: { alignItems: 'flex-end' },
  tally: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  // The bottom padding keeps the last tile's shadow from being clipped.
  content: { flexGrow: 1, paddingHorizontal: screenGutter, paddingTop: space.s4, paddingBottom: space.s2 },
  centered: { textAlign: 'center' },
  count: { flexGrow: 1, justifyContent: 'center', gap: space.s3 },
  round: { flexGrow: 1 },
  message: { gap: space.s4 },
  results: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: screenGutter },
});
