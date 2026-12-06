import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { AnswerTileState } from '@/ui/answer-tile';
import { radius, useTheme } from '@/ui/theme';
import { usePop } from '@/ui/use-pop';
import { WordTile } from '@/ui/word-tile';

/** How long each tile of a right line waits for the one before it to pop (design/DESIGN.md §14). */
const POP_STAGGER_MS = 40;

interface LineTileProps {
  text: string;
  state: AnswerTileState;
  /** The tile's place on the line: a right line pops from left to right. */
  position: number;
  accessibilityLabel: string;
  onPress: () => void;
}

/** A tile on the answer line. When the line is right it pops, after the tiles before it (no motion with reduce motion). */
export function LineTile({ text, state, position, accessibilityLabel, onPress }: LineTileProps) {
  const { style, pop } = usePop();
  useEffect(() => {
    if (state !== 'correct') return;
    const timer = setTimeout(pop, position * POP_STAGGER_MS);
    return () => clearTimeout(timer);
  }, [state, position, pop]);
  return (
    <Animated.View style={style}>
      <WordTile text={text} state={state} onPress={onPress} accessibilityLabel={accessibilityLabel} />
    </Animated.View>
  );
}

interface BankTileProps {
  text: string;
  /** On the answer line: the tile leaves only its outline here, so the bank never reflows while the learner aims. */
  placed: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

/** A tile of the bank, or its empty outline once it has been placed. */
export function BankTile({ text, placed, accessibilityLabel, onPress }: BankTileProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.slot, placed && { backgroundColor: colors.surfaceSunken }]}
      importantForAccessibility={placed ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={placed}
    >
      <View style={placed && styles.hidden} pointerEvents={placed ? 'none' : 'auto'}>
        <WordTile text={text} state="idle" onPress={onPress} accessibilityLabel={accessibilityLabel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { borderRadius: radius.md },
  hidden: { opacity: 0 },
});
