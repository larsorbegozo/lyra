import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { duration, ease, space } from '@/ui/theme';

/** Each block comes in this long after the one above it. */
const STEP_MS = 60;

/**
 * The entrance of a block of Misiones, or of a medal on the achievements screen (design/DESIGN.md §14): it rises and
 * fades in when it first appears, after the ones above it. The tab stays mounted, so there that is once per run of the
 * app. With reduce motion it only fades.
 */
export function Arrive({ index, fill = false, children }: { index: number; fill?: boolean; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const entering = reduceMotion
    ? FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(duration.base)
        .delay(index * STEP_MS)
        .easing(Easing.bezier(...ease.enter))
        .withInitialValues({ transform: [{ translateY: space.s3 }] });
  return (
    // `fill` for a medal, which is as tall as the tallest in its row.
    <Animated.View entering={entering} style={fill && styles.fill}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flexGrow: 1 } });
