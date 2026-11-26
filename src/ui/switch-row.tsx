import { StyleSheet, Switch, View } from 'react-native';

import { PressDown } from './press-down';
import { invisible, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface SwitchRowProps {
  title: string;
  /** One line saying what the setting does. */
  note: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

/** A setting that is on or off (design/DESIGN.md §11). The whole row toggles it and is read as one switch. */
export function SwitchRow({ title, note, on, onChange }: SwitchRowProps) {
  const { colors, radius, size } = useTheme();
  return (
    <PressDown
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityLabel={`${title}. ${note}`}
      accessibilityState={{ checked: on }}
      surfaceStyle={(pressed) => [
        styles.row,
        {
          minHeight: size.listRowMin,
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.primarySoft : invisible(colors.primarySoft),
        },
      ]}
    >
      <View style={styles.text}>
        <ThemedText variant="body">{title}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {note}
        </ThemedText>
      </View>
      {/* Only a picture of the state: the row takes the touch and speaks for it. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch value={on} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} />
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingVertical: space.s2 },
  text: { flex: 1 },
});
