import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { activityCalendar, activityLevel } from '@/core/stats';
import { space, useTheme } from '@/ui/theme';

/** Weeks the calendar shows. */
export const CALENDAR_WEEKS = 12;
const CELL = 20;
const CELL_GAP = space.s1;

interface ActivityCalendarProps {
  /** Answers per local date. */
  activity: ReadonlyMap<string, number>;
  /** The learner's local date. */
  today: string;
}

/**
 * The last 12 weeks, one square per day, a column per week (Monday at the top). A darker square is a busier day. The
 * grid is decoration for the eye; a screen reader hears one sentence about it instead of 84 squares.
 */
export function ActivityCalendar({ activity, today }: ActivityCalendarProps) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const grid = activityCalendar(activity, today, CALENDAR_WEEKS);
  const activeDays = grid.flat().filter((day) => day !== null && day.count > 0).length;
  // The levels share one hue and differ in strength: none, a tint, half, full.
  const fills = [colors.surfaceSunken, colors.primarySoft, colors.primary, colors.primary] as const;
  const opacities = [1, 1, 0.5, 1] as const;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('stats.calendarLabel', { weeks: CALENDAR_WEEKS, count: activeDays })}
      style={styles.grid}
    >
      {grid.map((week) => (
        <View key={week[0]?.date ?? 'empty'} style={styles.week}>
          {week.map((day, row) => {
            if (day === null) return <View key={row} style={styles.cell} />;
            const level = activityLevel(day.count);
            return (
              <View
                key={day.date}
                style={[
                  styles.cell,
                  { borderRadius: radius.sm / 2, backgroundColor: fills[level], opacity: opacities[level] },
                ]}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: CELL_GAP, alignSelf: 'flex-start' },
  week: { gap: CELL_GAP },
  cell: { width: CELL, height: CELL },
});
