import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { Flame } from './icon';
import { PressDown } from './press-down';
import { invisible, space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';
import { usePop } from './use-pop';

interface StreakChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** Today already counts. */
  lit: boolean;
  /** The whole chip in words, for example "Racha de 4 días, hoy cuenta". */
  accessibilityLabel: string;
  /** No pill behind it, so it does not compete with a lit card (Home). */
  quiet?: boolean;
  onPress: () => void;
}

/** The streak: a flame and the days in a row (design/DESIGN.md §11, StreakChip). */
export function StreakChip({ count, lit, accessibilityLabel, quiet = false, onPress }: StreakChipProps) {
  const { colors, radius, size } = useTheme();
  const { style, pop } = usePop();
  const shownCount = useRef(count);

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
        surfaceStyle={() => [
          styles.chip,
          {
            minHeight: size.touchMin,
            minWidth: size.touchMin,
            borderRadius: radius.pill,
            backgroundColor: quiet ? invisible(colors.surface) : colors.surface,
            borderColor: quiet ? invisible(colors.border) : colors.border,
          },
        ]}
      >
        <Flame lit={lit} />
        <ThemedText variant="label" color={lit && !quiet ? 'starText' : 'textMuted'} style={tabularNumbers}>
          {count}
        </ThemedText>
      </PressDown>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s1,
    borderWidth: 1,
    paddingHorizontal: space.s3,
  },
});
