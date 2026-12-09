import { Canvas, Group, Skia, Skottie } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, ease, iconViolet } from '@/ui/theme';

import splashArt from '../../../assets/images/splash-art.json';
import splashHead from '../../../assets/images/splash-icon.png';
import intro from '../../../assets/mascot/Lyra_Splash.json';
import { isAppRevealed, NATIVE_FADE_MS, onAppRevealed } from './splash';

const animation = Skia.Skottie.Make(JSON.stringify(intro));
/** dp per unit of the art's composition. */
const SCALE = splashArt.imageWidth / intro.w;
/**
 * How much bigger than on the native splash she plays. Android keeps only a small circle of a splash icon, so she cannot
 * be bigger there; she grows into this size as the animation starts. Any more and her Z's leave a narrow phone.
 */
const GROWN = 1.5;
const CANVAS = splashArt.imageWidth * GROWN;

/**
 * The splash's last moment, drawn by the app (design/DESIGN.md §14, Start-up). It sits over everything from the first
 * frame and looks exactly like the native splash. When the app is ready the native splash goes and nothing changes on
 * screen; then Lyra wakes up (`Lyra_Splash.json`) and it all fades away to the screen underneath. With reduce motion it only fades.
 */
export function SplashIntro() {
  const [gone, setGone] = useState(false);
  const reduceMotion = useReducedMotion();
  const cover = useSharedValue(1);
  const frame = useSharedValue(0);
  // The splash image stands in until the intro moves, in case the canvas has not drawn yet.
  const still = useSharedValue(1);
  const grow = useSharedValue(1);
  // Scaled inside the canvas, not the view, so she stays sharp. About the middle, where the native splash has her.
  const transform = useDerivedValue(() => {
    const scale = SCALE * grow.get();
    const offset = (CANVAS - intro.w * scale) / 2;
    return [{ translateX: offset }, { translateY: offset }, { scale }];
  });

  useEffect(() => {
    const finish = () => setGone(true);
    const start = () => {
      const plays = !reduceMotion && animation !== null;
      if (plays) {
        still.set(withDelay(NATIVE_FADE_MS, withTiming(0, { duration: 0 })));
        grow.set(
          withDelay(
            NATIVE_FADE_MS,
            withTiming(GROWN, { duration: duration.slow, easing: Easing.bezier(...ease.grow) }),
          ),
        );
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
  }, [reduceMotion, cover, frame, still, grow]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));
  const stillStyle = useAnimatedStyle(() => ({ opacity: still.get() }));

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
          <Group transform={transform}>
            <Skottie animation={animation} frame={frame} />
          </Group>
        </Canvas>
      )}
      {/* No fade-in (Android's default is 300 ms): it must be there, whole, before the native splash goes. */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.middle, stillStyle]}>
        <Image source={splashHead} style={styles.head} fadeDuration={0} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: iconViolet, alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  canvas: { width: CANVAS, height: CANVAS },
  head: { width: splashArt.imageWidth, height: splashArt.imageWidth },
});
