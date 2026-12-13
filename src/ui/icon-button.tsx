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
  /** Draws the icon's soft fill at full strength: a setting that is on, told by shape as well as color. */
  filled?: boolean;
  /** At a limit: faded, and pressing does nothing. */
  disabled?: boolean;
  /** A raised pixel disc, for the games' audio button. */
  disc?: boolean;
}

/** Round icon-only button, 48dp unless `large`. */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  active = false,
  large = false,
  filled = false,
  disabled = false,
  disc = false,
}: IconButtonProps) {
  const { colors, radius, size, raised } = useTheme();
  const side = large ? (raised === null ? size.audioHero : size.gameAudioHero) : size.touchMin;
  const onSurface = large || active || disc;
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      surfaceStyle={(pressed) => [
        styles.surface,
        {
          width: side,
          height: side,
          borderRadius: radius.pill,
          backgroundColor: onSurface || pressed ? colors.primarySoft : invisible(colors.primarySoft),
        },
        onSurface && raised?.selected,
      ]}
    >
      <Icon name={icon} color={disabled ? colors.textDisabled : raised !== null && onSurface ? colors.headword : active ? colors.primaryText : colors.text} size={large ? size.iconLg : size.iconMd} filled={filled || disc} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', justifyContent: 'center' },
});
