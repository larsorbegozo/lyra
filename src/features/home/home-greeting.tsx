import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { size, space, stackedFontScale, useTheme } from '@/ui/theme';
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
 * The top of Home (design/DESIGN.md §14, Home): the mascot and a line about how today stands, on the night horizon. At
 * large text the line goes under her.
 */
export function HomeGreeting({ day }: { day: HomeDay }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const key = greetingKey(day);
  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <MascotSlot size="md" pose={poseOf(day)} avatar />
      {key !== null && (
        <View
          style={[
            styles.bubble,
            !stacked && styles.beside,
            { backgroundColor: colors.starlight, borderRadius: radius.xl, borderBottomStartRadius: radius.sm },
          ]}
        >
          <ThemedText variant="bodyStrong" color="sky">
            {t(key)}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, minHeight: size.mascotMd },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  bubble: { paddingHorizontal: space.s4, paddingVertical: space.s3 },
  beside: { flexShrink: 1 },
});
