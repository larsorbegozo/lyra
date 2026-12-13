import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import type { AnswerTileState } from '@/ui/answer-tile';
import { duration, radius, useTheme } from '@/ui/theme';
import { usePop } from '@/ui/use-pop';
import { WordTile } from '@/ui/word-tile';

import { useFlight } from './use-flight';
import type { Spots } from './use-flight';

/** How long each tile of a right line waits for the one before it to pop (design/DESIGN.md §14). */
const POP_STAGGER_MS = 40;

/** The tiles after one that leaves the line slide over to close the gap. */
const closeGap = LinearTransition.duration(duration.base);

interface LineTileProps {
  id: number;
  spots: Spots;
  text: string;
  state: AnswerTileState;
  /** Fixed there by the hint. */
  locked: boolean;
  /** The tile's place on the line: a right line pops from left to right. */
  position: number;
  accessibilityLabel: string;
  onPress: () => void;
}

/** A tile on the answer line. When the line is right it pops, after the tiles before it (no motion with reduce motion). */
export function LineTile({ id, spots, text, state, locked, position, accessibilityLabel, onPress }: LineTileProps) {
  const { style, pop } = usePop();
  const { ref, style: flightStyle, remember } = useFlight(id, spots, true);
  useEffect(() => {
    if (state !== 'correct') return;
    const timer = setTimeout(pop, position * POP_STAGGER_MS);
    return () => clearTimeout(timer);
  }, [state, position, pop]);
  return (
    <Animated.View ref={ref} layout={closeGap} style={[styles.flying, flightStyle]}>
      <Animated.View style={style}>
        <WordTile
          text={text}
          state={state}
          locked={locked}
          accessibilityLabel={accessibilityLabel}
          onPress={() => {
            remember();
            onPress();
          }}
        />
      </Animated.View>
    </Animated.View>
  );
}

interface BankTileProps {
  id: number;
  spots: Spots;
  text: string;
  /** On the answer line: the tile leaves only its outline here, so the bank never reflows while the learner aims. */
  placed: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

/** A tile of the bank, or its empty outline once it has been placed. */
export function BankTile({ id, spots, text, placed, accessibilityLabel, onPress }: BankTileProps) {
  const { colors } = useTheme();
  const { ref, style: flightStyle, remember } = useFlight(id, spots, !placed);
  return (
    <View
      style={styles.slot}
      importantForAccessibility={placed ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={placed}
    >
      {/* Over the hidden tile and out of the layout, so placing a tile never moves the bank. */}
      {placed && <View style={[StyleSheet.absoluteFill, styles.outline, { borderColor: colors.border, backgroundColor: colors.surfaceSunken }]} />}
      <Animated.View
        ref={ref}
        style={[styles.flying, placed && styles.hidden, flightStyle]}
        pointerEvents={placed ? 'none' : 'auto'}
      >
        <WordTile
          text={text}
          state="idle"
          accessibilityLabel={accessibilityLabel}
          onPress={() => {
            remember();
            onPress();
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { borderRadius: radius.lg },
  outline: { borderRadius: radius.lg, borderWidth: 2, borderStyle: 'dashed' },
  hidden: { opacity: 0 },
  // A tile in flight passes over the others.
  flying: { zIndex: 1 },
});
