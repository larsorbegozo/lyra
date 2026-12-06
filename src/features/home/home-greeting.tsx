import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { size, space, useTheme } from '@/ui/theme';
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
 * The top of Home (design/DESIGN.md §14, Home): Lyra's head in the middle of the night band and, under her, a line about
 * how today stands. Centered, so a long line or large text only makes the bubble taller.
 */
export function HomeGreeting({ day }: { day: HomeDay }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const key = greetingKey(day);
  return (
    <View style={styles.column}>
      <View style={styles.glow} pointerEvents="none">
        <MascotSlot size="home" pose={poseOf(day)} avatar />
      </View>
      {key !== null && (
        <View style={[styles.bubble, { backgroundColor: colors.starlight, borderRadius: radius.xl }]}>
          <ThemedText variant="bodyStrong" color="sky" style={styles.line}>
            {t(key)}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center', gap: space.s3 },
  glow: { marginVertical: -size.mascotHomeOverlap },
  bubble: { paddingHorizontal: space.s4, paddingVertical: space.s3, maxWidth: '100%' },
  line: { textAlign: 'center' },
});
