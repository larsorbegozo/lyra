import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { WeekDay } from '@/core/stats';

import { Flame } from './icon';
import { MotionSprite } from './motion-sprite';
import { PACK_ICONS } from './pack-icons';
import { radius, size, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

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
 * same in words. With `today`, the key of today's column, the week sits in a panel, every day is a pixel-art flame and today's
 * column is framed, its flame burning.
 */
export function WeekStrip({ days, today }: { days: readonly WeekStripDay[]; today?: string }) {
  const { colors } = useTheme();
  const panel = today !== undefined;
  return (
    <View style={[styles.week, panel && [styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {days.map((day) => (
        <View
          key={day.key}
          style={[styles.day, panel && styles.framed, day.key === today && { borderColor: colors.starText, backgroundColor: colors.surfaceSunken }]}
        >
          <View style={styles.mark}>
            {today === undefined ? (
              <Mark status={day.status} />
            ) : (
              <PixelMark status={day.status} today={day.key === today} />
            )}
          </View>
          <ThemedText variant="caption" color={day.status === 'pending' || (panel && day.status === 'counted') ? 'text' : 'textMuted'}>
            {day.initial}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** The streak screen's marks: the same flame for every day, dim when the day has no session. */
function PixelMark({ status, today }: { status: WeekStripDay['status']; today: boolean }) {
  if (today) return <MotionSprite {...PACK_ICONS.flame} width={size.iconMd} />;
  return <Image source={PACK_ICONS.flame.still} style={[styles.flame, status !== 'counted' && styles.unlit]} />;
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
  panel: { padding: space.s2, borderWidth: 1, borderRadius: radius.lg },
  framed: { paddingVertical: space.s2, borderWidth: 2, borderColor: 'transparent', borderRadius: radius.md },
  mark: { width: size.iconMd, height: size.iconMd, alignItems: 'center', justifyContent: 'center' },
  ring: { width: size.iconMd, height: size.iconMd, borderRadius: size.iconMd / 2, borderWidth: 2 },
  flame: { width: size.iconMd, height: size.iconMd },
  unlit: { opacity: UNLIT_OPACITY },
  dot: { width: space.s2, height: space.s2, borderRadius: space.s1 },
});
