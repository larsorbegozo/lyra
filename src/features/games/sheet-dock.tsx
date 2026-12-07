import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardController } from 'react-native-keyboard-controller';

import { screenGutter, space } from '@/ui/theme';

/**
 * How the screen around a game brings the bottom of the game into view, for something that appeared there and could be
 * below the fold: the feedback sheet, or what a typing game says about a try.
 */
export const RevealBottomContext = createContext<() => void>(() => {});

/**
 * Keeps a game's feedback sheet at the bottom of the screen, past the padding the screen puts around a game. At large
 * system fonts the game is taller than the screen, so the dock asks the screen to show the sheet once it is laid out:
 * "Seguir" is never left below the fold (design/DESIGN.md §11). A typed answer lays the sheet out while the keyboard is
 * still closing, so the scroll waits for it to be gone: scrolling as the room grows made the screen jump.
 */
export function SheetDock({ children }: { children: ReactNode }) {
  const reveal = useContext(RevealBottomContext);
  return (
    <View style={styles.dock} onLayout={() => void KeyboardController.dismiss().then(reveal)}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { marginHorizontal: -screenGutter, marginBottom: -space.s6, marginTop: 'auto' },
});
