// Opening a part (design/DESIGN.md §9, "Opening a part: the key turns"): a key slides into a lock over the part's sky,
// turns, the lock opens, and the part's stars sweep in. One value on the UI thread drives all of it.

import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { between } from '@/ui/constellation-reveal';
import { giveFeedback } from '@/ui/feedback';
import { ICON_FILL_OPACITY, ICON_STROKE_WIDTH, iconShape } from '@/ui/icon';
import { duration, useTheme } from '@/ui/theme';
import { useFrameWatchdog } from '@/ui/use-frame-watchdog';

interface Step {
  start: number;
  end: number;
}

const after = (step: Step, length: number): Step => ({ start: step.end, end: step.end + length });

// The steps, in ms from the start.
const KEY_IN: Step = { start: 0, end: duration.slow };
const TURN = after(KEY_IN, duration.base);
const OPEN = after(TURN, duration.base);
const FADE = after(OPEN, duration.base);
const SWEEP = after(OPEN, duration.celebrateMin);
const LOCK_IN: Step = { start: 0, end: duration.fast };
/** The ring of light widens from the moment the lock opens until lock and key are gone. */
const RING: Step = { start: OPEN.start, end: FADE.end };
const TOTAL = Math.max(FADE.end, SWEEP.end);

/** When the lock is open: what the screen shows under the sky (the words, the bar) arrives then. */
export const UNLOCK_OPENED_AT = OPEN.end;

export interface PartUnlock {
  /** Milliseconds since the start, up to the end. */
  time: SharedValue<number>;
  /** The stars' sweep, from 0 to 1. */
  sweep: SharedValue<number>;
  skip: () => void;
}

/**
 * Plays the opening of a part once `active` turns true: says `announcement` to a screen reader, gives the milestone haptic
 * and sound as the lock opens, and calls `onDone` at the end. Null while there is nothing to draw: not active, or reduce
 * motion, where the part simply shows open.
 */
export function usePartUnlock(active: boolean, announcement: string, onDone: () => void): PartUnlock | null {
  const reduceMotion = useReducedMotion();
  const animated = active && !reduceMotion;
  const time = useSharedValue(0);
  const stopped = useFrameWatchdog(animated);
  const shown = useDerivedValue(() => (stopped.value ? TOTAL : time.value));
  const sweep = useDerivedValue(() => between(shown.value, SWEEP.start, SWEEP.end));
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
    state.timers = [setTimeout(feel, OPEN.start), setTimeout(finish, TOTAL)];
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

  return animated ? { time: shown, sweep, skip } : null;
}

const KEY = iconShape('key');
const LOCK = iconShape('lock');
/** The lock and key are drawn this many times their icon's size. */
const SCALE = 2;
/** On the icons' 24dp grid: the middle of the lock, where the key's tip goes, and the key's tip. */
const LOCK_MIDDLE = { x: 12, y: 14 };
const KEYHOLE = { x: 12, y: 15.25 };
const KEY_TIP = { x: 19, y: 4.5 };
/** The icon's key points up and to the right; turned this much it points right, into the lock. */
const KEY_LEVEL = Math.PI / 4;
/** How far the shackle lifts, on the grid. */
const SHACKLE_LIFT = 3;
/** How much lock and key grow as they fade. */
const GROW = 0.15;
const RING_OPACITY = 0.6;

const easeOut = (t: number): number => {
  'worklet';
  return 1 - (1 - t) ** 3;
};
const easeInOut = (t: number): number => {
  'worklet';
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};
/** Goes a little past the end and comes back: the shackle springs open. */
const easeOutBack = (t: number): number => {
  'worklet';
  const overshoot = 1.7;
  return 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
};

/**
 * The lock and key over a part's sky, and a tap anywhere on it to skip. Fills its parent, which must be the sky; the
 * stars are the constellation's, under it.
 */
export function UnlockOverlay({ unlock }: { unlock: PartUnlock }) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => setSize(event.nativeEvent.layout);
  const middle = { x: size.width / 2, y: size.height / 2 };
  const keyhole = {
    x: middle.x + (KEYHOLE.x - LOCK_MIDDLE.x) * SCALE,
    y: middle.y + (KEYHOLE.y - LOCK_MIDDLE.y) * SCALE,
  };
  const slide = size.width * 0.3;
  const reach = Math.hypot(size.width, size.height) / 2;
  const { time } = unlock;

  const whole = useDerivedValue(() => {
    const fade = between(time.value, FADE.start, FADE.end);
    return {
      opacity: between(time.value, LOCK_IN.start, LOCK_IN.end) * (1 - fade),
      transform: [{ scale: 1 + GROW * easeOut(fade) }],
    };
  });
  const wholeOpacity = useDerivedValue(() => whole.value.opacity);
  const wholeTransform = useDerivedValue(() => whole.value.transform);
  const shackle = useDerivedValue(() => [
    { translateY: -SHACKLE_LIFT * easeOutBack(between(time.value, OPEN.start, OPEN.end)) },
  ]);
  const key = useDerivedValue(() => {
    const turned = easeInOut(between(time.value, TURN.start, TURN.end));
    return [
      { translateX: keyhole.x - slide * (1 - easeOut(between(time.value, KEY_IN.start, KEY_IN.end))) },
      { translateY: keyhole.y },
      // A turn seen from the front: the key flattens to its stem and comes back the other way up.
      { scaleY: Math.cos(Math.PI * turned) },
      { scale: SCALE },
      { rotate: KEY_LEVEL },
      { translateX: -KEY_TIP.x },
      { translateY: -KEY_TIP.y },
    ];
  });
  const ring = useDerivedValue(() => between(time.value, RING.start, RING.end));
  const ringRadius = useDerivedValue(() => reach * easeOut(ring.value));
  const ringOpacity = useDerivedValue(() => (ring.value > 0 ? RING_OPACITY * (1 - ring.value) : 0));

  return (
    <Pressable
      testID="part-unlock"
      onPress={unlock.skip}
      onLayout={onLayout}
      style={StyleSheet.absoluteFill}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {size.width > 0 && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Circle
            cx={keyhole.x}
            cy={keyhole.y}
            r={ringRadius}
            color={colors.star}
            opacity={ringOpacity}
            style="stroke"
            strokeWidth={ICON_STROKE_WIDTH}
          />
          <Group origin={middle} transform={wholeTransform} opacity={wholeOpacity}>
            <Group
              transform={[
                { translateX: middle.x - LOCK_MIDDLE.x * SCALE },
                { translateY: middle.y - LOCK_MIDDLE.y * SCALE },
                { scale: SCALE },
              ]}
            >
              {LOCK.fill !== undefined && <Path path={LOCK.fill} color={colors.starlight} opacity={ICON_FILL_OPACITY} />}
              <Path {...strokeOf(LOCK.strokes[0])} color={colors.starlight} />
              <Group transform={shackle}>
                <Path {...strokeOf(LOCK.strokes[1])} color={colors.starlight} />
              </Group>
            </Group>
            <Group transform={key}>
              {KEY.fill !== undefined && <Path path={KEY.fill} color={colors.star} opacity={ICON_FILL_OPACITY} />}
              {KEY.strokes.map((path) => (
                <Path key={path} {...strokeOf(path)} color={colors.star} />
              ))}
            </Group>
          </Group>
        </Canvas>
      )}
    </Pressable>
  );
}

const strokeOf = (path: string | undefined) => ({
  path: path ?? '',
  style: 'stroke' as const,
  strokeWidth: ICON_STROKE_WIDTH,
  strokeCap: 'round' as const,
  strokeJoin: 'round' as const,
});
