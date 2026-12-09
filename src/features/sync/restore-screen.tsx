import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useProfileSummary } from '@/features/profile/use-profile-summary';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { NightScreen } from '@/ui/night-screen';
import { duration, radius, screenGutter, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { SYNC_STEPS } from './sync-progress';
import type { SyncStep } from './sync-progress';
import { useRestoreProgress } from './use-restore-progress';
import type { RestoreView } from './use-restore-progress';

const fade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

const POSES = { bringing: 'listening', done: 'happy', failed: 'sleepy' } as const satisfies Record<
  RestoreView['phase'],
  MascotPose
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

/**
 * Trayendo tu progreso (design/DESIGN.md §14): the first sync after signing in, on a night screen with Lyra. It shows the
 * pass's own steps, then what came back, and never holds the learner: leaving only closes it, and the pass goes on.
 */
export function RestoreScreen() {
  return (
    <NightScreen seed="restore">
      <RestoreContent />
    </NightScreen>
  );
}

function RestoreContent() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { view, canLeaveEarly } = useRestoreProgress();
  const leave = () => router.back();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s6 }]}
        showsVerticalScrollIndicator={false}
      >
        <MascotSlot size="lg" avatar pose={POSES[view.phase]} />
        {/* A new phase fades in under its key, and is announced when it arrives. */}
        <Animated.View key={view.phase} entering={fade} style={styles.column} accessibilityLiveRegion="polite">
          {view.phase === 'bringing' && <Bringing view={view} />}
          {view.phase === 'done' && <Done view={view} />}
          {view.phase === 'failed' && <Failed />}
        </Animated.View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.s4 }]}>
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

function Bringing({ view }: { view: Extract<RestoreView, { phase: 'bringing' }> }) {
  const { t } = useTranslation();
  const at = SYNC_STEPS.indexOf(view.step);
  return (
    <>
      <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
        {t('restore.bringingTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted" style={styles.centered}>
        {t('restore.bringingLine')}
      </ThemedText>
      <View style={styles.steps}>
        {SYNC_STEPS.map((step, index) => {
          const state: StepState = index < at ? 'done' : index === at ? 'running' : 'waiting';
          // The count of answers that came back is known once the pass has moved on from them.
          const label =
            step === 'answers' && state === 'done' && view.restored > 0
              ? t('restore.answersCount', { count: view.restored })
              : t(STEP_KEYS[step]);
          return <StepRow key={step} label={label} name={t(STEP_KEYS[step])} state={state} />;
        })}
      </View>
    </>
  );
}

function Done({ view }: { view: Extract<RestoreView, { phase: 'done' }> }) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const loaded = useProfileSummary(db);
  const summary = loaded.status === 'ready' ? loaded.data : null;
  const empty = summary !== null && summary.knownWords === 0 && summary.streakDays === 0;
  return (
    <>
      <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
        {t('restore.doneTitle')}
      </ThemedText>
      {summary !== null && !empty && (
        <ThemedText variant="body" style={styles.centered}>
          {t('restore.doneWords', { count: summary.knownWords })}
        </ThemedText>
      )}
      {summary !== null && summary.streakDays > 0 && (
        <ThemedText variant="body" style={styles.centered}>
          {t('restore.doneStreak', { count: summary.streakDays })}
        </ThemedText>
      )}
      {empty && (
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('restore.doneEmpty')}
        </ThemedText>
      )}
      {view.sent > 0 && (
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('restore.doneSent')}
        </ThemedText>
      )}
    </>
  );
}

function Failed() {
  const { t } = useTranslation();
  return (
    <>
      <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
        {t('restore.failedTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted" style={styles.centered}>
        {t('restore.failedLine')}
      </ThemedText>
    </>
  );
}

/** One step: a check when done, a filled dot while it runs, an empty ring while it waits (shape, never only color). */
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
        {state === 'running' && <View style={[styles.dot, { backgroundColor: colors.primary }]} />}
        {state === 'waiting' && <View style={[styles.ring, { borderColor: colors.textMuted }]} />}
      </View>
      <ThemedText variant="body" color={state === 'waiting' ? 'textMuted' : 'text'}>
        {label}
      </ThemedText>
    </View>
  );
}

const MARK = size.iconMd;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Grows to the middle of the screen, and scrolls at the largest font.
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.s4, paddingHorizontal: screenGutter },
  column: { alignItems: 'center', gap: space.s3, alignSelf: 'stretch' },
  centered: { textAlign: 'center' },
  steps: { gap: space.s3, marginTop: space.s3, alignSelf: 'center' },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.s3, minHeight: size.touchMin / 2 },
  marker: { width: MARK, height: MARK, alignItems: 'center', justifyContent: 'center' },
  dot: { width: MARK / 2, height: MARK / 2, borderRadius: radius.pill },
  ring: { width: MARK * 0.7, height: MARK * 0.7, borderRadius: radius.pill, borderWidth: 2 },
  // Holds the button's place, so nothing moves when it appears.
  footer: { minHeight: size.touchMin + space.s4, paddingHorizontal: screenGutter, justifyContent: 'flex-end' },
});
