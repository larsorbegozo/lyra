import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { size, stackedFontScale } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { HomeDay } from './home-day';
import { useCelebration } from './use-celebration';

const AFTER_GOAL = ['home.lyra.afterGoal.a', 'home.lyra.afterGoal.b', 'home.lyra.afterGoal.c'] as const;

/**
 * What Lyra says about the day. Nothing until the day is known. It never repeats the card's counts. While she celebrates a
 * finished session it is the praise; once the goal is reached and she has settled, a line from a short rotation, a new one
 * after each celebration.
 */
function greetingKey(day: HomeDay, celebrating: boolean, cycle: number) {
  if (day.kind === 'loading' || day.kind === 'failed') return null;
  if (celebrating) return 'home.lyra.reached';
  switch (day.kind) {
    case 'due':
      return day.first.kind === 'home.newWords' ? 'home.lyra.learn' : 'home.lyra.review';
    case 'reached':
      return AFTER_GOAL[cycle % AFTER_GOAL.length];
    case 'clear':
      return 'home.lyra.clear';
  }
}

/** How Lyra looks while she says it: curious about new words, calm about reviews, at ease once the goal is reached, glad when the day is clear. She only celebrates for a moment after a session. */
function poseOf(day: HomeDay, celebrating: boolean): MascotPose {
  if (celebrating && day.kind !== 'loading' && day.kind !== 'failed') return 'celebrating';
  switch (day.kind) {
    case 'due':
      return day.first.kind === 'home.newWords' ? 'curious' : 'idle';
    case 'reached':
      return 'idle';
    case 'clear':
      return 'happy';
    case 'loading':
    case 'failed':
      return 'idle';
  }
}

/**
 * The top of Home (design/DESIGN.md §14, Home): Lyra's head on the left of the night band and, to her right, a line about
 * how today stands, in quotes and in the tagline's type. At large text the line goes under her.
 */
export function HomeGreeting({ day, answered }: { day: HomeDay; answered: number | null }) {
  const { t } = useTranslation();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const { celebrating, cycle } = useCelebration(answered);
  const key = greetingKey(day, celebrating, cycle);
  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <View style={styles.mascot} pointerEvents="none">
        <MascotSlot size="home" pose={poseOf(day, celebrating)} avatar />
      </View>
      {key !== null && (
        <ThemedText variant="body" color="textMuted" style={[styles.line, stacked && styles.lineStacked]}>
          {t('home.lyra.said', { line: t(key) })}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  // The slot is wider than her head and overlaps what is around it, so the line sits close to her and the rows above and
  // below it keep their room.
  mascot: { marginVertical: -size.mascotHomeOverlap, marginRight: -size.mascotHomeOverlap * 2 },
  line: { flex: 1 },
  lineStacked: { flex: 0 },
});
