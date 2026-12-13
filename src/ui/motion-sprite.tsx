import { Image } from 'expo-image';
import type { ImageSource } from 'expo-image';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useAnimatedReaction, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useFrameWatchdog } from './use-frame-watchdog';

export interface MotionArt {
  /** An animated WebP: a loop, or a file that plays once and stays on its last frame. */
  moving: ImageSource | number;
  /** Its PNG, for reduce motion and for a phone that cannot keep up. */
  still: ImageSource | number;
}

interface MotionSpriteProps extends MotionArt {
  /** In dp. */
  width: number;
  /** In dp; a square when left out. */
  height?: number;
  /** Stays empty this long, so a file that plays once starts when its place is on screen. */
  startAfterMs?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * A pixel-art animation (design/DESIGN.md §10). Ambient motion: it shows its still with reduce motion and while frames
 * average over 22 ms (§6).
 */
export function MotionSprite({ moving, still, width, height = width, startAfterMs = 0, style }: MotionSpriteProps) {
  const reduceMotion = useReducedMotion();
  const stopped = useFrameWatchdog(!reduceMotion);
  const [slow, setSlow] = useState(false);
  useAnimatedReaction(
    () => stopped.value,
    (value, previous) => {
      if (value !== previous) scheduleOnRN(setSlow, value);
    },
  );
  const [started, setStarted] = useState(reduceMotion || startAfterMs === 0);
  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setStarted(true), startAfterMs);
    return () => clearTimeout(timer);
  }, [started, startAfterMs]);
  return (
    <View
      style={[{ width, height }, style]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {started && <Image source={reduceMotion || slow ? still : moving} style={{ width, height }} />}
    </View>
  );
}
