import { Image, StyleSheet, View } from 'react-native';

import book from '../../assets/games/book.png';
import headphones from '../../assets/games/headphones.png';
import hourglass from '../../assets/games/hourglass.png';
import { space } from './theme';
import { ThemedText } from './themed-text';

const emblems = { book, headphones, hourglass };

/** Which emblem a game wears: a book for reading, headphones for listening, an hourglass against the clock. */
export type Emblem = keyof typeof emblems;

/** What a game asks, under its emblem (design/DESIGN.md §14, Pixel look of the games). */
export function GamePrompt({ text, emblem = 'book' }: { text: string; emblem?: Emblem }) {
  return (
    <View style={styles.prompt}>
      {/* Decoration: a screen reader goes straight to the words. */}
      <Image source={emblems[emblem]} style={styles.emblem} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      <ThemedText variant="title" accessibilityRole="header" style={styles.text}>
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
