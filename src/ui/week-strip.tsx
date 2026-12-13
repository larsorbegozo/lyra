import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { WeekDay } from '@/core/stats';

import { Flame } from './icon';
import { MotionSprite } from './motion-sprite';
import { size, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

const PIXEL_FLAME = require('../../assets/motion/streak.webp');
const PIXEL_FLAME_STILL = require('../../assets/motion/still/streak.png');
/** A day without a session, gone by or still to come. */
const UNLIT_OPACITY = 0.3;

export interface WeekStripDay {
  key: string;
  /** The weekday's initial in the interface language. */
  initial: string;
  status: WeekDay['status'];
}

/**
 * A week of the streak, a column per day (design/DESIGN.md §11, WeekStrip). Decoration: the block it belongs to says the
 * same in words. With `today`, the key of today's column, every day is a pixel-art flame and today's burns.
 */
export function WeekStrip({ days, today }: { days: readonly WeekStripDay[]; today?: string }) {
  return (
    <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {days.map((day) => (
        <View key={day.key} style={styles.day}>
          <View style={styles.mark}>
            {today === undefined ? (
              <Mark status={day.status} />
            ) : (
              <PixelMark status={day.status} today={day.key === today} />
            )}
          </View>
          <ThemedText variant="caption" color={day.status === 'pending' ? 'text' : 'textMuted'}>
            {day.initial}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** The streak screen's marks: the same flame for every day, dim when the day has no session. */
function PixelMark({ status, today }: { status: WeekStripDay['status']; today: boolean }) {
  if (today) return <MotionSprite moving={PIXEL_FLAME} still={PIXEL_FLAME_STILL} width={size.iconMd} />;
  return <Image source={PIXEL_FLAME_STILL} style={[styles.flame, status !== 'counted' && styles.unlit]} />;
}

/** A lit flame, a ring for today still to count, or a dot: a neutral one for a day gone by, never a cross. */
function Mark({ status }: { status: WeekStripDay['status'] }) {
  const { colors } = useTheme();
  if (status === 'counted') return <Flame lit />;
  if (status === 'pending') return <View style={[styles.ring, { borderColor: colors.primary }]} />;
  return <View style={[styles.dot, { backgroundColor: status === 'missed' ? colors.textMuted : colors.border }]} />;
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: space.s1 },
  mark: { width: size.iconMd, height: size.iconMd, alignItems: 'center', justifyContent: 'center' },
  ring: { width: size.iconMd, height: size.iconMd, borderRadius: size.iconMd / 2, borderWidth: 2 },
  flame: { width: size.iconMd, height: size.iconMd },
  unlit: { opacity: UNLIT_OPACITY },
  dot: { width: space.s2, height: space.s2, borderRadius: space.s1 },
});
