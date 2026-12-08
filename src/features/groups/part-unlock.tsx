// Opening a part (design/DESIGN.md §9, "Opening a part: the key turns"): a screen of its own, on a starry night, where the
// padlock animation plays and says what opened. The open lock stays until the learner goes on to the group.

import { Canvas, Circle, Group, RadialGradient, Skia, Skottie, vec } from '@shopify/react-native-skia';
import type { SkSkottieAnimation } from '@shopify/react-native-skia';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/ui/button';
import { giveFeedback } from '@/ui/feedback';
import { fadeStops, rgbOf } from '@/ui/radial-fade';
import { StarField } from '@/ui/star-field';
import { duration, screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useFrameWatchdog } from '@/ui/use-frame-watchdog';

import padlock from '../../../assets/padlock/Unlock_Padlock.json';

const msOf = (frame: number): number => (frame / padlock.fr) * 1000;

/** The file marks the frame where the lock opens. */
const CLICK = msOf(padlock.markers.find((marker) => marker.cm === 'click')?.tm ?? padlock.op / 2);
const TOTAL = msOf(padlock.op);

/**
 * Plays the opening of a part from the moment it mounts: says `announcement` to a screen reader and gives the milestone
 * haptic and sound as the lock opens. `skip` goes to the end at once. With reduce motion it is at the end from the start.
 */
function useUnlock(announcement: string) {
  const reduceMotion = useReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const time = useSharedValue(reduceMotion ? TOTAL : 0);
  const stopped = useFrameWatchdog(!reduceMotion);
  const shown = useDerivedValue(() => (stopped.value ? TOTAL : time.value));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const feel = useCallback(() => {
    timer.current = null;
    giveFeedback('milestone');
  }, []);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(announcement);
    if (reduceMotion) {
      feel();
      return;
    }
    time.set(withTiming(TOTAL, { duration: TOTAL, easing: Easing.linear }));
    timer.current = setTimeout(feel, CLICK);
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
      cancelAnimation(time);
    };
  }, [announcement, reduceMotion, time, feel]);

  const skip = () => {
    cancelAnimation(time);
    time.set(TOTAL);
    // Felt now if the lock had not opened yet.
    if (timer.current !== null) {
      clearTimeout(timer.current);
      feel();
    }
    setSkipped(true);
  };

  return { time: shown, skip, settled: skipped || reduceMotion };
}

/**
 * The violet light behind the lock: its strength at the middle, how far out it stays
 * solid, and its radius as a share of the art's side. It reaches well past the art and fades along a smooth curve, so no
 * edge shows against the sky.
 */
const GLOW_PEAK = 0.45;
const GLOW_SOLID = 0.1;
const GLOW_REACH = 0.8;

/** Parsing the art costs a few milliseconds, so it is parsed once, the first time a part opens. */
let parsed: SkSkottieAnimation | null | undefined;
const padlockArt = () => (parsed === undefined ? (parsed = Skia.Skottie.Make(JSON.stringify(padlock))) : parsed);

interface OpenedPart {
  title: string;
  number: number;
  words: number;
}

interface PartUnlockProps {
  opened: OpenedPart | null;
  /** True when it opens over a group already in view; arriving with its route, the route's fade is its way in. */
  fadeIn: boolean;
  onDone: () => void;
}

/**
 * The screen of a part opening, over the group's: night, stars, the padlock, what opened and the button that goes on. A
 * tap elsewhere skips to the end. `opened` is null until the group has been read with the part open: the night waits,
 * empty, so the group does not show first.
 */
export function PartUnlockScreen({ opened, fadeIn, onDone }: PartUnlockProps) {
  return (
    <ThemeProvider scheme="dark">
      <Night fadeIn={fadeIn}>{opened !== null && <Opening opened={opened} onDone={onDone} />}</Night>
    </ThemeProvider>
  );
}

function Night({ fadeIn, children }: { fadeIn: boolean; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Animated.View
      testID="part-unlock"
      entering={fadeIn ? FadeIn.duration(duration.slow) : undefined}
      exiting={FadeOut.duration(duration.base)}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.sky }]}
      accessibilityViewIsModal
    >
      <StarField seed="part-unlock" />
      {children}
    </Animated.View>
  );
}

function Opening({ opened, onDone }: { opened: OpenedPart; onDone: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const title = t('group.opened', { part: opened.number });
  const { time, skip, settled } = useUnlock(title);
  // What waits for the lock to open. Keyed by this where used, so a skip mounts it again without the wait.
  const stage = settled ? 'now' : 'at-click';
  const entering = FadeIn.duration(duration.base).delay(settled ? 0 : CLICK);

  return (
    <>
      <Pressable testID="part-unlock-skip" onPress={skip} style={styles.content} accessible={false}>
        <Animated.View key={`title-${stage}`} entering={entering}>
          <ThemedText variant="display" color="star" style={styles.centered}>
            {title}
          </ThemedText>
        </Animated.View>
        <Padlock time={time} />
        <Animated.View key={stage} entering={entering} style={styles.text}>
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {opened.title}
          </ThemedText>
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {t('group.openedWords', { count: opened.words })}
          </ThemedText>
        </Animated.View>
      </Pressable>
      <Animated.View key={stage} entering={entering} style={[styles.footer, { paddingBottom: insets.bottom + space.s3 }]}>
        <Button variant="primary" label={t('group.next')} onPress={onDone} />
      </Animated.View>
    </>
  );
}

function Padlock({ time }: { time: SharedValue<number> }) {
  const { colors } = useTheme();
  const [side, setSide] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setSide(event.nativeEvent.layout.width);
  const frame = useDerivedValue(() => Math.min(padlock.op - 1, (time.value / 1000) * padlock.fr));
  const art = padlockArt();
  const radius = side * GLOW_REACH;
  const middle = vec(radius, radius);
  const glow = fadeStops(16, GLOW_SOLID, rgbOf(colors.primary), GLOW_PEAK);
  /** How far the glow's canvas sticks out of the art's box on each side. */
  const spill = side / 2 - radius;

  return (
    <View
      onLayout={onLayout}
      style={styles.art}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {side > 0 && art !== null && (
        <>
          {/* Its own canvas: drawn in the art's, the glow vanished from the click on (iOS simulator). */}
          <Canvas style={[styles.glow, { top: spill, left: spill, width: radius * 2, height: radius * 2 }]}>
            <Circle c={middle} r={radius}>
              <RadialGradient c={middle} r={radius} colors={glow.colors} positions={glow.positions} />
            </Circle>
          </Canvas>
          <Canvas style={StyleSheet.absoluteFill}>
            <Group transform={[{ scale: side / padlock.w }]}>
              <Skottie animation={art} frame={frame} />
            </Group>
          </Canvas>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s4, paddingHorizontal: screenGutter },
  art: { width: '70%', aspectRatio: 1 },
  glow: { position: 'absolute' },
  text: { alignItems: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
  footer: { paddingHorizontal: screenGutter },
});
