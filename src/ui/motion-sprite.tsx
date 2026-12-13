import { Image } from 'expo-image';
import type { ImageSource } from 'expo-image';
import { useState } from 'react';
import { useAnimatedReaction, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useFrameWatchdog } from './use-frame-watchdog';

interface MotionSpriteProps {
  /** A looping animated WebP. */
  moving: ImageSource | number;
  /** Its PNG, for reduce motion and for a phone that cannot keep up. */
  still: ImageSource | number;
  /** The width and height in dp. */
  size: number;
}

/**
 * A looping pixel-art animation (design/DESIGN.md §10). Ambient motion: it shows its still with reduce motion and while
 * frames average over 22 ms (§6).
 */
export function MotionSprite({ moving, still, size }: MotionSpriteProps) {
  const reduceMotion = useReducedMotion();
  const stopped = useFrameWatchdog(!reduceMotion);
  const [slow, setSlow] = useState(false);
  useAnimatedReaction(
    () => stopped.value,
    (value, previous) => {
      if (value !== previous) scheduleOnRN(setSlow, value);
    },
  );
  return <Image source={reduceMotion || slow ? still : moving} style={{ width: size, height: size }} />;
}
