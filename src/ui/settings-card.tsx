import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface SettingsCardProps {
  /** The switches' card has none: each row names itself. */
  title?: string;
  note?: string;
  children: ReactNode;
}

/** A group of choices in Ajustes (design/DESIGN.md §14): tighter than `Card`, with an optional line under the title. */
export function SettingsCard({ title, note, children }: SettingsCardProps) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      {title !== undefined && <ThemedText variant="title">{title}</ThemedText>}
      {note !== undefined && (
        <ThemedText variant="caption" color="textMuted">
          {note}
        </ThemedText>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s2, padding: space.s4 },
});
