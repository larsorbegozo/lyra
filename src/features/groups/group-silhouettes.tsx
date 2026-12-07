import { StyleSheet, View } from 'react-native';

import { space, useTheme } from '@/ui/theme';

/** Enough rows to reach the bottom of the screen under the top. */
const ROWS = 5;

/**
 * The shapes of a group's part chips and first words, which its screen slides in with while they are not drawn yet
 * (design/DESIGN.md §6). Flat views, so they cost the slide nothing, and nothing for a screen reader.
 */
export function GroupSilhouettes({ parts }: { parts: number }) {
  const { colors, radius, size } = useTheme();
  return (
    <View style={styles.silhouettes} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.chips}>
        {Array.from({ length: parts }, (_, part) => (
          <View
            key={part}
            style={{ width: size.buttonHeightLarge, height: size.touchMin, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken }}
          />
        ))}
      </View>
      <View style={styles.rows}>
        {Array.from({ length: ROWS }, (_, row) => (
          <View
            key={row}
            style={{ height: size.listRowMin + space.s4, borderRadius: radius.md, backgroundColor: colors.surfaceSunken }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  silhouettes: { gap: space.s4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  rows: { gap: space.s2 },
});
