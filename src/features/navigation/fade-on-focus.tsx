import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { duration } from '@/ui/theme';

interface FadeOnFocusProps {
  /** Whether to fade at all: only with reduce motion, where the pager does not slide on a press. */
  active: boolean;
  children: ReactNode;
}

/** Fades a tab's screen in each time it comes into view, so nothing appears in one frame (design/DESIGN.md §6). */
export function FadeOnFocus({ active, children }: FadeOnFocusProps) {
  const focused = useIsFocused();
  const opacity = useSharedValue(1);
  const wasFocused = useRef(focused);

  useEffect(() => {
    if (active && focused && !wasFocused.current) {
      opacity.set(0);
      // A fade is what reduce motion asks for, so it is not skipped by it.
      opacity.set(withTiming(1, { duration: duration.fast, reduceMotion: ReduceMotion.Never }));
    }
    wasFocused.current = focused;
  }, [active, focused, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.screen, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
