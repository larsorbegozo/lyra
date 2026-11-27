import { useCallback } from 'react';
import { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring } from './theme';

/** Size a popping element starts from (it springs back to 1 with an overshoot). */
const POP_FROM = 0.92;

/**
 * The `springPop` of design/DESIGN.md §6: `style` goes on an Animated.View and `pop()` plays it, on the UI thread. With
 * reduce motion nothing moves. `pop` is stable, so effects can depend on it.
 */
export function usePop() {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const pop = useCallback(() => {
    if (reduceMotion) return;
    scale.set(POP_FROM);
    scale.set(withSpring(1, spring.pop));
  }, [reduceMotion, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return { style, pop };
}
