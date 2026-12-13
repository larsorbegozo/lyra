import { useState } from 'react';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useFrameWatchdog } from './use-frame-watchdog';

/**
 * The frame watchdog (design/DESIGN.md §6) as React state, for what React has to stop: a video or an animated image.
 * True while frames are too slow.
 */
export function useSlowFrames(active: boolean): boolean {
  const stopped = useFrameWatchdog(active);
  const [slow, setSlow] = useState(false);
  useAnimatedReaction(
    () => stopped.value,
    (value, previous) => {
      if (value !== previous) scheduleOnRN(setSlow, value);
    },
  );
  return slow;
}
