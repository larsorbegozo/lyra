import { StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface FilterChipsProps<Value extends string> {
  options: readonly {
    value: Value;
    label: string;
    /** Something the chip says by shape, for example that what it opens is locked. */
    icon?: IconName;
    /** What a screen reader says when the label and icon need more words. */
    accessibilityLabel?: string;
  }[];
  value: Value;
  onChange: (value: Value) => void;
  /** What a screen reader says for the group, for example "Filtrar por estado". */
  accessibilityLabel: string;
}

/**
 * A row of pill chips to filter a list by one choice (design/DESIGN.md §11). It wraps onto more lines when the labels do
 * not fit: tab screens have no sideways scrolling, so a swipe there always changes tab (§13).
 */
export function FilterChips<Value extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: FilterChipsProps<Value>) {
  const { colors, radius, size } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressDown
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ checked: selected }}
            surfaceStyle={() => [
              styles.chip,
              {
                minHeight: size.touchMin,
                borderRadius: radius.pill,
                backgroundColor: selected ? colors.primarySoft : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
              },
            ]}
          >
            {option.icon !== undefined && (
              <Icon name={option.icon} color={selected ? colors.primaryText : colors.text} size={size.iconXs} />
            )}
            <ThemedText variant="label" color={selected ? 'primaryText' : 'text'}>
              {option.label}
            </ThemedText>
          </PressDown>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s1, paddingHorizontal: space.s4, borderWidth: 1 },
});
