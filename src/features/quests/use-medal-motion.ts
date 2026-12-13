import { useIsFocused } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { useSlowFrames } from '@/ui/use-slow-frames';

/** Whether the Logros overlays loop: in view, motion allowed and the phone keeping up (design/DESIGN.md §6). */
export function useMedalMotion(shown: boolean): boolean {
  const reduceMotion = useReducedMotion();
  const active = useIsFocused() && shown && !reduceMotion;
  const slow = useSlowFrames(active);
  return active && !slow;
}
