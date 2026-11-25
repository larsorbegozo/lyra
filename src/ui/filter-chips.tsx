import { ScrollView, StyleSheet } from 'react-native';

import { PressDown } from './press-down';
import { screenGutter, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface FilterChipsProps<Value extends string> {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** What a screen reader says for the group, for example "Filtrar por estado". */
  accessibilityLabel: string;
}

/**
 * A row of pill chips to filter a list by one choice (design/DESIGN.md §11). It scrolls sideways when the labels do not
 * fit, and runs edge to edge so the first chip lines up with the screen's gutter.
 */
export function FilterChips<Value extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: FilterChipsProps<Value>) {
  const { colors, radius, size } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={styles.row}
      style={styles.scroll}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressDown
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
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
            <ThemedText variant="label" color={selected ? 'primaryText' : 'text'}>
              {option.label}
            </ThemedText>
          </PressDown>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Cancels the screen's side padding, so chips can scroll under the edge; the row pads itself with the same gutter.
  scroll: { marginHorizontal: -screenGutter, flexGrow: 0 },
  row: { gap: space.s2, paddingHorizontal: screenGutter },
  chip: { justifyContent: 'center', paddingHorizontal: space.s4, borderWidth: 1 },
});
