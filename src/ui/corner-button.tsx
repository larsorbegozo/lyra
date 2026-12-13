import { Image, StyleSheet, View } from 'react-native';

import { homeArt } from './home-art';
import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface CornerButtonProps {
  icon: IconName;
  label: string;
  /** Said with the label to a screen reader: what the button counts, or why it is not open yet. */
  hint: string;
  disabled?: boolean;
  onPress: () => void;
}

/** A round 48dp pixel button with its name under it, in a corner of Inicio's panel (design/DESIGN.md §14). */
export function CornerButton({ icon, label, hint, disabled = false, onPress }: CornerButtonProps) {
  const { colors, size } = useTheme();
  const side = { width: size.touchMin, height: size.touchMin };
  return (
    <PressDown
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${hint}`}
      accessibilityState={{ disabled }}
      surfaceStyle={() => styles.surface}
    >
      <View style={[side, styles.well]}>
        <Image source={homeArt.settingsWell.source} style={[StyleSheet.absoluteFill, side]} />
        <Icon name={icon} color={disabled ? colors.textDisabled : colors.starlight} />
      </View>
      <ThemedText variant="speech" style={{ color: disabled ? colors.textDisabled : colors.starlight }}>
        {label}
      </ThemedText>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: { alignItems: 'center', gap: space.s1 },
  well: { alignItems: 'center', justifyContent: 'center' },
});
