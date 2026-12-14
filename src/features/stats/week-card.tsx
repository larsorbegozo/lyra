import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { weekActivity } from '@/core/stats';
import { formatWeekday, parseLocalDate } from '@/features/vocabulary/format-date';
import { Card } from '@/ui/card';
import { duration, profileStats, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** Height of the busiest day's bar, in dp. */
const TALLEST = 100;
/** A day with no answers still shows a line. */
const EMPTY = 3;
/** Each day's bar starts to rise this long after the one before, in ms. */
const STAGGER = 60;

interface WeekCardProps {
  /** Answers per local date. */
  activity: ReadonlyMap<string, number>;
  /** The learner's local date. */
  today: string;
}

/**
 * The answers of this week, a bar per day from Monday, against the week's busiest day, today's in another color. A
 * screen reader hears the total, not seven bars.
 */
export function WeekCard({ activity, today }: WeekCardProps) {
  const { t, i18n } = useTranslation();
  const { radius } = useTheme();
  const reduceMotion = useReducedMotion();
  const week = weekActivity(activity, today);
  const total = week.reduce((sum, day) => sum + day.count, 0);
  const busiest = Math.max(1, ...week.map((day) => day.count));

  return (
    <Card>
      <View style={styles.header}>
        <ThemedText variant="heading" accessibilityRole="header">
          {t('stats.week')}
        </ThemedText>
        <ThemedText variant="bodyStrong" style={styles.total}>
          {t('stats.weekAnswers', { count: total })}
        </ThemedText>
      </View>
      <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {week.map(({ date, count }, index) => {
          const height = count === 0 ? EMPTY : Math.max(space.s2, (count / busiest) * TALLEST);
          return (
            <View key={date} style={styles.day}>
              <View style={styles.track}>
                <Animated.View
                  style={[
                    {
                      height,
                      borderRadius: count === 0 ? EMPTY / 2 : radius.sm,
                      backgroundColor: count === 0 ? profileStats.barEmpty : date === today ? profileStats.barToday : profileStats.bar,
                    },
                    // Rises from a line when the card appears.
                    !reduceMotion && {
                      animationName: { from: { transform: [{ translateY: height - EMPTY }] } },
                      animationDuration: duration.base * 2,
                      animationDelay: index * STAGGER,
                      animationFillMode: 'backwards',
                    },
                  ]}
                />
              </View>
            <ThemedText variant="caption" color={date === today ? 'text' : 'textMuted'}>
              {formatWeekday(i18n.language, parseLocalDate(date), 'narrow')}
            </ThemedText>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.s2 },
  total: { color: profileStats.gold },
  week: { flexDirection: 'row', gap: space.s2 },
  day: { flex: 1, alignItems: 'center', gap: space.s1 },
  track: { height: TALLEST, width: '75%', justifyContent: 'flex-end', overflow: 'hidden' },
});
