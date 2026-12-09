import { Canvas, Group, Skia, Skottie } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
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

import { duration, ease, iconViolet } from '@/ui/theme';

import intro from '../../../assets/mascot/Lyra_Splash.json';
import { isAppRevealed, NATIVE_FADE_MS, onAppRevealed } from './splash';

const animation = Skia.Skottie.Make(JSON.stringify(intro));
/**
 * The side of the square she plays in, in dp. Bigger than a native splash icon may be (Android keeps only a small circle
 * of one), which is why the native splash is bare violet. Any more and her Z's leave a narrow phone.
 */
const CANVAS = 432;
const SCALE = CANVAS / intro.w;

/**
 * The splash's last moment, drawn by the app (design/DESIGN.md §14, Start-up). It sits over everything from the first
 * frame: the native splash's violet with Lyra asleep on it. When the app is ready the native splash fades and she is
 * there; then she wakes up (`Lyra_Splash.json`) and it all fades away to the screen underneath. With reduce motion she
 * does not move.
 */
export function SplashIntro() {
  const [gone, setGone] = useState(false);
  const reduceMotion = useReducedMotion();
  const cover = useSharedValue(1);
  const frame = useSharedValue(0);

  useEffect(() => {
    const finish = () => setGone(true);
    const start = () => {
      const plays = !reduceMotion && animation !== null;
      if (plays) {
        frame.set(
          withDelay(NATIVE_FADE_MS, withTiming(intro.op - 1, { duration: duration.splashIntro, easing: Easing.linear })),
        );
      }
      cover.set(
        withDelay(
          NATIVE_FADE_MS + (plays ? duration.splashIntro : 0),
          withTiming(0, { duration: duration.base, easing: Easing.bezier(...ease.exit) }, (finished) => {
            if (finished) scheduleOnRN(finish);
          }),
        ),
      );
    };
    if (isAppRevealed()) {
      start();
      return;
    }
    return onAppRevealed(start);
  }, [reduceMotion, cover, frame]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));

  if (gone) return null;
  return (
    <Animated.View
      testID="splash-intro"
      style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {animation !== null && (
        <Canvas style={styles.canvas}>
          <Group transform={[{ scale: SCALE }]}>
            <Skottie animation={animation} frame={frame} />
          </Group>
        </Canvas>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: iconViolet, alignItems: 'center', justifyContent: 'center' },
  canvas: { width: CANVAS, height: CANVAS },
});
