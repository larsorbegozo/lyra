import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LYRA_ART } from '@/features/lyra/lyra-art';
import { formatWeekday, parseLocalDate } from '@/features/vocabulary/format-date';
import { Button } from '@/ui/button';
import { NightScreen } from '@/ui/night-screen';
import { ResultsHero } from '@/ui/results-hero';
import { screenGutter, space, tabularNumbers } from '@/ui/theme';
import { StreakFlame } from '@/ui/streak-flame';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';
import { WeekPanel } from '@/ui/week-panel';

import type { DayResult } from './day-result';
import { ownLine } from './streak-block';

const FLAME_SIZE = 48;
/** How long the day before shows before today's count pops in. */
const COUNT_DELAY_MS = 700;

interface StreakScreenProps {
  day: DayResult;
  /** Something to offer under the week, such as the daily reminder. */
  offer: ReactNode;
  onContinue: () => void;
}

/**
 * The streak screen (design/DESIGN.md §14, Session results): the first finished session of a day gets a screen of its own
 * with Lyra over the mountains, the streak's flame by the days counting up and the week. A night screen.
 */
export function StreakScreen({ day: { streak, week }, offer, onContinue }: StreakScreenProps) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { style, pop } = usePop();
  // The day before first, and today's count pops in: a streak that grows is seen growing.
  const [shown, setShown] = useState(reduceMotion || streak.days <= 1 ? streak.days : streak.days - 1);
  useEffect(() => {
    if (shown === streak.days) return;
    const timer = setTimeout(() => {
      setShown(streak.days);
      pop();
    }, COUNT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [shown, streak.days, pop]);

  const format = (date: string, width: 'narrow' | 'long') => formatWeekday(i18n.language, parseLocalDate(date), width);
  const line = ownLine(streak, t);
  const counted = week.filter((entry) => entry.status === 'counted').map((entry) => format(entry.date, 'long'));

  return (
    <NightScreen seed="streak" fadeIn look="results">
      <View style={[styles.screen, { paddingTop: insets.top + space.s4, paddingBottom: insets.bottom + space.s4 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          {/* As happy on a restart as on any other day, since no loss is ever shown. */}
          <ResultsHero title={t('study.streakTitle')} art={LYRA_ART[streak.kind === 'milestone' ? 'celebrating' : 'happy']} />
          <View
            accessible
            accessibilityLabel={t('study.streakSummary', {
              streak: line ?? t('study.streakSpoken', { count: streak.days }),
              days: counted.join(', '),
            })}
            style={styles.block}
          >
            <View style={styles.count}>
              {/* The count's own day, so the flame changes as it pops to a new milestone. */}
              <StreakFlame days={shown} size={FLAME_SIZE} moving />
              <Animated.View style={style}>
                <ThemedText variant="wordHero" color="starText" style={tabularNumbers}>
                  {new Intl.NumberFormat(i18n.language).format(shown)}
                </ThemedText>
              </Animated.View>
            </View>
            <ThemedText variant="heading" style={styles.centered}>
              {t('study.streakLabel', { count: streak.days })}
            </ThemedText>
            <ThemedText variant="body" style={styles.centered}>
              {line ?? t('study.streakTomorrow')}
            </ThemedText>
            <View style={styles.week}>
              <WeekPanel
                // The screen only follows a session finished today, so the last counted day is today.
                today={week.findLast((entry) => entry.status === 'counted')?.date}
                days={week.map((entry) => ({
                  key: entry.date,
                  initial: format(entry.date, 'narrow'),
                  status: entry.status,
                  streak: entry.streak,
                }))}
              />
            </View>
          </View>
          {offer}
        </ScrollView>
        <View style={styles.footer}>
          <Button large variant="primary" label={t('study.streakContinue')} onPress={onContinue} />
        </View>
      </View>
    </NightScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter },
  block: { alignItems: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
  count: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  week: { alignSelf: 'stretch', marginTop: space.s4 },
  footer: { paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
