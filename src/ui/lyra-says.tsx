import { StyleSheet, View } from 'react-native';

import { MascotSlot } from './mascot-slot';
import type { MascotPose } from './mascot-poses';
import { nightScene, radius, space } from './theme';
import { ThemedText } from './themed-text';

interface LyraSaysProps {
  pose: MascotPose;
  /** What she says, in her voice (design/DESIGN.md §8). */
  line: string;
}

/**
 * Lyra at the top of a tab with a line in a speech bubble (design/REDESIGN-2026-12.md): she stands on the left and the
 * bubble, a paper card with its tail toward her, fills the rest. The bubble is read by screen readers; she is decoration.
 */
export function LyraSays({ pose, line }: LyraSaysProps) {
  return (
    <View style={styles.row}>
      <MascotSlot size="md" pose={pose} />
      <View style={styles.bubble}>
        <View style={styles.tail} />
        <ThemedText variant="bodyStrong" style={styles.line}>
          {line}
        </ThemedText>
      </View>
    </View>
  );
}

const TAIL = space.s3;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  bubble: {
    flex: 1,
    padding: space.s3,
    borderRadius: radius.lg,
    backgroundColor: nightScene.bubble,
  },
  // A square turned a quarter, half of it behind the bubble, pointing at Lyra.
  tail: {
    position: 'absolute',
    left: -TAIL / 2,
    top: '50%',
    marginTop: -TAIL / 2,
    width: TAIL,
    height: TAIL,
    backgroundColor: nightScene.bubble,
    transform: [{ rotate: '45deg' }],
  },
  line: { color: nightScene.bubbleText },
});
