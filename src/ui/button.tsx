import { StyleSheet, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { invisible, space, useTheme } from './theme';
import type { Palette, Theme } from './theme';
import { ThemedText } from './themed-text';

/** `correct` and `wrong` are the games' pair of answers (Sí and No). */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'correct' | 'wrong';

interface ButtonProps {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  /** 🔒 At most one `primary` button per screen. */
  variant: ButtonVariant;
  icon?: IconName;
  /** An arrow at the end of the button: it goes on to the next thing. */
  arrow?: boolean;
  /** Taller, with larger type: the main buttons of a screen that ends something. */
  large?: boolean;
  /** Avoid: keep buttons enabled and explain on tap. When truly disabled, say why next to the button. */
  disabled?: boolean;
  accessibilityHint?: string;
}

interface Look {
  background: (pressed: boolean) => string;
  border: string;
  label: keyof Palette;
  /** Where the icon is not the label's color. */
  icon?: keyof Palette;
  /** The games' raised face, where there is one. */
  raised?: keyof NonNullable<Theme['raised']>;
}

function lookFor(variant: ButtonVariant, disabled: boolean, { colors }: Theme): Look {
  if (disabled) {
    const background = variant === 'ghost' ? invisible(colors.primarySoft) : colors.surfaceSunken;
    return { background: () => background, border: 'transparent', label: 'textDisabled' };
  }
  const looks: Record<ButtonVariant, Look> = {
    primary: { background: (pressed) => (pressed ? colors.primaryPressed : colors.primary), border: 'transparent', label: 'onPrimary', raised: 'primary' },
    secondary: { background: (pressed) => (pressed ? colors.surfaceSunken : colors.surface), border: colors.border, label: 'text', raised: 'secondary' },
    danger: { background: (pressed) => (pressed ? colors.wrongSoft : colors.surface), border: colors.wrong, label: 'wrong' },
    correct: { background: () => colors.correctSoft, border: colors.correct, label: 'text', icon: 'correct', raised: 'correct' },
    wrong: { background: () => colors.wrongSoft, border: colors.wrong, label: 'text', icon: 'wrong', raised: 'wrong' },
    ghost: { background: (pressed) => (pressed ? colors.primarySoft : invisible(colors.primarySoft)), border: 'transparent', label: 'primaryText' },
  };
  return looks[variant];
}

/** Pill button (design/DESIGN.md §11). Grows taller when the label wraps at large font sizes; never truncates. */
export function Button({ label, onPress, variant, icon, arrow = false, large = false, disabled = false, accessibilityHint }: ButtonProps) {
  const theme = useTheme();
  const look = lookFor(variant, disabled, theme);
  const minHeight = large
    ? theme.size.buttonHeightLarge
    : variant === 'ghost'
      ? theme.size.buttonHeightCompact
      : theme.size.buttonHeight;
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
        // The games' buttons are rounded blocks, not pills.
        { minHeight, backgroundColor: look.background(pressed), borderColor: look.border, borderRadius: theme.raised === null ? theme.radius.pill : theme.radius.lg },
        look.raised !== undefined && theme.raised?.[look.raised],
      ]}
    >
      {icon !== undefined && <Icon name={icon} color={theme.colors[look.icon ?? look.label]} size={theme.size.iconSm} />}
      <ThemedText variant={large ? 'bodyStrong' : 'label'} color={look.label} style={styles.label}>
        {label}
      </ThemedText>
      {arrow && (
        <View style={styles.arrow}>
          <Icon name="arrow" color={theme.colors[look.label]} size={theme.size.iconSm} />
        </View>
      )}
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
  // Out of the row, so the label stays in the middle of the button.
  arrow: { position: 'absolute', end: space.s6 },
});
