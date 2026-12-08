import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useAmbientInView, useAmbientScope } from './ambient-scope';

/** Animation stops if frames average slower than this over a second: below 45 fps (design/DESIGN.md §6). */
const SLOW_FRAME_MS = 22;
/** A gap this long means the app was suspended, not that a frame was slow. */
const SUSPENDED_MS = 1000;

/**
 * A flag that turns true once frames average slower than 22 ms over one second while `active`. Ambient
 * and celebration animation read it and settle on their final state instead of dropping frames. Inside an
 * `AmbientScope` the flag is the screen's shared one, and nothing is measured while the screen is not in view. It stays
 * true unless that scope retries.
 */
export function useFrameWatchdog(active: boolean): SharedValue<boolean> {
  const scope = useAmbientScope();
  const own = useSharedValue(false);
  const stopped = scope?.stopped ?? own;
  const inView = useAmbientInView();
  const measuring = active && inView;
  const elapsed = useSharedValue(0);
  const frames = useSharedValue(0);

  useFrameCallback((frame) => {
    // While stopped nothing counts, so a screen that tries again is judged on fresh frames.
    if (!measuring || stopped.value) {
      elapsed.value = 0;
      frames.value = 0;
      return;
    }
    const delta = frame.timeSincePreviousFrame;
    if (delta === null || delta > SUSPENDED_MS) return;
    elapsed.value += delta;
    frames.value += 1;
    if (elapsed.value < 1000) return;
    if (elapsed.value / frames.value > SLOW_FRAME_MS) {
      stopped.set(true);
    }
    elapsed.value = 0;
    frames.value = 0;
  });

  return stopped;
}
