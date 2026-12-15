import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { streaks, weekOf } from '@/core/stats';
import type { WeekDay } from '@/core/stats';
import { localDateOf } from '@/core/time/local-date';
import { listStudyDates } from '@/data/study-session-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { formatWeekday, parseLocalDate } from '@/features/vocabulary/format-date';
import { BottomSheet } from '@/ui/bottom-sheet';
import { Button } from '@/ui/button';
import { StreakFlame } from '@/ui/streak-flame';
import { space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const FLAME_DP = 64;
const DOT = 28;

interface Streak {
  current: number;
  best: number;
  week: WeekDay[];
  countsToday: boolean;
}

function DayDot({ day, label }: { day: WeekDay; label: string }) {
  const { colors } = useTheme();
  const counted = day.status === 'counted';
  return (
    <View style={styles.day}>
      <ThemedText variant="caption" color="textMuted">
        {label}
      </ThemedText>
      <View
        style={[
          styles.dot,
          {
            backgroundColor: counted ? colors.primary : colors.surfaceSunken,
            borderColor: day.status === 'pending' ? colors.primary : 'transparent',
          },
        ]}
      />
    </View>
  );
}

function Sheet() {
  const { t, i18n } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(async (): Promise<Streak> => {
    const dates = await listStudyDates(db);
    const today = localDateOf(new Date());
    const { current, best } = streaks(dates, today);
    return { current, best, week: weekOf(dates, today), countsToday: dates.has(today) };
  }, [db]);
  const loaded = useFocusLoad(load, 'The streak sheet');
  const streak = loaded.status === 'ready' ? loaded.data : null;

  return (
    <BottomSheet closeLabel={t('streakSheet.close')} gap={space.s4}>
      <ThemedText variant="title" accessibilityRole="header">
        {t('stats.streak')}
      </ThemedText>
      {streak !== null && (
        <>
          <View style={styles.top} accessible accessibilityLabel={t('stats.days', { count: streak.current })}>
            <StreakFlame days={streak.current} size={FLAME_DP} moving />
            <View style={styles.topText}>
              <ThemedText variant="display">{t('stats.days', { count: streak.current })}</ThemedText>
              <ThemedText variant="bodyStrong" color="textMuted">
                {t('stats.bestStreak', { count: streak.best })}
              </ThemedText>
            </View>
          </View>
          <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {streak.week.map((day) => (
              <DayDot key={day.date} day={day} label={formatWeekday(i18n.language, parseLocalDate(day.date), 'narrow')} />
            ))}
          </View>
          <ThemedText variant="body" color="textMuted">
            {t(streak.countsToday ? 'streakSheet.counted' : 'streakSheet.pending')}
          </ThemedText>
          {/* Replaces the sheet, so going back from Estadísticas lands on Inicio. */}
          <Button variant="secondary" label={t('streakSheet.stats')} onPress={() => router.replace('/stats')} />
        </>
      )}
    </BottomSheet>
  );
}

/** The streak, from its chip on Inicio: a sheet like the language menu, with the week and a way on to Estadísticas. */
export function StreakSheetScreen() {
  return (
    <ThemeProvider scheme="profile">
      <Sheet />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.s5 },
  topText: { flex: 1 },
  week: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.s2 },
  day: { alignItems: 'center', gap: space.s1 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2 },
});
