import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useAnimatedReaction, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AmbientScope, useAmbientInView } from './ambient-scope';
import { useFrameWatchdog } from './use-frame-watchdog';

interface AmbientVideoProps {
  /** A silent loop (assets/video). */
  source: number;
  /** The still shown before the first frame, and instead of the video with reduce motion. */
  poster: number;
  /** The box the scene fills. */
  style?: StyleProp<ViewStyle>;
}

/**
 * A looping background scene (design/DESIGN.md §6): decoration, so a screen reader skips it. It pauses while its screen
 * is not in view or the phone cannot keep 45 fps.
 */
export function AmbientVideo({ source, poster, style }: AmbientVideoProps) {
  const reduceMotion = useReducedMotion();
  return (
    <View style={style} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={poster} resizeMode="stretch" style={styles.fill} />
      {!reduceMotion && (
        <AmbientScope>
          <Loop source={source} />
        </AmbientScope>
      )}
    </View>
  );
}

function Loop({ source }: { source: number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    // A background never takes the audio from a word being said, and never holds the screen awake.
    p.audioMixingMode = 'mixWithOthers';
    p.keepScreenOnWhilePlaying = false;
  });
  const inView = useAmbientInView();
  const stopped = useFrameWatchdog(true);
  const [slow, setSlow] = useState(false);
  useAnimatedReaction(
    () => stopped.value,
    (value) => scheduleOnRN(setSlow, value),
  );

  useEffect(() => {
    if (inView && !slow) player.play();
    else player.pause();
  }, [player, inView, slow]);

  return (
    // A texture view, so it fades, clips and slides with the screens like any other view on Android.
    <VideoView player={player} style={styles.fill} contentFit="fill" nativeControls={false} surfaceType="textureView" />
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
