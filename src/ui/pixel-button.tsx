import { Image, StyleSheet } from 'react-native';
import type { AccessibilityState } from 'react-native';

import { ArtBackdrop } from './art-backdrop';
import { homeArt } from './home-art';
import type { Art } from './home-art';
import { PressDown } from './press-down';
import { useTheme } from './theme';

interface PixelButtonProps {
  icon: Art;
  /** 🔒 Icon-only controls always carry a label for screen readers. */
  accessibilityLabel: string;
  accessibilityState?: AccessibilityState;
  onPress: () => void;
}

/** A pixel icon in the pack's round well, on a 48dp target (design/DESIGN.md §14, Pixel-art Inicio). */
export function PixelButton({ icon, accessibilityLabel, accessibilityState, onPress }: PixelButtonProps) {
  const { size } = useTheme();
  const { settingsWell } = homeArt;
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      surfaceStyle={() => [styles.center, { minWidth: size.touchMin, minHeight: size.touchMin }]}
    >
      <ArtBackdrop source={settingsWell.source} style={{ width: settingsWell.width, height: settingsWell.height }} contentStyle={styles.center}>
        <Image source={icon.source} style={{ width: icon.width, height: icon.height }} />
      </ArtBackdrop>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
