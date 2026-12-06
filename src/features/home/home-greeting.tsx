import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { size, stackedFontScale } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { HomeDay } from './home-day';

/** What Lyra says about the day. Nothing until the day is known. It never repeats the card's counts. */
function greetingKey(day: HomeDay) {
  switch (day.kind) {
    case 'due':
      return day.first.kind === 'home.newWords' ? 'home.lyra.learn' : 'home.lyra.review';
    case 'reached':
      return 'home.lyra.reached';
    case 'clear':
      return 'home.lyra.clear';
    case 'loading':
    case 'failed':
      return null;
  }
}

/** How Lyra looks while she says it: curious about new words, calm about reviews, glad when the day is done. */
function poseOf(day: HomeDay): MascotPose {
  switch (day.kind) {
    case 'due':
      return day.first.kind === 'home.newWords' ? 'curious' : 'idle';
    case 'reached':
      return 'celebrating';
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
export function HomeGreeting({ day }: { day: HomeDay }) {
  const { t } = useTranslation();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const key = greetingKey(day);
  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <View style={styles.mascot} pointerEvents="none">
        <MascotSlot size="home" pose={poseOf(day)} avatar />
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
