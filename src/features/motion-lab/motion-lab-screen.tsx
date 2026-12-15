import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { exerciseTravel } from '@/features/games/exercise-motion';
import { MOTIONS } from '@/features/navigation/screen-motion';
import { Button } from '@/ui/button';
import { FilterChips } from '@/ui/filter-chips';
import { IconButton } from '@/ui/icon-button';
import { ProfilePage } from '@/ui/profile-page';
import { RowGroup } from '@/ui/row-group';
import { SegmentedControl } from '@/ui/segmented-control';
import { SettingRow } from '@/ui/setting-row';
import { duration, ease, exitDurationShare, radius, screenGutter, space, spring, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The previews, in the order the prompt of 15 December 2026 lists them. */
const KINDS = ['tabs', 'step', 'avatar', 'activity', 'exercise', 'sheet', 'press', 'reward'] as const;
type Kind = (typeof KINDS)[number];

const SPEEDS = [0.25, 0.5, 1, 1.5] as const;
type Speed = (typeof SPEEDS)[number];

type EaseName = keyof typeof ease;
const EASES = Object.keys(ease) as EaseName[];

/** One preview's motion: everything the controls can change. Distances are in dp on the stage. */
export interface LabMotion {
  ms: number;
  ease: EaseName;
  /** Set for a spring (a `withSpring` duration config); a timed motion has none. */
  damping: number | null;
  axis: 'x' | 'y';
  distance: number;
  /** Scale it starts at. */
  scale: number;
  /** How soon it is solid: 2 is halfway (`movingScreen`); 0 does not fade. */
  solidAt: number;
}

const STAGE_HEIGHT = 220;

/** The app's own values for each preview, read from the presets the screens use, so the lab never drifts from them. */
export function labDefaults(kind: Kind, stageWidth: number): LabMotion | null {
  const timed = (ms: number, curve: EaseName) => ({ ms, ease: curve, damping: null });
  switch (kind) {
    case 'step':
      return { ...timed(MOTIONS.step.enter.ms, 'standard'), axis: 'x', distance: MOTIONS.step.from.x * stageWidth, scale: 1, solidAt: MOTIONS.step.solidAt };
    case 'avatar':
      return { ...timed(MOTIONS.avatar.enter.ms, 'grow'), axis: 'x', distance: 0, scale: MOTIONS.avatar.from.scale, solidAt: MOTIONS.avatar.solidAt };
    case 'activity':
      return { ...timed(MOTIONS.activity.enter.ms, 'enter'), axis: 'y', distance: 0, scale: MOTIONS.activity.from.scale, solidAt: MOTIONS.activity.solidAt };
    case 'exercise':
      return { ...timed(duration.exercise, 'enter'), axis: 'x', distance: exerciseTravel, scale: 1, solidAt: 1 };
    case 'sheet':
      return { ms: spring.soft.duration, ease: 'standard', damping: spring.soft.dampingRatio, axis: 'y', distance: STAGE_HEIGHT, scale: 1, solidAt: 0 };
    case 'reward':
      return { ms: spring.pop.duration, ease: 'standard', damping: spring.pop.dampingRatio, axis: 'y', distance: 0, scale: 0.85, solidAt: 2 };
    case 'tabs':
    case 'press':
      // Native or real components: nothing here to simulate.
      return null;
  }
}

const round = (value: number, step: number) => Math.round(value / step) * step;

interface StepperProps {
  label: string;
  value: string;
  onLess: () => void;
  onMore: () => void;
}

function Stepper({ label, value, onLess, onMore }: StepperProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.stepper}>
      <ThemedText variant="body" style={styles.grow}>
        {label}
      </ThemedText>
      <IconButton icon="chevronLeft" accessibilityLabel={t('motionLab.less', { name: label })} onPress={onLess} />
      <ThemedText variant="label" style={styles.value}>
        {value}
      </ThemedText>
      <IconButton icon="chevronRight" accessibilityLabel={t('motionLab.more', { name: label })} onPress={onMore} />
    </View>
  );
}

