import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { activityCalendar } from '@/core/stats';
import { formatWeekday, parseLocalDate } from '@/features/vocabulary/format-date';
import { Card } from '@/ui/card';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** Height of the busiest day's bar, in dp. */
const TALLEST = 72;

interface WeekCardProps {
  /** Answers per local date. */
  activity: ReadonlyMap<string, number>;
  /** The learner's local date. */
  today: string;
}

/**
 * The answers of this week, a bar per day from Monday, against the week's busiest day. A screen reader hears the total,
 * not seven bars.
 */
export function WeekCard({ activity, today }: WeekCardProps) {
  const { t, i18n } = useTranslation();
  const { colors, radius } = useTheme();
  const [week = []] = activityCalendar(activity, today, 1);
  const total = week.reduce((sum, day) => sum + (day?.count ?? 0), 0);
  const busiest = Math.max(1, ...week.map((day) => day?.count ?? 0));
  const monday = parseLocalDate(week[0]?.date ?? today);

  return (
    <Card title={t('stats.week')}>
      <ThemedText variant="body" color="textMuted">
        {t('stats.weekAnswers', { count: total })}
      </ThemedText>
      <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {week.map((day, weekday) => {
          const count = day?.count ?? 0;
          const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + weekday);
          return (
            <View key={weekday} style={styles.day}>
              <View style={styles.track}>
                <View
                  style={{
                    height: count === 0 ? space.s1 : Math.max(space.s2, (count / busiest) * TALLEST),
                    borderRadius: radius.sm / 2,
                    backgroundColor: count === 0 ? colors.surfaceSunken : colors.primary,
                  }}
                />
              </View>
              <ThemedText variant="caption" color={day?.date === today ? 'text' : 'textMuted'}>
                {formatWeekday(i18n.language, date, 'narrow')}
              </ThemedText>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: space.s2 },
  day: { flex: 1, alignItems: 'center', gap: space.s1 },
  track: { height: TALLEST, alignSelf: 'stretch', justifyContent: 'flex-end' },
});
