import { useVideoPlayer, VideoView } from 'expo-video';
import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { AmbientScope, useAmbientInView } from './ambient-scope';
import { duration } from './theme';
import { useSlowFrames } from './use-slow-frames';

const LeavingContext = createContext(false);

/**
 * Wraps a layer that fades out. While `when`, its videos give way to their stills: Android paints a video's box black
 * as its layer fades, so only an image may fade.
 */
export function Leaving({ when, children }: { when: boolean; children: ReactNode }) {
  const outer = use(LeavingContext);
  return <LeavingContext value={outer || when}>{children}</LeavingContext>;
}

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
  const [drawn, setDrawn] = useState(false);
  const leaving = use(LeavingContext);
  return (
    <View style={style} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {!reduceMotion && !leaving && (
        <AmbientScope>
          <Loop source={source} onFirstFrame={() => setDrawn(true)} />
        </AmbientScope>
      )}
      {/* Over the video, which Android can paint black until it has a frame. It waits a moment past that frame. */}
      <Animated.View
        // Leaving, the still is there at once.
        style={[
          styles.fill,
          {
            opacity: drawn && !leaving ? 0 : 1,
            transitionProperty: 'opacity',
            transitionDelay: leaving ? 0 : duration.base,
            transitionDuration: leaving ? 0 : duration.base,
          },
        ]}
      >
        <Image source={poster} resizeMode="stretch" fadeDuration={0} style={styles.fill} />
      </Animated.View>
    </View>
  );
}

function Loop({ source, onFirstFrame }: { source: number; onFirstFrame: () => void }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    // A background never takes the audio from a word being said, and never holds the screen awake.
    p.audioMixingMode = 'mixWithOthers';
    p.keepScreenOnWhilePlaying = false;
  });
  const inView = useAmbientInView();
  const slow = useSlowFrames(true);

  useEffect(() => {
    if (inView && !slow) player.play();
    else player.pause();
  }, [player, inView, slow]);

  return (
    // A texture view, so it fades, clips and slides with the screens like any other view on Android.
    <VideoView player={player} style={styles.fill} contentFit="fill" nativeControls={false} surfaceType="textureView" onFirstFrameRender={onFirstFrame} />
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
