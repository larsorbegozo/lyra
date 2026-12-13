import { Image, StyleSheet, View } from 'react-native';

import book from '../../assets/games/book.png';
import { space } from './theme';
import { ThemedText } from './themed-text';

/** What a game asks, under its emblem (design/DESIGN.md §14, Pixel look of the games). */
export function GamePrompt({ text }: { text: string }) {
  return (
    <View style={styles.prompt}>
      {/* Decoration: a screen reader goes straight to the words. */}
      <Image source={book} style={styles.emblem} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      <ThemedText variant="title" style={styles.text}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: { alignItems: 'center', gap: space.s4 },
  emblem: { width: 196, height: 48 },
  text: { textAlign: 'center' },
});
