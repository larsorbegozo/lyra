import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import type { WeekDay } from '@/core/stats';

import { StreakFlame } from './streak-flame';
import { size, space, spring, useTheme } from './theme';
import { ThemedText } from './themed-text';

export interface WeekStripDay {
  key: string;
  /** The weekday's initial in the interface language. */
  initial: string;
  status: WeekDay['status'];
  /** Days in a row the streak had reached, which pick the flame. */
  streak: number;
}

interface WeekStripProps {
  days: readonly WeekStripDay[];
  /** The day whose flame lights up last, and how long it waits. */
  today: string | undefined;
  lightAfterMs: number;
}

/**
 * A week of the streak, a column per day (design/DESIGN.md §11, WeekStrip). Decoration: the block it belongs to says the
 * same in words.
 */
export function WeekStrip({ days, today, lightAfterMs }: WeekStripProps) {
  return (
    <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {days.map((day) => (
        <View key={day.key} style={styles.day}>
          <View style={styles.mark}>
            {day.status !== 'counted' ? (
              <Dot />
            ) : day.key === today ? (
              <Igniting afterMs={lightAfterMs}>
                <StreakFlame days={day.streak} size={size.iconMd} moving />
              </Igniting>
            ) : (
              <StreakFlame days={day.streak} size={size.iconMd} />
            )}
          </View>
          <ThemedText variant="caption" color="textMuted">
            {day.initial}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** Grows from nothing once its wait is over (already there with reduce motion). */
function Igniting({ afterMs, children }: { afterMs: number; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (!reduceMotion) scale.set(withDelay(afterMs, withSpring(1, spring.pop)));
  }, [afterMs, reduceMotion, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** A day without a flame: a neutral dot, never a cross. */
function Dot() {
  const { colors } = useTheme();
  return <View style={[styles.dot, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: space.s1 },
  mark: { width: size.iconMd, height: size.iconMd, alignItems: 'center', justifyContent: 'center' },
  dot: { width: space.s2, height: space.s2, borderRadius: space.s1 },
});
