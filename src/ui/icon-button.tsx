import { StyleSheet } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { invisible, useTheme } from './theme';

interface IconButtonProps {
  icon: IconName;
  /** 🔒 Icon-only controls always carry a label for screen readers. */
  accessibilityLabel: string;
  onPress: () => void;
  /** Shows the soft brand fill, for a control that is on (for example audio that is playing). */
  active?: boolean;
}

/** Round 48dp icon-only button. */
export function IconButton({ icon, accessibilityLabel, onPress, active = false }: IconButtonProps) {
  const { colors, radius, size } = useTheme();
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      surfaceStyle={(pressed) => [
        styles.surface,
        {
          width: size.touchMin,
          height: size.touchMin,
          borderRadius: radius.pill,
          backgroundColor: active || pressed ? colors.primarySoft : invisible(colors.primarySoft),
        },
      ]}
    >
      <Icon name={icon} color={active ? colors.primaryText : colors.text} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', justifyContent: 'center' },
});
