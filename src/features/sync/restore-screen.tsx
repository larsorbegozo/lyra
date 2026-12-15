import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useProfileSummary } from '@/features/profile/use-profile-summary';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { MotionSprite } from '@/ui/motion-sprite';
import type { MotionArt } from '@/ui/motion-sprite';
import { duration, radius, screenGutter, size, space, tabularNumbers, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { HERO_HEIGHT, HERO_WIDTH, syncArt } from './sync-art';
import { SYNC_STEPS } from './sync-progress';
import type { SyncStep } from './sync-progress';
import { useRestoreProgress } from './use-restore-progress';
import type { RestoreView } from './use-restore-progress';

const fade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

const POSES = { bringing: 'reading', done: 'happy', failed: 'sleepy' } as const satisfies Record<
  RestoreView['phase'],
  keyof typeof syncArt
>;

const STEP_KEYS = {
  answers: 'restore.steps.answers',
  journey: 'restore.steps.journey',
  profile: 'restore.steps.profile',
} as const satisfies Record<SyncStep, string>;

const STATE_KEYS = {
  waiting: 'restore.state.waiting',
  running: 'restore.state.running',
  done: 'restore.state.done',
} as const;

type StepState = keyof typeof STATE_KEYS;

const MARK = size.iconMd;
/** The summary cards' pixel icons, at twice their drawing. */
const CARD_ICON = 48;

/**
 * Recuperando tu progreso (design/DESIGN.md §14): the first sync after signing in, in the sign-in's night with Lyra. It
 * shows the pass's own steps, then what came back, and never holds the learner: leaving only closes it, and the pass goes on.
 */
export function RestoreScreen() {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="signIn">
      {/* A screen covered by another stays mounted, so the light status bar is only asked for while in view. */}
      {focused && <StatusBar style="light" />}
      <RestoreContent />
    </ThemeProvider>
  );
}

function RestoreContent() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { view, canLeaveEarly } = useRestoreProgress();
  const leave = () => router.back();
  // A phone narrower than the drawing shrinks Lyra with it.
  const heroScale = Math.min(1, (width - screenGutter * 2) / HERO_WIDTH);
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Sky />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s9 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* A new phase fades in under its key, and is announced when it arrives. */}
        <Animated.View key={view.phase} entering={fade} style={styles.column} accessibilityLiveRegion="polite">
          <Hero view={view} scale={heroScale} />
          {view.phase === 'bringing' && <Bringing view={view} />}
          {view.phase === 'done' && <Done view={view} />}
          {view.phase === 'failed' && <Failed offline={view.offline} />}
        </Animated.View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.s9 }]}>
        {view.phase === 'bringing' ? (
          canLeaveEarly && (
            <Animated.View entering={fade}>
              <Button variant="ghost" label={t('restore.continueWhileWaiting')} onPress={leave} />
            </Animated.View>
          )
        ) : (
          <Button variant="primary" label={t('restore.continue')} onPress={leave} />
        )}
      </View>
    </View>
  );
}

/** The night behind every phase: clouds and the forest in one picture, and stars that twinkle over its top. Scenery only. */
function Sky() {
  const { width, height } = useWindowDimensions();
  const { background, stars } = syncArt;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={background} resizeMode="stretch" style={styles.fill} />
      <MotionSprite moving={stars.moving} still={stars.still} width={width} height={height * stars.heightShare} style={styles.over} />
    </View>
  );
}

/** Lyra in the phase's pose; offline, the struck-out cloud floats over her. */
function Hero({ view, scale }: { view: RestoreView; scale: number }) {
  const { cloud } = syncArt;
  const width = HERO_WIDTH * scale;
  const height = HERO_HEIGHT * scale;
  return (
    <View style={{ width, height }}>
      <MotionSprite {...syncArt[POSES[view.phase]]} width={width} height={height} />
      {view.phase === 'failed' && view.offline && (
        <MotionSprite
          moving={cloud.moving}
          still={cloud.still}
          width={cloud.width * scale}
          height={cloud.height * scale}
          style={[styles.over, { left: cloud.left * scale, top: cloud.top * scale }]}
        />
      )}
    </View>
  );
}

function Heading({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={styles.heading}>
      <ThemedText variant="sentence" accessibilityRole="header" style={styles.centered}>
        {title}
      </ThemedText>
      {lines.map((line, index) => (
        <ThemedText key={line} variant="body" color="textMuted" style={[styles.line, index > 0 && styles.paragraph]}>
          {line}
        </ThemedText>
      ))}
    </View>
  );
}

