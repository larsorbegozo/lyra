import { withSpring } from 'react-native-reanimated';
import type { EntryAnimationsValues, LayoutAnimation } from 'react-native-reanimated';

import { spring } from './theme';

/** A sheet coming in: it slides up from below its own height with `springSoft` (no wobble). */
export function slideUpSoft(values: EntryAnimationsValues): LayoutAnimation {
  'worklet';
  return {
    initialValues: { transform: [{ translateY: values.targetHeight }] },
    animations: { transform: [{ translateY: withSpring(0, spring.soft) }] },
  };
}
