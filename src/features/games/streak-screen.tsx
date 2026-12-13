import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { flameLevel } from '@/core/stats';
import { formatWeekday, parseLocalDate } from '@/features/vocabulary/format-date';
import { Button } from '@/ui/button';
import { MotionSprite } from '@/ui/motion-sprite';
import { NightScreen } from '@/ui/night-screen';
import { StreakFlame } from '@/ui/streak-flame';
import { screenGutter, size, space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';
import { WeekStrip } from '@/ui/week-strip';

import type { DayResult } from './day-result';
import { ownLine } from './streak-block';

/** Lyra beside the flame: as happy on a restart as on any other day, since no loss is ever shown. */
const LYRA = {
  happy: {
    moving: require('../../../assets/motion/lyra-happy.webp'),
    still: require('../../../assets/motion/still/lyra-happy.png'),
  },
  celebrating: {
    moving: require('../../../assets/motion/lyra-celebrating.webp'),
    still: require('../../../assets/motion/still/lyra-celebrating.png'),
  },
};

const FLAME_SIZE = 240;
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
 * with the streak's flame, Lyra beside it, the days counting up and the week. A night screen.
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
    <NightScreen seed="streak" fadeIn>
      <View style={[styles.screen, { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + space.s4 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View
            accessible
            accessibilityLabel={t('study.streakSummary', {
              streak: line ?? t('study.streakSpoken', { count: streak.days }),
              days: counted.join(', '),
            })}
            style={styles.block}
          >
            <View style={styles.hero}>
              <StreakFlame level={flameLevel(streak.days)} burst={streak.kind === 'milestone'} size={FLAME_SIZE} />
              <View style={styles.mascot}>
                <MotionSprite {...LYRA[streak.kind === 'milestone' ? 'celebrating' : 'happy']} size={size.mascotLg} />
              </View>
            </View>
            <Animated.View style={style}>
              <ThemedText variant="wordHero" style={[styles.centered, tabularNumbers]}>
                {new Intl.NumberFormat(i18n.language).format(shown)}
              </ThemedText>
            </Animated.View>
            <ThemedText variant="heading" style={styles.centered}>
              {t('study.streakLabel', { count: streak.days })}
            </ThemedText>
            <View style={styles.week}>
              <WeekStrip
                // The screen only follows a session finished today, so the last counted day is today.
                today={week.findLast((entry) => entry.status === 'counted')?.date}
                days={week.map((entry) => ({ key: entry.date, initial: format(entry.date, 'narrow'), status: entry.status }))}
              />
            </View>
            {line !== null && (
              <ThemedText variant="body" color="textMuted" style={styles.centered}>
                {t('home.lyra.said', { line })}
              </ThemedText>
            )}
          </View>
          {offer}
        </ScrollView>
        <View style={styles.footer}>
          <Button variant="primary" label={t('study.streakContinue')} onPress={onContinue} />
        </View>
      </View>
    </NightScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: space.s6, paddingHorizontal: screenGutter },
  block: { alignItems: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
  hero: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  // Over the empty room of both boxes, so she sits at the flame's lower right, clear of it, and the pair reads as centered.
  mascot: { marginLeft: -(space.s10 + space.s7), marginRight: space.s8, marginBottom: -space.s4 },
  week: { alignSelf: 'stretch', marginTop: space.s4 },
  footer: { paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
