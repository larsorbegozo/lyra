// Opening a part (design/DESIGN.md §9, "Opening a part: the key turns"): Lars's padlock animation plays over the part's
// sky, and the part's stars sweep in once the lock clicks. One value on the UI thread drives all of it.

import { Canvas, Group, Skia, Skottie } from '@shopify/react-native-skia';
import type { SkSkottieAnimation } from '@shopify/react-native-skia';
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
import { duration } from '@/ui/theme';
import { useFrameWatchdog } from '@/ui/use-frame-watchdog';

import padlock from '../../../assets/padlock/Unlock_Padlock.json';

const msOf = (frame: number): number => (frame / padlock.fr) * 1000;

/** The file marks the frame where the lock opens. */
const CLICK = msOf(padlock.markers.find((marker) => marker.cm === 'click')?.tm ?? padlock.op / 2);
const TOTAL = msOf(padlock.op);
const SWEEP_END = Math.min(TOTAL, CLICK + duration.celebrateMin);
/** The open lock leaves in the last moment, so it does not vanish in one frame. */
const FADE_START = TOTAL - duration.base;

/** When the lock is open: what the screen shows under the sky (the words, the bar) arrives then. */
export const UNLOCK_OPENED_AT = CLICK;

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
  const sweep = useDerivedValue(() => between(shown.value, CLICK, SWEEP_END));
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
    state.timers = [setTimeout(feel, CLICK), setTimeout(finish, TOTAL)];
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

/** Parsing the art costs a few milliseconds, so it is parsed once, the first time a part opens. */
let parsed: SkSkottieAnimation | null | undefined;
const padlockArt = () => (parsed === undefined ? (parsed = Skia.Skottie.Make(JSON.stringify(padlock))) : parsed);

/**
 * The padlock over a part's sky, and a tap anywhere on it to skip. Fills its parent, which must be the sky; the stars are
 * the constellation's, under it. If the art cannot be read, only the stars move.
 */
export function UnlockOverlay({ unlock }: { unlock: PartUnlock }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => setSize(event.nativeEvent.layout);
  const { time } = unlock;
  const frame = useDerivedValue(() => Math.min(padlock.op - 1, (time.value / 1000) * padlock.fr));
  const opacity = useDerivedValue(() => 1 - between(time.value, FADE_START, TOTAL));
  const art = padlockArt();
  // A square as tall as the sky, in its middle.
  const side = size.height;

  return (
    <Pressable
      testID="part-unlock"
      onPress={unlock.skip}
      onLayout={onLayout}
      style={StyleSheet.absoluteFill}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {side > 0 && art !== null && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Group opacity={opacity} transform={[{ translateX: (size.width - side) / 2 }, { scale: side / padlock.w }]}>
            <Skottie animation={art} frame={frame} />
          </Group>
        </Canvas>
      )}
    </Pressable>
  );
}
