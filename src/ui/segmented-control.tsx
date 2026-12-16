import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressDown } from './press-down';
import { invisible, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface SegmentedControlProps<Value extends string | number> {
  /** `accessibilityLabel` says more than a short label does, for example "20 respuestas al día". `leading` is decoration before the label. */
  options: readonly { value: Value; label: string; accessibilityLabel?: string; leading?: ReactNode }[];
  value: Value;
  onChange: (value: Value) => void;
  /** What a screen reader says for the group, for example "Ítems por sesión". */
  accessibilityLabel: string;
}

/**
 * A pill of segments to pick one of a few short choices (design/DESIGN.md §11). Segments that no longer fit side
 * by side (long labels, the largest font) wrap to another row.
 */
export function SegmentedControl<Value extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<Value>) {
  const { colors, size, solidSelection } = useTheme();
  const chosen = solidSelection
    ? { fill: colors.primary, border: colors.border, text: 'onPrimary' as const }
    : { fill: colors.primarySoft, border: colors.primary, text: 'primaryText' as const };
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.track,
        { backgroundColor: colors.surfaceSunken, borderRadius: size.touchMin / 2 + space.s1 },
        solidSelection && { borderWidth: 2, borderColor: colors.border },
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressDown
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ checked: selected }}
            style={styles.segment}
            surfaceStyle={() => [
              styles.surface,
              {
                minHeight: size.touchMin,
                borderRadius: size.touchMin / 2,
                // The border carries the choice, so it never depends on the fill's color alone.
                backgroundColor: selected ? chosen.fill : invisible(chosen.fill),
                borderColor: selected ? chosen.border : invisible(chosen.border),
              },
            ]}
          >
            {option.leading}
            <ThemedText variant="label" color={selected ? chosen.text : 'textMuted'} style={styles.label}>
              {option.label}
            </ThemedText>
          </PressDown>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', flexWrap: 'wrap', padding: space.s1, gap: space.s1 },
  segment: { flexGrow: 1 },
  // Fills its row's height, so a segment with a two-line label does not leave its neighbours shorter.
  surface: { flexGrow: 1, flexDirection: 'row', gap: space.s2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s3, borderWidth: 2 },
  label: { textAlign: 'center', flexShrink: 1 },
});
