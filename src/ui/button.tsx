import { StyleSheet } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { space, useTheme } from './theme';
import type { Palette, Theme } from './theme';
import { ThemedText } from './themed-text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** 🔒 At most one `primary` button per screen. */
  variant: ButtonVariant;
  icon?: IconName;
  /** Avoid: keep buttons enabled and explain on tap. When truly disabled, say why next to the button. */
  disabled?: boolean;
  accessibilityHint?: string;
}

interface Look {
  background: (pressed: boolean) => string;
  border: string;
  label: keyof Palette;
  minHeight: number;
}

function lookFor(variant: ButtonVariant, disabled: boolean, { colors, size }: Theme): Look {
  if (disabled) {
    return {
      background: () => (variant === 'ghost' ? 'transparent' : colors.surfaceSunken),
      border: 'transparent',
      label: 'textDisabled',
      minHeight: variant === 'ghost' ? size.buttonHeightCompact : size.buttonHeight,
    };
  }
  const looks: Record<ButtonVariant, Look> = {
    primary: {
      background: (pressed) => (pressed ? colors.primaryPressed : colors.primary),
      border: 'transparent',
      label: 'onPrimary',
      minHeight: size.buttonHeight,
    },
    secondary: {
      background: (pressed) => (pressed ? colors.surfaceSunken : colors.surface),
      border: colors.border,
      label: 'text',
      minHeight: size.buttonHeight,
    },
    ghost: {
      background: (pressed) => (pressed ? colors.primarySoft : 'transparent'),
      border: 'transparent',
      label: 'primaryText',
      minHeight: size.buttonHeightCompact,
    },
  };
  return looks[variant];
}

/** Pill button (design/DESIGN.md §11). Grows taller when the label wraps at large font sizes; never truncates. */
export function Button({ label, onPress, variant, icon, disabled = false, accessibilityHint }: ButtonProps) {
  const theme = useTheme();
  const look = lookFor(variant, disabled, theme);
  return (
    <PressDown
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      surfaceStyle={(pressed) => [
        styles.surface,
        { minHeight: look.minHeight, backgroundColor: look.background(pressed), borderColor: look.border, borderRadius: theme.radius.pill },
      ]}
    >
      {icon !== undefined && <Icon name={icon} color={theme.colors[look.label]} size={theme.size.iconSm} />}
      <ThemedText variant="label" color={look.label} style={styles.label}>
        {label}
      </ThemedText>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    paddingHorizontal: space.s6,
    paddingVertical: space.s3,
    borderWidth: 1,
  },
  label: { textAlign: 'center', flexShrink: 1 },
});
