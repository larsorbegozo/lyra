import { Image, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { CSSAnimationProperties } from 'react-native-reanimated';

import type { Clip } from '@/features/audio/use-word-clips';
import { AudioButton } from '@/ui/audio-button';
import { duration, space } from '@/ui/theme';

import waveLeft from '../../../assets/games/wave-left.png';
import waveRight from '../../../assets/games/wave-right.png';

// Outside StyleSheet.create, whose types do not know animations.
const moving: CSSAnimationProperties = {
  animationName: {
    from: { transform: [{ scaleY: 1 }] },
    '50%': { transform: [{ scaleY: 0.5 }] },
    to: { transform: [{ scaleY: 1 }] },
  },
  animationDuration: duration.slow,
  animationIterationCount: 'infinite',
};

/** One side of the sound wave: it bounces while the recording plays, and stays still with reduce motion. */
function Wave({ source, playing }: { source: ImageSourcePropType; playing: boolean }) {
  const reduceMotion = useReducedMotion();
  // The view moves, not the image: the animation styles are typed for views.
  return (
    <Animated.View style={playing && !reduceMotion ? moving : undefined}>
      <Image source={source} />
    </Animated.View>
  );
}

/** The recording a listening game asks about: the big audio button between the two halves of its wave. */
export function ListeningDisc({ audio, accessibilityLabel }: { audio: Clip; accessibilityLabel?: string }) {
  return (
    <View style={styles.row}>
      <Wave source={waveLeft} playing={audio.playing} />
      <AudioButton {...audio} accessibilityLabel={accessibilityLabel} large />
      <Wave source={waveRight} playing={audio.playing} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s4 },
});
