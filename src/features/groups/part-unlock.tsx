// Opening a part (design/DESIGN.md §9, "Opening a part: the key turns"): a screen of its own, on a starry night, where the
// padlock animation plays and says what opened. It then fades away to the group. One value on the UI thread drives it.

import { Canvas, Circle, Group, RadialGradient, Skia, Skottie, vec } from '@shopify/react-native-skia';
import type { SkSkottieAnimation } from '@shopify/react-native-skia';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { between } from '@/ui/constellation-reveal';
import { giveFeedback } from '@/ui/feedback';
import { StarField } from '@/ui/star-field';
import { duration, invisible, screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useFrameWatchdog } from '@/ui/use-frame-watchdog';

import padlock from '../../../assets/padlock/Unlock_Padlock.json';

const msOf = (frame: number): number => (frame / padlock.fr) * 1000;

/** The file marks the frame where the lock opens. */
const CLICK = msOf(padlock.markers.find((marker) => marker.cm === 'click')?.tm ?? padlock.op / 2);
const TOTAL = msOf(padlock.op);
/** The open lock leaves in the last moment, so it does not vanish in one frame. */
const FADE_START = TOTAL - duration.base;
/** The screen stays this much longer than the art, so its text can be read. */
const END = TOTAL + duration.slow;

interface Unlock {
  /** Milliseconds since the start, up to the end of the art. */
  time: SharedValue<number>;
  skip: () => void;
}

/**
 * Plays the opening of a part once `active` turns true: says `announcement` to a screen reader, gives the milestone haptic
 * and sound as the lock opens, and calls `onDone` at the end. Null while there is nothing to draw: not active, or reduce
 * motion, where the part simply shows open.
 */
function useUnlock(active: boolean, announcement: string, onDone: () => void): Unlock | null {
  const reduceMotion = useReducedMotion();
  const animated = active && !reduceMotion;
  const time = useSharedValue(0);
  const stopped = useFrameWatchdog(animated);
  const shown = useDerivedValue(() => (stopped.value ? TOTAL : time.value));
  // Kept current without restarting the moment when the screen renders again.
  const latest = useRef({ announcement, onDone });
  useEffect(() => {
    latest.current = { announcement, onDone };
  });
  // What is still to happen, so a skip does it at once.
  const pending = useRef<{ felt: boolean; timers: ReturnType<typeof setTimeout>[] }>({ felt: true, timers: [] });

  const feel = useCallback(() => {
    if (pending.current.felt) return;
    pending.current.felt = true;
    giveFeedback('milestone');
  }, []);

  const finish = useCallback(() => {
    pending.current.timers.forEach(clearTimeout);
    pending.current.timers = [];
    latest.current.onDone();
  }, []);

  useEffect(() => {
    if (!active) return;
    const state = pending.current;
    AccessibilityInfo.announceForAccessibility(latest.current.announcement);
    state.felt = false;
    if (reduceMotion) {
      feel();
      finish();
      return;
    }
    time.set(0);
    time.set(withTiming(TOTAL, { duration: TOTAL, easing: Easing.linear }));
    state.timers = [setTimeout(feel, CLICK), setTimeout(finish, END)];
    return () => {
      state.timers.forEach(clearTimeout);
      state.timers = [];
      cancelAnimation(time);
    };
  }, [active, reduceMotion, time, feel, finish]);

  const skip = useCallback(() => {
    cancelAnimation(time);
    time.set(TOTAL);
    feel();
    finish();
  }, [time, feel, finish]);

  return animated ? { time: shown, skip } : null;
}

/** The violet light behind the lock, whose grays are close to the sky's: its strength at the middle. */
const GLOW_OPACITY = 0.85;

/** Parsing the art costs a few milliseconds, so it is parsed once, the first time a part opens. */
let parsed: SkSkottieAnimation | null | undefined;
const padlockArt = () => (parsed === undefined ? (parsed = Skia.Skottie.Make(JSON.stringify(padlock))) : parsed);

export interface OpenedPart {
  title: string;
  number: number;
  words: number;
}

/**
 * The screen of a part opening, over the group's: night, stars, the padlock and what opened. A tap skips it. `opened` is
 * null while the group is still being read: the night waits, empty, so the group does not show first.
 */
export function PartUnlockScreen({ opened, onDone }: { opened: OpenedPart | null; onDone: () => void }) {
  return (
    <ThemeProvider scheme="dark">
      <Night opened={opened} onDone={onDone} />
    </ThemeProvider>
  );
}

function Night({ opened, onDone }: { opened: OpenedPart | null; onDone: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const title = opened === null ? '' : t('group.opened', { part: opened.number });
  const unlock = useUnlock(opened !== null, title, onDone);

  return (
    <Animated.View
      testID="part-unlock"
      exiting={FadeOut.duration(duration.base)}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.sky }]}
      accessibilityViewIsModal
    >
      <StarField seed="part-unlock" />
      {opened !== null && unlock !== null && (
        <Pressable
          testID="part-unlock-skip"
          onPress={unlock.skip}
          style={styles.content}
          accessibilityRole="button"
          accessibilityLabel={title}
        >
          <Padlock time={unlock.time} />
          <Animated.View entering={FadeIn.duration(duration.base).delay(CLICK)} style={styles.text}>
            <ThemedText variant="title" style={styles.centered}>
              {title}
            </ThemedText>
            <ThemedText variant="body" color="textMuted" style={styles.centered}>
              {opened.title}
            </ThemedText>
            <ThemedText variant="body" color="textMuted" style={styles.centered}>
              {t('group.openedWords', { count: opened.words })}
            </ThemedText>
          </Animated.View>
        </Pressable>
      )}
    </Animated.View>
  );
}

function Padlock({ time }: { time: SharedValue<number> }) {
  const { colors } = useTheme();
  const [side, setSide] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setSide(event.nativeEvent.layout.width);
  const frame = useDerivedValue(() => Math.min(padlock.op - 1, (time.value / 1000) * padlock.fr));
  // On the view, not on a Skia group: Skottie does not take a group's opacity.
  const fading = useAnimatedStyle(() => ({ opacity: 1 - between(time.value, FADE_START, TOTAL) }));
  const art = padlockArt();
  const middle = vec(side / 2, side / 2);

  return (
    <Animated.View
      onLayout={onLayout}
      style={[styles.art, fading]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {side > 0 && art !== null && (
        <>
          {/* Its own canvas: drawn in the art's, the glow vanished from the click on (iOS simulator). */}
          <Canvas style={StyleSheet.absoluteFill}>
            <Circle c={middle} r={side / 2} opacity={GLOW_OPACITY}>
              <RadialGradient c={middle} r={side / 2} colors={[colors.primary, invisible(colors.primary)]} />
            </Circle>
          </Canvas>
          <Canvas style={StyleSheet.absoluteFill}>
            <Group transform={[{ scale: side / padlock.w }]}>
              <Skottie animation={art} frame={frame} />
            </Group>
          </Canvas>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s4, paddingHorizontal: screenGutter },
  art: { width: '70%', aspectRatio: 1 },
  text: { alignItems: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
});
