import { StyleSheet, View } from 'react-native';

import { Icon } from './icon';
import { PressDown } from './press-down';
import { invisible, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface CheckboxProps {
  /** The sentence being agreed to; also what a screen reader reads. Links go outside it, as their own controls. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Why it needs attention. Said in words under the row, with a `wrong` box (never color alone). */
  error?: string;
}

/** A box to tick with its sentence beside it (design/DESIGN.md §11). The whole row is the touch target. */
export function Checkbox({ label, checked, onChange, error }: CheckboxProps) {
  const { colors, radius, size } = useTheme();
  const outline = error !== undefined ? colors.wrong : checked ? colors.primary : colors.textMuted;
  return (
    <View style={styles.field}>
      <PressDown
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        surfaceStyle={(pressed) => [
          styles.row,
          {
            minHeight: size.touchMin,
            borderRadius: radius.md,
            backgroundColor: pressed ? colors.primarySoft : invisible(colors.primarySoft),
          },
        ]}
      >
        <View
          style={[
            styles.box,
            {
              width: size.iconMd,
              height: size.iconMd,
              borderRadius: radius.sm,
              borderColor: outline,
              backgroundColor: checked ? colors.primary : invisible(colors.primary),
            },
          ]}
        >
          {checked && <Icon name="check" color={colors.onPrimary} size={size.iconSm} />}
        </View>
        <ThemedText variant="body" style={styles.label}>
          {label}
        </ThemedText>
      </PressDown>
      {error !== undefined && (
        <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingVertical: space.s2 },
  box: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
});
