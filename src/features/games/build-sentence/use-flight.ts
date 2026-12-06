import { useEffect } from 'react';
import type { View } from 'react-native';
import { Easing, useAnimatedRef, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { duration, ease } from '@/ui/theme';

/** Where each tile of a round was last seen on the screen, in window coordinates. Lives as long as the board. */
export type Spots = Map<number, { x: number; y: number }>;

const flightEasing = Easing.bezier(...ease.enter);

/**
 * The flight of a tile between the bank and the answer line (design/DESIGN.md §14). A tile is drawn where it now is and
 * starts from where it was last seen, moving to its place on the UI thread (no flight with reduce motion).
 *
 * `visible` is whether this copy of the tile is the one the learner sees: a bank tile while it is not placed, a line tile
 * while it is mounted. `remember` is called as the tile is pressed, while it still stands where the learner touched it.
 */
export function useFlight(id: number, spots: Spots, visible: boolean) {
  const reduceMotion = useReducedMotion();
  const ref = useAnimatedRef<View>();
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    // One frame on, so the tile has its place in the layout to be measured.
    const frame = requestAnimationFrame(() => {
      ref.current?.measureInWindow((x, y) => {
        const from = spots.get(id);
        spots.set(id, { x, y });
        if (from === undefined || reduceMotion || (from.x === x && from.y === y)) return;
        dx.set(from.x - x);
        dy.set(from.y - y);
        dx.set(withTiming(0, { duration: duration.base, easing: flightEasing }));
        dy.set(withTiming(0, { duration: duration.base, easing: flightEasing }));
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [visible, id, spots, reduceMotion, ref, dx, dy]);

  const remember = () => ref.current?.measureInWindow((x, y) => spots.set(id, { x, y }));
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: dx.value }, { translateY: dy.value }] }));
  return { ref, style, remember };
}
