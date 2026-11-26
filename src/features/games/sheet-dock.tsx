import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { screenGutter, space } from '@/ui/theme';

/** Keeps a game's feedback sheet at the bottom of the screen, past the padding the screen puts around a game. */
export function SheetDock({ children }: { children: ReactNode }) {
  return <View style={styles.dock}>{children}</View>;
}

const styles = StyleSheet.create({
  dock: { marginHorizontal: -screenGutter, marginBottom: -space.s6, marginTop: 'auto' },
});
