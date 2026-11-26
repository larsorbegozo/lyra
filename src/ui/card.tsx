import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

/** A raised surface holding one titled group of information. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      <ThemedText variant="heading" accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s4, padding: space.s6 },
});
