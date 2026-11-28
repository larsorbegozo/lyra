import { StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import { PressDown } from './press-down';
import { space, tabularNumbers, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface KeyChipProps {
  /** The count, already formatted for the interface language. */
  count: string;
  /** The whole chip in words, for example "2 llaves. Elegir qué abrir". */
  accessibilityLabel: string;
  /** Opens the spend-a-key list. Without it the chip only shows the count. */
  onPress?: () => void;
}

/** The keys the learner holds (design/DESIGN.md §9): a key and a count, which opens the spend-a-key list. */
export function KeyChip({ count, accessibilityLabel, onPress }: KeyChipProps) {
  const { colors, radius, size } = useTheme();
  const surface = [
    styles.chip,
    {
      minHeight: size.touchMin,
      minWidth: size.touchMin,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderColor: colors.border,
    },
  ];
  const content = (
    <>
      <Icon name="key" color={colors.star} />
      {/* Capped, so at the largest system text the count does not take the title's room. */}
      <ThemedText variant="label" color="starText" maxFontSizeMultiplier={1.3} style={tabularNumbers}>
        {count}
      </ThemedText>
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={surface}>
        {content}
      </View>
    );
  }
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      surfaceStyle={() => surface}
    >
      {content}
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
