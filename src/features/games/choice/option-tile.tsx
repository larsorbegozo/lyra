import { useEffect } from 'react';
import Animated from 'react-native-reanimated';

import { AnswerTile } from '@/ui/answer-tile';
import type { AnswerTileState } from '@/ui/answer-tile';
import { usePop } from '@/ui/use-pop';
import { useShake } from '@/ui/use-shake';

interface OptionTileProps {
  text: string;
  status: AnswerTileState;
  onPress: () => void;
}

/**
 * One answer tile of a pick-one game. The right one pops when it is revealed and a wrong tap shakes (no motion with
 * reduce motion).
 */
export function OptionTile({ text, status, onPress }: OptionTileProps) {
  const { style: popStyle, pop } = usePop();
  const { style: shakeStyle, shake } = useShake();

  useEffect(() => {
    if (status === 'correct') pop();
    if (status === 'wrong') shake();
  }, [status, pop, shake]);

  // Two views, since both motions are a transform.
  return (
    <Animated.View style={shakeStyle}>
      <Animated.View style={popStyle}>
        <AnswerTile text={text} state={status} onPress={onPress} />
      </Animated.View>
    </Animated.View>
  );
}
