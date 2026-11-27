import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Trans, useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import type { StreakMoment } from '@/core/stats';
import { parseLocalDate } from '@/features/vocabulary/format-date';
import { space, spring } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { WeekStrip } from '@/ui/week-strip';

import type { DayResult } from './day-result';

/** The line of a moment that has one of its own, or null for an ordinary day. */
function special(streak: StreakMoment, t: TFunction): string | null {
  if (streak.kind === 'first') return t('study.streakFirst');
  if (streak.kind === 'again') return t('study.streakAgain', { count: streak.best });
  if (streak.kind === 'milestone') return t(`study.milestone${streak.days}`);
  return null;
}

/** Size a milestone's line pops from. */
const POP_FROM = 0.92;

/** The week and the one streak line of the session results (design/DESIGN.md §14). */
export function StreakBlock({ day: { streak, week } }: { day: DayResult }) {
  const { t, i18n } = useTranslation();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const milestone = streak.kind === 'milestone';

  useEffect(() => {
    if (milestone && !reduceMotion) {
      scale.value = POP_FROM;
      scale.value = withSpring(1, spring.pop);
    }
  }, [milestone, reduceMotion, scale]);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const format = (date: string, weekday: 'narrow' | 'long') =>
    new Intl.DateTimeFormat(i18n.language, { weekday }).format(parseLocalDate(date));
  const line = special(streak, t);
  const counted = week.filter((entry) => entry.status === 'counted').map((entry) => format(entry.date, 'long'));

  return (
    <View
      accessible
      accessibilityLabel={t('study.streakSummary', {
        streak: line ?? t('study.streakSpoken', { count: streak.days }),
        days: counted.join(', '),
      })}
      style={styles.block}
    >
      <WeekStrip
        days={week.map((entry) => ({ key: entry.date, initial: format(entry.date, 'narrow'), status: entry.status }))}
      />
      <Animated.View style={motion}>
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {line ?? (
            <Trans
              i18nKey="study.streakDays"
              count={streak.days}
              values={{ days: new Intl.NumberFormat(i18n.language).format(streak.days) }}
              components={{ count: <ThemedText variant="body" color="starText" /> }}
            />
          )}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s3 },
  centered: { textAlign: 'center' },
});
