import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

/** Animation stops if frames average slower than this over a second: below 45 fps (design/DESIGN.md §6). */
const SLOW_FRAME_MS = 22;

/**
 * A flag that turns true, and stays true, once frames average slower than 22 ms over one second while `active`. Ambient
 * and celebration animation read it and settle on their final state instead of dropping frames.
 */
export function useFrameWatchdog(active: boolean): SharedValue<boolean> {
  const stopped = useSharedValue(false);
  const elapsed = useSharedValue(0);
  const frames = useSharedValue(0);

  useFrameCallback((frame) => {
    if (!active || stopped.value || frame.timeSincePreviousFrame === null) return;
    elapsed.value += frame.timeSincePreviousFrame;
    frames.value += 1;
    if (elapsed.value < 1000) return;
    if (elapsed.value / frames.value > SLOW_FRAME_MS) {
      stopped.value = true;
    }
    elapsed.value = 0;
    frames.value = 0;
  });

  return stopped;
}
