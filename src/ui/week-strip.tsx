import { StyleSheet, View } from 'react-native';

import type { WeekDay } from '@/core/stats';

import { Flame } from './icon';
import { size, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

export interface WeekStripDay {
  key: string;
  /** The weekday's initial in the interface language. */
  initial: string;
  status: WeekDay['status'];
}

/**
 * A week of the streak, a column per day (design/DESIGN.md §11, WeekStrip). Decoration: the block it belongs to says the
 * same in words.
 */
export function WeekStrip({ days }: { days: readonly WeekStripDay[] }) {
  return (
    <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {days.map((day) => (
        <View key={day.key} style={styles.day}>
          <View style={styles.mark}>
            <Mark status={day.status} />
          </View>
          <ThemedText variant="caption" color={day.status === 'pending' ? 'text' : 'textMuted'}>
            {day.initial}
          </ThemedText>
        </View>
      ))}
    </View>
  );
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
  dot: { width: space.s2, height: space.s2, borderRadius: space.s1 },
});
