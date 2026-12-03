import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, ease } from '@/ui/theme';

/**
 * A screen that leaves with its content still on it (design/DESIGN.md §13): closing it (its button, Android back) first
 * slides it down, or fades it with reduce motion, and only then takes it off the stack. Android's own closing animation
 * can start after the screen's content is already gone, which reads as a hard cut. The route must be see-through
 * (`_layout.tsx`), so the screen below shows as this one moves.
 */
export function SlidesAway({ children }: { children: ReactNode }) {
  const navigation = useNavigation();
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const [phase, setPhase] = useState<'open' | 'leaving' | 'gone'>('open');
  const finishClosing = useRef<() => void>(() => {});
  const away = useSharedValue(0);

  usePreventRemove(phase !== 'gone', ({ repeat }) => {
    if (phase !== 'open') return;
    finishClosing.current = repeat;
    // The screen is already out of view when it is removed, so the navigator has nothing left to animate.
    navigation.setOptions({ animation: 'none' });
    setPhase('leaving');
    const timing = reduceMotion
      ? { duration: duration.fast, reduceMotion: ReduceMotion.Never }
      : { duration: duration.base, easing: Easing.bezier(...ease.exit) };
    away.set(
      withTiming(1, timing, () => {
        'worklet';
        scheduleOnRN(setPhase, 'gone');
      }),
    );
  });

  useEffect(() => {
    if (phase === 'gone') finishClosing.current();
  }, [phase]);

  const style = useAnimatedStyle(() =>
    reduceMotion ? { opacity: 1 - away.get() } : { transform: [{ translateY: away.get() * height }] },
  );
  return <Animated.View style={[styles.screen, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
