import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { arriveStaggered, duration, ease, space } from './theme';

/**
 * When the block at `index` starts arriving, and whether it rises (design/DESIGN.md §6, Entrances): the first
 * `arriveStaggered` blocks come one after another; any after them only fade in, as the last staggered one starts.
 */
export function arrivalOf(index: number): { delay: number; rises: boolean } {
  const rises = index < arriveStaggered;
  const place = rises ? Math.max(0, index) : arriveStaggered - 1;
  return { delay: place * duration.arriveStep, rises };
}

/**
 * The entrance of one block of a screen (design/DESIGN.md §6, Entrances): it rises and fades in when it first mounts,
 * after the blocks above it. A tab stays mounted, so there that is once per run of the app. With reduce motion it only
 * fades.
 */
export function Arrive({ index, fill = false, children }: { index: number; fill?: boolean; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const { delay, rises } = arrivalOf(index);
  const entering = reduceMotion
    ? FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never)
    : rises
      ? FadeInDown.duration(duration.base)
          .delay(delay)
          .easing(Easing.bezier(...ease.enter))
          .withInitialValues({ transform: [{ translateY: space.s3 }] })
      : FadeIn.duration(duration.base).delay(delay).easing(Easing.bezier(...ease.enter));
  return (
    // `fill` for a block that must stretch, such as a medal as tall as the tallest in its row.
    <Animated.View entering={entering} style={fill && styles.fill}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flexGrow: 1 } });
