import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { AnswerTile } from '@/ui/answer-tile';
import type { AnswerTileState } from '@/ui/answer-tile';
import { spring } from '@/ui/theme';

interface OptionTileProps {
  text: string;
  status: AnswerTileState;
  onPress: () => void;
}

/** Size the right tile starts from when it pops (it springs back to 1 with an overshoot). */
const POP_FROM = 0.92;

/** One answer tile of Elige el significado. The right one pops when it is revealed (no motion with reduce motion). */
export function OptionTile({ text, status, onPress }: OptionTileProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (status === 'correct' && !reduceMotion) {
      scale.value = POP_FROM;
      scale.value = withSpring(1, spring.pop);
    }
  }, [status, reduceMotion, scale]);

  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={motion}>
      <AnswerTile text={text} state={status} onPress={onPress} />
    </Animated.View>
  );
}
