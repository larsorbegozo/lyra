import { Image, StyleSheet, View } from 'react-native';

import { flagArt } from './language-art';

export type FlagName = keyof typeof flagArt;

/** Whether the app can draw a flag key that came from data (a pack, the list of languages to come). */
export const isFlag = (name: string | null): name is FlagName => name !== null && Object.hasOwn(flagArt, name);

/** A language's flag, decoration only: whatever shows it names the language in words. An unknown key leaves a gap. */
export function Flag({ name, muted = false }: { name: string | null; muted?: boolean }) {
  return isFlag(name) ? (
    <Image source={flagArt[name]} style={[styles.flag, muted && styles.muted]} />
  ) : (
    <View style={styles.flag} />
  );
}

// The pack's size at 1×. Half-there reads greyer on the night panel: a language still to come.
const styles = StyleSheet.create({ flag: { width: 42, height: 28 }, muted: { opacity: 0.5 } });
