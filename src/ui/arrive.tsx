import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { arriveStaggered, duration, ease, space } from './theme';

/**
 * How long the entrances of a screen wait before the first block. A screen that opens over another provides it
 * (`motionLayout`), so its blocks do not arrive while it is still far from its place and go unseen.
 */
export const ArrivalWait = createContext(0);

/**
 * False while a screen that opens over another is still arriving, true at once anywhere else. A screen with a lot to
 * draw waits for it, so drawing does not cost the way in its frames, and then gives its blocks no further wait.
 */
export function useSlidIn(): boolean {
  const sliding = use(ArrivalWait) > 0;
  const [slid, setSlid] = useState(false);
  useEffect(() => {
    if (!sliding) return;
    const timer = setTimeout(() => setSlid(true), duration.screen);
    return () => clearTimeout(timer);
  }, [sliding]);
  return slid || !sliding;
}

/**
 * When the block at `index` starts arriving, and how far it rises (design/DESIGN.md §6, Entrances): the first
 * `arriveStaggered` blocks come one after another; any after them only fade in, as the last staggered one starts.
 */
export function arrivalOf(index: number): { delay: number; rise: number } {
  return index < arriveStaggered
    ? { delay: index * duration.arriveStep, rise: space.s3 }
    : { delay: (arriveStaggered - 1) * duration.arriveStep, rise: 0 };
}

/**
 * The entrance of one block of a screen (design/DESIGN.md §6, Entrances): it rises and fades in when it first mounts,
 * after the blocks above it. A tab stays mounted, so there that is once per run of the app. With reduce motion it only
 * fades.
 */
export function Arrive({ index, fill = false, children }: { index: number; fill?: boolean; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const wait = use(ArrivalWait);
  const { delay, rise } = arrivalOf(index);
  const entering = reduceMotion
    ? FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(duration.base)
        .delay(wait + delay)
        .easing(Easing.bezier(...ease.enter))
        .withInitialValues({ transform: [{ translateY: rise }] });
  return (
    // `fill` for a block that must stretch, such as a medal as tall as the tallest in its row.
    <Animated.View entering={entering} style={fill && styles.fill}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flexGrow: 1 } });
