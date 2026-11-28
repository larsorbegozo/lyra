import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { FitText } from './fit-text';
import { IconButton } from './icon-button';
import { screenGutter, space } from './theme';
import { ThemedText } from './themed-text';

interface ScreenHeaderProps {
  /** The screen's name in `display` type. Without it only the close button shows, at the end. */
  title?: string;
  /** A line under the title, for example how many things are listed. */
  subtitle?: string;
  /** 🔒 What a screen reader calls the close button. */
  closeLabel: string;
  /** Something small before the close button, for example the keys the learner holds. */
  accessory?: ReactNode;
  onClose: () => void;
}

/** The top of a screen that opens over another: its title and a close button (design/DESIGN.md §11). */
export function ScreenHeader({ title, subtitle, closeLabel, accessory, onClose }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.title}>
        {title !== undefined && (
          // Shrinks at large system fonts, so a one-word title is never split.
          <FitText key={title} variant="display" accessibilityRole="header">
            {title}
          </FitText>
        )}
        {subtitle !== undefined && (
          <ThemedText variant="caption" color="textMuted">
            {subtitle}
          </ThemedText>
        )}
      </View>
      {accessory}
      <IconButton icon="close" accessibilityLabel={closeLabel} onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    paddingHorizontal: screenGutter,
    paddingTop: space.s4,
  },
  title: { flex: 1 },
});
