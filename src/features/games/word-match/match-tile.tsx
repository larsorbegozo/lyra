import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AnswerTile } from '@/ui/answer-tile';
import type { AnswerTileState } from '@/ui/answer-tile';
import { duration, ease, exitDurationShare, space, spring } from '@/ui/theme';

export type MatchTileStatus = 'idle' | 'selected' | 'wrong' | 'matched';

interface MatchTileProps {
  text: string;
  status: MatchTileStatus;
  /** Which column the tile is in: a matched pair moves toward the middle before it fades. */
  column: 'start' | 'end';
  onPress: () => void;
}

const tileStates: Record<MatchTileStatus, AnswerTileState> = {
  idle: 'idle',
  selected: 'selected',
  wrong: 'wrong',
  matched: 'correct',
};

/** Size the tile starts from when a correct pair pops (it springs back to 1 with an overshoot). */
const POP_FROM = 0.92;
const SHAKE = [-6, 6, -4, 4, 0];
const SHAKE_STEP_MS = 40;
const FLY_DISTANCE = space.s4;
const exitMs = Math.round(duration.base * exitDurationShare);
const exitEasing = Easing.bezier(...ease.exit);

/** How long a matched pair takes to pop, fly together and fade: the board waits this long before the next round. */
export const MATCH_EXIT_MS = spring.pop.duration + exitMs;

/**
 * One Word Match tile with its motion (design/DESIGN.md §14), all on the UI thread. A correct pair pops, then flies
 * toward the middle and fades, keeping its space so nothing else moves. A wrong pair shakes; with reduce motion there
 * is no shake and matched tiles only fade.
 */
export function MatchTile({ text, status, column, onPress }: MatchTileProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const shift = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (status === 'matched') {
      if (reduceMotion) {
        opacity.value = withTiming(0, {
          duration: duration.fast,
          reduceMotion: ReduceMotion.Never,
        });
        return;
      }
      scale.value = POP_FROM;
      scale.value = withSpring(1, spring.pop);
      const toward = column === 'start' ? FLY_DISTANCE : -FLY_DISTANCE;
      shift.value = withDelay(spring.pop.duration, withTiming(toward, { duration: exitMs, easing: exitEasing }));
      opacity.value = withDelay(spring.pop.duration, withTiming(0, { duration: exitMs, easing: exitEasing }));
    } else if (status === 'wrong' && !reduceMotion) {
      shift.value = withSequence(...SHAKE.map((x) => withTiming(x, { duration: SHAKE_STEP_MS })));
    }
  }, [status, column, reduceMotion, scale, shift, opacity]);

  const motion = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: shift.value }, { scale: scale.value }],
  }));

  const gone = status === 'matched';
  return (
    <Animated.View style={[styles.cell, motion]} pointerEvents={gone ? 'none' : 'auto'}>
      {/* A matched tile keeps its space (so nothing else moves) but leaves the screen reader once it has faded. */}
      <View
        style={styles.cell}
        importantForAccessibility={gone ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={gone}
      >
        <AnswerTile text={text} state={tileStates[status]} onPress={onPress} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Takes half the row and its full height, so both tiles in a row are the same size.
  cell: { flex: 1 },
});
