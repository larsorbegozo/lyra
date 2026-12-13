import { StyleSheet, useWindowDimensions } from 'react-native';

import { PressDown } from './press-down';
import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

/** `muted` is something not open yet. */
export type TileTone = 'plain' | 'muted';

interface TileProps {
  title: string;
  line: string;
  tone?: TileTone;
  onPress: () => void;
}

/**
 * Half of a row on Inicio (design/DESIGN.md §14): a title and one line. The two tiles of a row share it, and go one under
 * the other when large text leaves them no room side by side.
 */
export function Tile({ title, line, tone = 'plain', onPress }: TileProps) {
  const { colors, elevation, radius, size } = useTheme();
  const { fontScale } = useWindowDimensions();
  const muted = tone === 'muted';
  return (
    <PressDown
      onPress={onPress}
      disabled={muted}
      accessibilityRole="button"
      accessibilityState={{ disabled: muted }}
      style={[styles.slot, { flexBasis: space.s10 * 2 * fontScale }]}
      surfaceStyle={() => [
        styles.surface,
        // A plain tile is a card: lifted on paper (in dark mode the level is its own surface and border).
        tone === 'plain' && elevation[1],
        {
          minHeight: size.listRowMin,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <ThemedText variant="bodyStrong">
        {title}
      </ThemedText>
      <ThemedText variant="label" color="textMuted">
        {line}
      </ThemedText>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  slot: { flexGrow: 1 },
  // Fills its slot, so two tiles of a row are the same height.
  surface: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.s4, paddingVertical: space.s2, borderWidth: 1 },
});
