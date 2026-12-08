import { Canvas, Circle, RadialGradient } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { invisible, space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** A still violet light behind her: her coat is dark, and without it she is lost on a dark page (design/DESIGN.md §10). */
function Halo() {
  const { colors, size } = useTheme();
  const middle = { x: size.mascotMd / 2, y: size.mascotMd / 2 };
  return (
    <Canvas style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle c={middle} r={middle.x} opacity={0.55}>
        <RadialGradient c={middle} r={middle.x} colors={[colors.primary, invisible(colors.primary)]} />
      </Circle>
    </Canvas>
  );
}

/** Lyra beside something she says, in quotes. At large text the line goes under her. */
export function LyraSays({ pose, line }: { pose: MascotPose; line: string }) {
  const { t } = useTranslation();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <View>
        <Halo />
        <MascotSlot size="md" pose={pose} />
      </View>
      <ThemedText variant="body" color="textMuted" style={!stacked && styles.line}>
        {t('home.lyra.said', { line })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  line: { flex: 1 },
});
