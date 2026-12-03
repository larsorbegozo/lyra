import { useCallback } from 'react';
import { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

/** Where a shaking element goes, in dp, and how long each step takes. */
const STEPS = [-6, 6, -4, 4, 0];
const STEP_MS = 40;

/** The short side-to-side of a wrong answer (design/DESIGN.md §14), as an animation for a horizontal offset. */
export const shakeAnimation = () => withSequence(...STEPS.map((x) => withTiming(x, { duration: STEP_MS })));

/**
 * The wrong-answer shake, like `usePop`: `style` goes on an Animated.View and `shake()` plays it, on the UI thread.
 * With reduce motion nothing moves: the X and the color carry it. `shake` is stable, so effects can depend on it.
 */
export function useShake() {
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const shake = useCallback(() => {
    if (!reduceMotion) offset.set(shakeAnimation());
  }, [reduceMotion, offset]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  return { style, shake };
}
