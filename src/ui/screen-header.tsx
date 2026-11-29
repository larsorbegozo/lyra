import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { FitText } from './fit-text';
import { IconButton } from './icon-button';
import { screenGutter, space } from './theme';
import { ThemedText } from './themed-text';

/** A screen that opens over another closes; a tab screen has nothing to close. */
type Closing =
  | {
      /** 🔒 What a screen reader calls the close button. */
      closeLabel: string;
      onClose: () => void;
    }
  | { closeLabel?: undefined; onClose?: undefined };

type ScreenHeaderProps = Closing & {
  /** The screen's name in `display` type. Without it only the close button shows, at the end. */
  title?: string;
  /** A line under the title, for example how many things are listed. */
  subtitle?: string;
  /** Something small before the close button, for example the keys the learner holds. */
  accessory?: ReactNode;
};

/** The top of a screen: its title and, for one that opens over another, a close button (design/DESIGN.md §11). */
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
      {onClose !== undefined && <IconButton icon="close" accessibilityLabel={closeLabel} onPress={onClose} />}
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
