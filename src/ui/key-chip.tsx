import { StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import { space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface KeyChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** The whole chip in words, for example "2 llaves". */
  accessibilityLabel: string;
}

/** The keys the learner holds (design/DESIGN.md §9): a key and a count. Display only; it presses nothing. */
export function KeyChip({ count, accessibilityLabel }: KeyChipProps) {
  const { colors, radius, size } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.chip,
        {
          minHeight: size.touchMin,
          borderRadius: radius.pill,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Icon name="key" color={colors.star} />
      {/* Capped, so at the largest system text the count does not take the title's room. */}
      <ThemedText variant="label" color="starText" maxFontSizeMultiplier={1.3} style={tabularNumbers}>
        {count}
      </ThemedText>
    </View>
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
