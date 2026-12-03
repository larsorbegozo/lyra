import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { AnswerTile } from '@/ui/answer-tile';
import type { AnswerTileState } from '@/ui/answer-tile';
import { usePop } from '@/ui/use-pop';

interface OptionTileProps {
  text: string;
  status: AnswerTileState;
  onPress: () => void;
}

/** One answer tile of Elige el significado. The right one pops when it is revealed (no motion with reduce motion). */
export function OptionTile({ text, status, onPress }: OptionTileProps) {
  const { style, pop } = usePop();

  useEffect(() => {
    if (status === 'correct') pop();
  }, [status, pop]);

  return (
    <Animated.View style={[styles.fill, style]}>
      <AnswerTile text={text} state={status} onPress={onPress} />
    </Animated.View>
  );
}

// Fills its cell, so two tiles in a row are the same height.
const styles = StyleSheet.create({ fill: { flexGrow: 1 } });