/** The stage: the screen that was there, and the one arriving over it with the chosen motion. */
function Stage({ kind, motion, speed, run }: { kind: Kind; motion: LabMotion; speed: Speed; run: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const stageWidth = width - 2 * screenGutter;
  // 1 is where it starts, 0 in place; `left` runs 0 to 1 for the exercise that leaves.
  const away = useSharedValue(0);
  const left = useSharedValue(0);
  const line = useSharedValue(0);
  const actions = useSharedValue(0);

  useEffect(() => {
    if (run === 0) return;
    const ms = motion.ms / speed;
    const [x1, y1, x2, y2] = ease[motion.ease];
    const arrive =
      motion.damping === null
        ? withTiming(0, { duration: ms, easing: Easing.bezier(x1, y1, x2, y2), reduceMotion: ReduceMotion.Never })
        : withSpring(0, { duration: ms, dampingRatio: motion.damping, reduceMotion: ReduceMotion.Never });
    away.set(1);
    away.set(arrive);
    left.set(0);
    if (kind === 'exercise') {
      left.set(withTiming(1, { duration: ms * exitDurationShare, easing: Easing.bezier(...ease.exit), reduceMotion: ReduceMotion.Never }));
    }
    // The reward's words, then its button, each a step after the one before (§6, Entrances).
    const rise = (step: number) =>
      withDelay((duration.arriveStep * step) / speed, withTiming(0, { duration: duration.base / speed, easing: Easing.bezier(...ease.enter), reduceMotion: ReduceMotion.Never }));
    line.set(1);
    actions.set(1);
    if (kind === 'reward') {
      line.set(rise(1));
      actions.set(rise(2));
    }
  }, [run, kind, motion, speed, away, left, line, actions]);

  const arriving = useAnimatedStyle(() => {
    const gone = away.get();
    const travel = gone * motion.distance;
    return {
      opacity: motion.solidAt === 0 ? 1 : Math.min(1, (1 - gone) * motion.solidAt),
      borderRadius: kind === 'avatar' ? (gone * stageWidth) / 2 : radius.md,
      transform: [
        { translateX: motion.axis === 'x' ? travel : 0 },
        { translateY: motion.axis === 'y' ? travel : 0 },
        { scale: 1 - gone * (1 - motion.scale) },
      ],
    };
  });
  const leaving = useAnimatedStyle(() => ({
    opacity: 1 - left.get(),
    transform: [{ translateX: -left.get() * motion.distance }],
  }));
  const lineStyle = useAnimatedStyle(() => ({ opacity: 1 - line.get(), transform: [{ translateY: line.get() * space.s3 }] }));
  const actionsStyle = useAnimatedStyle(() => ({
    opacity: 1 - actions.get(),
    transform: [{ translateY: actions.get() * space.s3 }],
  }));

  return (
    <View style={[styles.stage, { backgroundColor: colors.surfaceSunken, borderColor: colors.border }]}>
      <Animated.View style={[styles.card, { backgroundColor: colors.surface }, kind === 'exercise' && leaving]}>
        <ThemedText variant="label" color="textMuted">
          {t('motionLab.before')}
        </ThemedText>
      </Animated.View>
      <Animated.View style={[styles.card, { backgroundColor: colors.primarySoft }, arriving]}>
        <ThemedText variant="title">{t('motionLab.after')}</ThemedText>
        {kind === 'reward' && (
          <>
            <Animated.View style={lineStyle}>
              <ThemedText variant="body">{t('motionLab.rewardLine')}</ThemedText>
            </Animated.View>
            <Animated.View style={[styles.rewardAction, { backgroundColor: colors.primary }, actionsStyle]} />
          </>
        )}
      </Animated.View>
    </View>
  );
}

/**
 * A development-only screen to watch and tune Lyra's motion (design/DESIGN.md §6): each preview starts from the presets
 * the app uses, and the controls change only what plays here. Tuned values are copied into `src/ui/theme/motion.ts` by
 * hand. Reached from Perfil in development builds only.
 */
export function MotionLabScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const stageWidth = width - 2 * screenGutter;
  const [kind, setKind] = useState<Kind>('step');
  const [speed, setSpeed] = useState<Speed>(1);
  const [motion, setMotion] = useState<LabMotion | null>(() => labDefaults('step', stageWidth));
  const [run, setRun] = useState(1);

  const replay = useCallback(() => setRun((n) => n + 1), []);
  const reset = useCallback(() => {
    setMotion(labDefaults(kind, stageWidth));
    setSpeed(1);
    replay();
  }, [kind, stageWidth, replay]);
  const choose = (next: Kind) => {
    setKind(next);
    setMotion(labDefaults(next, stageWidth));
    replay();
  };
  const change = (patch: Partial<LabMotion>) => {
    if (motion === null) return;
    setMotion({ ...motion, ...patch });
    replay();
  };

  return (
    <ProfilePage title={t('motionLab.title')} closeLabel={t('motionLab.back')} onClose={() => router.back()}>
      <View style={styles.body}>
        <FilterChips
          options={KINDS.map((value) => ({ value, label: t(`motionLab.kinds.${value}`) }))}
          value={kind}
          onChange={choose}
          accessibilityLabel={t('motionLab.kindsLabel')}
        />
        <ThemedText variant="body" color="textMuted">
          {t(`motionLab.notes.${kind}`)}
        </ThemedText>

        {kind === 'press' && (
          <View style={styles.body}>
            <Button variant="primary" label={t('motionLab.pressButton')} onPress={() => undefined} />
            <RowGroup>
              <SettingRow title={t('motionLab.pressCard')} onPress={() => undefined} chevron />
            </RowGroup>
          </View>
        )}

        {motion !== null && (
          <>
            <Stage kind={kind} motion={motion} speed={speed} run={run} />
            <SegmentedControl
              options={SPEEDS.map((value) => ({ value, label: t('motionLab.speedValue', { speed: value }) }))}
              value={speed}
              onChange={(value) => {
                setSpeed(value);
                replay();
              }}
              accessibilityLabel={t('motionLab.speed')}
            />
            <Stepper
              label={t('motionLab.duration')}
              value={t('motionLab.ms', { ms: Math.round(motion.ms) })}
              onLess={() => change({ ms: Math.max(20, motion.ms - 20) })}
              onMore={() => change({ ms: motion.ms + 20 })}
            />
            {motion.damping === null ? (
              <SegmentedControl
                options={EASES.map((value) => ({ value, label: t(`motionLab.eases.${value}`) }))}
                value={motion.ease}
                onChange={(value) => change({ ease: value })}
                accessibilityLabel={t('motionLab.ease')}
              />
            ) : (
              <Stepper
                label={t('motionLab.damping')}
                value={motion.damping.toFixed(2)}
                onLess={() => change({ damping: Math.max(0.1, round((motion.damping ?? 1) - 0.05, 0.05)) })}
                onMore={() => change({ damping: Math.min(1, round((motion.damping ?? 1) + 0.05, 0.05)) })}
              />
            )}
            <Stepper
              label={t('motionLab.distance')}
              value={t('motionLab.dp', { dp: Math.round(motion.distance) })}
              onLess={() => change({ distance: Math.max(0, motion.distance - 4) })}
              onMore={() => change({ distance: motion.distance + 4 })}
            />
            <Stepper
              label={t('motionLab.scale')}
              value={motion.scale.toFixed(3)}
              onLess={() => change({ scale: Math.max(0.05, motion.scale - 0.005) })}
              onMore={() => change({ scale: motion.scale + 0.005 })}
            />
            <View style={styles.actions}>
              <Button variant="secondary" icon="repeat" label={t('motionLab.replay')} onPress={replay} />
              <Button variant="ghost" label={t('motionLab.reset')} onPress={reset} />
            </View>
          </>
        )}
      </View>
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s5 },
  stage: { height: STAGE_HEIGHT, borderRadius: radius.md, borderWidth: 2, overflow: 'hidden' },
  card: { ...StyleSheet.absoluteFill, gap: space.s3, padding: space.s5, justifyContent: 'center', overflow: 'hidden' },
  rewardAction: { height: space.s7, borderRadius: radius.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  grow: { flex: 1 },
  value: { minWidth: space.s10, textAlign: 'center' },
  actions: { gap: space.s3 },
});
