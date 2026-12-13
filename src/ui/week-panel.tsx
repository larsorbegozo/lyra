import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { MotionSprite } from './motion-sprite';
import { PACK_ICONS } from './pack-icons';
import { radius, size, space, useTheme } from './theme';
import { ThemedText } from './themed-text';
import type { WeekStripDay } from './week-strip';

/** A day without a session, gone by or still to come. */
const UNLIT_OPACITY = 0.3;

/**
 * The streak screen's week (design/DESIGN.md §11, WeekStrip): a panel with a pixel flame for every day, dim when the day
 * has no session, and today's column framed with its flame burning. Decoration, as `WeekStrip` is.
 */
export function WeekPanel({ days, today }: { days: readonly WeekStripDay[]; today: string | undefined }) {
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
            {isToday ? (
              <MotionSprite {...PACK_ICONS.flame} width={size.iconMd} />
            ) : (
              <Image source={PACK_ICONS.flame.still} style={[styles.flame, !lit && styles.unlit]} />
            )}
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
  flame: { width: size.iconMd, height: size.iconMd },
  unlit: { opacity: UNLIT_OPACITY },
});
