import { StyleSheet } from 'react-native';

import { Flame } from './icon';
import { PressDown } from './press-down';
import { space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface StreakChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** Today already counts. */
  lit: boolean;
  /** The whole chip in words, for example "Racha de 4 días, hoy cuenta". */
  accessibilityLabel: string;
  onPress: () => void;
}

/** The streak: a flame and the days in a row (design/DESIGN.md §11, StreakChip). */
export function StreakChip({ count, lit, accessibilityLabel, onPress }: StreakChipProps) {
  const { colors, radius, size } = useTheme();
  return (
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
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Flame lit={lit} />
      <ThemedText variant="label" color={lit ? 'starText' : 'textMuted'} style={tabularNumbers}>
        {count}
      </ThemedText>
    </PressDown>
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