function Bringing({ view }: { view: Extract<RestoreView, { phase: 'bringing' }> }) {
  const { t } = useTranslation();
  const at = SYNC_STEPS.indexOf(view.step);
  return (
    <>
      <Heading title={t('restore.bringingTitle')} lines={[t('restore.bringingLine')]} />
      <Card style={styles.steps}>
        {SYNC_STEPS.map((step, index) => {
          const state: StepState = index < at ? 'done' : index === at ? 'running' : 'waiting';
          // The count of answers that came back is known once the pass has moved on from them.
          const label =
            step === 'answers' && state === 'done' && view.restored > 0
              ? t('restore.answersCount', { count: view.restored })
              : t(STEP_KEYS[step]);
          return <StepRow key={step} label={label} name={t(STEP_KEYS[step])} state={state} />;
        })}
      </Card>
    </>
  );
}

function Done({ view }: { view: Extract<RestoreView, { phase: 'done' }> }) {
  const { t, i18n } = useTranslation();
  const { db } = useDatabase();
  const loaded = useProfileSummary(db);
  const summary = loaded.status === 'ready' ? loaded.data : null;
  const empty = summary !== null && summary.knownWords === 0 && summary.streakDays === 0;
  const line = empty ? t('restore.doneEmpty') : view.sent > 0 ? t('restore.doneSent') : t('restore.doneLine');
  return (
    <>
      <Heading title={t('restore.doneTitle')} lines={[line]} />
      {summary !== null && !empty && (
        <View style={styles.facts}>
          <Fact
            art={syncArt.book}
            value={new Intl.NumberFormat(i18n.language).format(summary.knownWords)}
            label={t('restore.wordsLabel', { count: summary.knownWords })}
            spoken={t('restore.doneWords', { count: summary.knownWords })}
          />
          {summary.streakDays > 0 && (
            <Fact
              art={syncArt.fire}
              value={t('restore.streakValue', { count: summary.streakDays })}
              label={t('restore.streakLabel')}
              spoken={t('restore.doneStreak', { count: summary.streakDays })}
            />
          )}
        </View>
      )}
    </>
  );
}

/** One number that came back: its icon, the figure and what it counts, read out as one sentence. */
function Fact({ art, value, label, spoken }: { art: MotionArt; value: string; label: string; spoken: string }) {
  return (
    <Card style={styles.fact} accessible accessibilityLabel={spoken}>
      <MotionSprite {...art} width={CARD_ICON} />
      <ThemedText variant="title" style={[styles.centered, tabularNumbers]}>
        {value}
      </ThemedText>
      <ThemedText variant="caption" color="textMuted" style={styles.centered}>
        {label}
      </ThemedText>
    </Card>
  );
}

/** Offline is said as such; any other stop stays plain about it, without blaming the connection. */
function Failed({ offline }: { offline: boolean }) {
  const { t } = useTranslation();
  return offline ? (
    <Heading title={t('restore.offlineTitle')} lines={[t('restore.offlineLine'), t('restore.offlineLater')]} />
  ) : (
    <Heading title={t('restore.failedTitle')} lines={[t('restore.failedLine')]} />
  );
}

function Card({ style, ...props }: ComponentProps<typeof View>) {
  const { colors } = useTheme();
  return <View {...props} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]} />;
}

/** One step: a check when done, the spinner while it runs, an empty ring while it waits (shape, never only color). */
function StepRow({ label, name, state }: { label: string; name: string; state: StepState }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View
      style={styles.step}
      accessible
      accessibilityLabel={t('restore.stepLabel', { step: name, state: t(STATE_KEYS[state]) })}
    >
      <View style={styles.marker}>
        {state === 'done' && <Icon name="check" color={colors.correct} />}
        {state === 'running' && <MotionSprite {...syncArt.spinner} width={MARK} />}
        {state === 'waiting' && <View style={[styles.ring, { borderColor: colors.textMuted }]} />}
      </View>
      <ThemedText variant="body" color={state === 'waiting' ? 'textMuted' : 'text'}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { width: '100%', height: '100%' },
  over: { position: 'absolute', top: 0 },
  // Scrolls at the largest font.
  content: { flexGrow: 1, paddingHorizontal: screenGutter },
  column: { alignItems: 'center', gap: space.s5 },
  heading: { alignItems: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
  // As narrow as the drawing's lines, a little wider than Lyra.
  line: { textAlign: 'center', maxWidth: HERO_WIDTH + space.s6 },
  paragraph: { marginTop: space.s3 },
  card: { borderWidth: 1.5, borderRadius: radius.xl },
  steps: { alignSelf: 'stretch', gap: space.s4, paddingVertical: space.s5, paddingHorizontal: space.s7 },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.s5, minHeight: MARK },
  marker: { width: MARK, height: MARK, alignItems: 'center', justifyContent: 'center' },
  ring: { width: MARK * 0.85, height: MARK * 0.85, borderRadius: radius.pill, borderWidth: 2 },
  facts: { flexDirection: 'row', alignSelf: 'stretch', gap: space.s3 },
  fact: { flex: 1, alignItems: 'center', paddingVertical: space.s4, paddingHorizontal: space.s2 },
  // Holds the button's place, so nothing moves when it appears.
  footer: { minHeight: size.touchMin + space.s4, paddingHorizontal: screenGutter, justifyContent: 'flex-end' },
});
