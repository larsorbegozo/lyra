import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/ui/icon';
import { duration, spring, useTheme } from '@/ui/theme';

/** How far the ring around a new seal spreads, in seals. */
const RING_SPREAD = 2;

/**
 * The green check a completed quest wears (design/DESIGN.md §14, Misiones). One that is done and was not when it was
 * last seen arrives once its bar has filled: it pops in as a ring spreads from it. With reduce motion it fades in.
 */
export function QuestSeal({ done, wasDone, under }: { done: boolean; wasDone: boolean; under?: ReactNode }) {
  const { colors, radius, size } = useTheme();
  const reduceMotion = useReducedMotion();
  // What was already seen done starts in place.
  const [startsDone] = useState(done && wasDone);
  const arrival = useSharedValue(startsDone ? 1 : 0);
  const ring = useSharedValue(1);

  useEffect(() => {
    if (!done) {
      arrival.set(0);
      return;
    }
    if (startsDone) return;
    if (reduceMotion) {
      arrival.set(withTiming(1, { duration: duration.fast, reduceMotion: ReduceMotion.Never }));
      return;
    }
    const afterTheBar = spring.settle.duration;
    arrival.set(withDelay(afterTheBar, withSpring(1, spring.pop)));
    ring.set(0);
    ring.set(withDelay(afterTheBar, withTiming(1, { duration: duration.celebrateMin })));
  }, [done, startsDone, reduceMotion, arrival, ring]);

  const sealStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, arrival.value), transform: [{ scale: arrival.value }] }));
  const underStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, arrival.value) }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.value === 0 ? 0 : 1 - ring.value,
    transform: [{ scale: 1 + ring.value * (RING_SPREAD - 1) }],
  }));
  const round = { width: size.questSeal, height: size.questSeal, borderRadius: radius.pill };

  return (
    <View style={[styles.centered, { width: size.questSeal, height: size.questSeal }]}>
      {under !== undefined && <Animated.View style={underStyle}>{under}</Animated.View>}
      {done && (
        <>
          <Animated.View style={[styles.over, round, { borderWidth: size.questBorder, borderColor: colors.correct }, ringStyle]} />
          <Animated.View style={[styles.over, styles.centered, round, { backgroundColor: colors.correct }, sealStyle]}>
            <Icon name="check" color={colors.surface} size={size.iconSm} />
          </Animated.View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', justifyContent: 'center' },
  over: { position: 'absolute' },
});
