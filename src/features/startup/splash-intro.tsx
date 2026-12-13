import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, ease, splashSky } from '@/ui/theme';

import art from '../../../assets/images/lyra-splash.webp';
import { NATIVE_FADE_MS, useAppRevealed } from './splash';

/** How long the animation lasts: 60 frames of 42 ms, as `lyra-splash.webp` was encoded. */
export const INTRO_MS = 2520;

/**
 * The splash's last moment, drawn by the app (design/DESIGN.md §14, Start-up). It sits over everything from the first
 * frame: Lyra asleep in her meadow. When the app is ready the native splash fades and she is there; then she wakes up
 * (`lyra-splash.webp`, which plays once) and it all fades away to the screen underneath. With reduce motion it stays
 * on its first frame. It takes every touch until it is gone, so nothing underneath can be tapped while she wakes up.
 */
export function SplashIntro() {
  const [gone, setGone] = useState(false);
  const reduceMotion = useReducedMotion();
  const revealed = useAppRevealed();
  const image = useRef<Image>(null);
  const cover = useSharedValue(1);

  useEffect(() => {
    if (!revealed) return;
    const finish = () => setGone(true);
    // shortcut: assumes the bundled image has loaded by now; if not, she stays asleep and the splash still leaves.
    const wake = reduceMotion ? undefined : setTimeout(() => void image.current?.startAnimating(), NATIVE_FADE_MS);
    cover.set(
      withDelay(
        NATIVE_FADE_MS + (reduceMotion ? 0 : INTRO_MS),
        withTiming(0, { duration: duration.base, easing: Easing.bezier(...ease.exit) }, (finished) => {
          if (finished) scheduleOnRN(finish);
        }),
      ),
    );
    return () => clearTimeout(wake);
  }, [revealed, reduceMotion, cover]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));

  if (gone) return null;
  return (
    <Animated.View
      testID="splash-intro"
      style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      pointerEvents="auto"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image ref={image} source={art} autoplay={false} contentFit="cover" style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: splashSky },
});
