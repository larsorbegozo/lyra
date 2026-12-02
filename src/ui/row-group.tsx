import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

/**
 * A heading and a card of `SettingRow`s (design/DESIGN.md §14 Profile). Each row draws a hairline above itself; the card
 * clips the first, so rows can be added, removed or come from another component without the group knowing them.
 */
export function RowGroup({ title, children }: { title?: string; children: ReactNode }) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={styles.group}>
      {title !== undefined && (
        <ThemedText variant="label" color="textMuted" accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
      )}
      <View style={[elevation[1], styles.card, { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
        <View style={styles.rows}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.s2 },
  title: { marginHorizontal: space.s1 },
  card: { overflow: 'hidden' },
  // Up by the hairline of the first row, which the card then clips.
  rows: { marginTop: -StyleSheet.hairlineWidth },
});
