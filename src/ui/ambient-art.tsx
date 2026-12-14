import { Image, StyleSheet } from 'react-native';
import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { skyArt } from './profile-art';
import { useLoop } from './use-loop';

/** The star layers were drawn on a canvas this much taller than it is wide, over `HERO_WIDTH`. */
const SKY_RATIO = 364.232 / 412;

interface TwinkleProps {
  time: SharedValue<number>;
  /** Whole fades in one loop. */
  cycles: number;
  /** The opacity at the bottom of a fade; it starts, and rests, at full. */
  low: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Fades what is inside it in and out, on the UI thread. */
export function Twinkle({ time, cycles, low, style, children }: TwinkleProps) {
  const faded = useAnimatedStyle(() => ({
    opacity: low + (1 - low) * (0.5 + 0.5 * Math.cos(2 * Math.PI * cycles * time.value)),
  }));
  return (
    <Animated.View pointerEvents="none" style={[style, faded]}>
      {children}
    </Animated.View>
  );
}

/** Three layers of stars, each twinkling at its own pace, `tiles` of them one under another from `top`. */
export function TwinklingStars({ width, top = 0, tiles = 1 }: { width: number; top?: number; tiles?: number }) {
  const time = useLoop(12000);
  const height = width * SKY_RATIO;
  return skyArt.map((source, layer) => (
    <Twinkle key={layer} time={time} cycles={3 + layer} low={0.23} style={[styles.layer, { top, width }]}>
      {Array.from({ length: tiles }, (_, tile) => (
        <Image key={tile} source={source} style={{ width, height }} />
      ))}
    </Twinkle>
  ));
}

export interface Cloud {
  /** Its width and where it starts, both as shares of the area's width. */
  size: number;
  at: number;
  /** In dp. */
  top: number;
}

/** A cloud's height for its width. */
const CLOUD_RATIO = 24 / 82;

function Drift({ source, width, cloud, time }: { source: ImageSourcePropType; width: number; cloud: Cloud; time: SharedValue<number> }) {
  // Two copies one lap apart: as one leaves at the right the other is already coming in at the left.
  const lap = width * (1 + cloud.size);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: lap * time.value }] }));
  const size = { width: width * cloud.size, height: width * cloud.size * CLOUD_RATIO };
  return (
    <Animated.View pointerEvents="none" style={[styles.layer, { top: cloud.top, width }, moved]}>
      <Image source={source} style={[styles.layer, size, { left: width * cloud.at }]} />
      <Image source={source} style={[styles.layer, size, { left: width * cloud.at - lap }]} />
    </Animated.View>
  );
}

/** Clouds crossing left to right, one lap every `ms`. */
export function DriftingClouds({ source, width, clouds, ms }: { source: ImageSourcePropType; width: number; clouds: readonly Cloud[]; ms: number }) {
  const time = useLoop(ms);
  return clouds.map((cloud, index) => <Drift key={index} source={source} width={width} cloud={cloud} time={time} />);
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0 },
});
