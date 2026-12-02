import { StyleSheet, Switch, View } from 'react-native';

import type { IconName } from './icon';
import { SettingRow } from './setting-row';
import { useTheme } from './theme';
import type { CategoryColorKey } from './theme';

interface SwitchRowProps {
  icon: IconName;
  tone: CategoryColorKey;
  title: string;
  /** One line saying what the setting does. */
  note: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Controls that belong to the setting while it is on, under the row (the reminder's time). */
  below?: React.ReactNode;
}

/** A setting that is on or off (design/DESIGN.md §11). The whole row toggles it and is read as one switch. */
export function SwitchRow({ icon, tone, title, note, on, onChange, below }: SwitchRowProps) {
  const { colors } = useTheme();
  return (
    <SettingRow
      icon={icon}
      tone={tone}
      title={title}
      note={note}
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityLabel={`${title}. ${note}`}
      accessibilityState={{ checked: on }}
      below={below}
      // Only a picture of the state: the row takes the touch and speaks for it.
      trailing={
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.picture}>
          <Switch value={on} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  picture: { alignItems: 'center' },
});
