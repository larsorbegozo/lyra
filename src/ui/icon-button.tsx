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
  /** A screen's centerpiece instead of the 48dp control: bigger, and always filled so it reads as the thing to press. */
  large?: boolean;
}

/** Round icon-only button, 48dp unless `large`. */
export function IconButton({ icon, accessibilityLabel, onPress, active = false, large = false }: IconButtonProps) {
  const { colors, radius, size } = useTheme();
  const side = large ? size.audioHero : size.touchMin;
  const filled = large || active;
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      surfaceStyle={(pressed) => [
        styles.surface,
        {
          width: side,
          height: side,
          borderRadius: radius.pill,
          backgroundColor: filled || pressed ? colors.primarySoft : invisible(colors.primarySoft),
        },
      ]}
    >
      <Icon name={icon} color={active ? colors.primaryText : colors.text} size={large ? size.iconLg : size.iconMd} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', justifyContent: 'center' },
});
