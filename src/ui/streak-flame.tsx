import { Image, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { MotionSprite } from './motion-sprite';
import { streakArt } from './streak-art';

interface StreakFlameProps {
  /** Days in a row, which pick the flame. */
  days: number;
  /** The place it takes, in dp. The art is half as big again and grows out of it. */
  size: number;
  moving?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** The streak's flame. Decoration: the days are always said in words next to it. */
export function StreakFlame({ days, size, moving = false, style }: StreakFlameProps) {
  const flame = streakArt(days);
  const side = size * 1.5;
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <View style={[styles.art, { left: -size / 4, top: -size / 4 }]}>
        {moving ? (
          <MotionSprite moving={flame.moving} still={flame.still} width={side} />
        ) : (
          <Image source={flame.still} style={{ width: side, height: side }} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { position: 'absolute' },
});
