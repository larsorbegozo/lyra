import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { ArtBackdrop } from './art-backdrop';
import { homeArt } from './home-art';
import { PressDown } from './press-down';
import { StreakFlame } from './streak-flame';
import { space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';
import { usePop } from './use-pop';

interface StreakChipProps {
  /** Days in a row, which pick the flame. */
  days: number;
  /** The count, already formatted for the interface language. */
  count: string;
  /** Today already counts. */
  lit: boolean;
  /** The whole chip in words, for example "Racha de 4 días, hoy cuenta". */
  accessibilityLabel: string;
  onPress: () => void;
}

/** The flame's place: 28 of the pack's 32dp, between 0.8 (too small) and 1 (too big) by Lars's eye (15 Dec 2026). */
const FLAME_DP = 28;
/** Today does not count yet; the label says so in words too. */
const UNLIT_OPACITY = 0.4;

/** The streak: a pixel flame and the days in a row in a pixel well (design/DESIGN.md §11, StreakChip). */
export function StreakChip({ days, count, lit, accessibilityLabel, onPress }: StreakChipProps) {
  const { size } = useTheme();
  const { style, pop } = usePop();
  const shownCount = useRef(count);
  const { streakWell } = homeArt;

  // Pops when the count changes while on screen (coming back from a session), never on first appearance.
  useEffect(() => {
    if (shownCount.current !== count) pop();
    shownCount.current = count;
  }, [count, pop]);

  return (
    <Animated.View style={style}>
      <PressDown
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        surfaceStyle={() => [styles.touch, { minHeight: size.touchMin, minWidth: size.touchMin }]}
      >
        <ArtBackdrop
          source={streakWell.source}
          style={{ minWidth: streakWell.width, minHeight: streakWell.height }}
          contentStyle={styles.well}
        >
          <StreakFlame days={days} size={FLAME_DP} style={[styles.flame, { opacity: lit ? 1 : UNLIT_OPACITY }]} />
          <ThemedText variant="label" color={lit ? 'text' : 'textMuted'} style={tabularNumbers}>
            {count}
          </ThemedText>
        </ArtBackdrop>
      </PressDown>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  touch: { alignItems: 'center', justifyContent: 'center' },
  // The flame at the left, the count towards the right edge, instead of both huddled in the middle.
  well: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s1, paddingLeft: space.s2, paddingRight: space.s3 },
  // Lifted: the art's weight sits low, so centred it read as sinking in the well.
  flame: { marginVertical: -space.s2, transform: [{ translateY: -space.s1 }] },
});
