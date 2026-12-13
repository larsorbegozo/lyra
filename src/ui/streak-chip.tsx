import { useEffect, useRef } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { ArtBackdrop } from './art-backdrop';
import { homeArt } from './home-art';
import { PressDown } from './press-down';
import { space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';
import { usePop } from './use-pop';

interface StreakChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** Today already counts. */
  lit: boolean;
  /** The whole chip in words, for example "Racha de 4 días, hoy cuenta". */
  accessibilityLabel: string;
  onPress: () => void;
}

/** The unlit flame is the same pixel art, faded: the label says in words whether today counts. */
/** The flame's share of the pack's size, as Lars asked. */
const FLAME = 0.8;
const UNLIT_OPACITY = 0.4;

/** The streak: a pixel flame and the days in a row in a pixel well (design/DESIGN.md §11, StreakChip). */
export function StreakChip({ count, lit, accessibilityLabel, onPress }: StreakChipProps) {
  const { size } = useTheme();
  const { style, pop } = usePop();
  const shownCount = useRef(count);
  const { streak, streakWell } = homeArt;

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
          <Image source={streak.source} style={[styles.flame, { width: streak.width * FLAME, height: streak.height * FLAME, opacity: lit ? 1 : UNLIT_OPACITY }]} />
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
  well: { flexDirection: 'row', alignItems: 'center', gap: space.s1, paddingRight: space.s3 },
  flame: { marginVertical: -space.s1 },
});
