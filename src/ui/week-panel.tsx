import { StyleSheet, View } from 'react-native';

import { StreakFlame } from './streak-flame';
import { radius, size, space, useTheme } from './theme';
import { ThemedText } from './themed-text';
import type { WeekStripDay } from './week-strip';

/**
 * The streak screen's week (design/DESIGN.md §11, WeekStrip): a panel with a pixel flame for every day, the one the
 * streak had reached then or grey without a session, and today's column framed with its flame burning. Decoration, as `WeekStrip` is.
 */
export function WeekPanel({ days, today }: { days: readonly (WeekStripDay & { streak: number })[]; today: string | undefined }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {days.map((day) => {
        const lit = day.status === 'counted';
        const isToday = day.key === today;
        return (
          <View
            key={day.key}
            style={[styles.day, isToday && { borderColor: colors.starText, backgroundColor: colors.surfaceSunken }]}
          >
            <StreakFlame days={day.streak} size={size.iconMd} moving={isToday} />
            <ThemedText variant="caption" color={lit || day.status === 'pending' ? 'text' : 'textMuted'}>
              {day.initial}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', padding: space.s2, borderWidth: 1, borderRadius: radius.lg },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: space.s1,
    paddingVertical: space.s2,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: radius.md,
  },
});
