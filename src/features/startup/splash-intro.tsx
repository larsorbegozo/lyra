import { Canvas, Group, Skia, Skottie, type SkSkottieAnimation } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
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
import { NATIVE_FADE_MS, useAppRevealed } from './splash';

/**
 * Made the first time the splash renders, never when this file is imported: the server export loads every route module
 * in Node, where Skia's native side does not exist. It is made in the first render, before the first frame is drawn.
 */
let parsed: SkSkottieAnimation | null | undefined;
// Without the art's own violet square ("BG"): the screen behind her is already that violet, and a second, separate violet
// showed up as a box around her while the splash faded out (9 December 2026).
const withoutBackground = () => JSON.stringify({ ...intro, layers: intro.layers.filter((layer) => layer.nm !== 'BG') });
const introArt = () => (parsed === undefined ? (parsed = Skia.Skottie.Make(withoutBackground())) : parsed);
/** How long the animation lasts, as the art itself says. */
export const INTRO_MS = (intro.op / intro.fr) * 1000;
/**
 * The side of the square she plays in, in dp. Bigger than a native splash icon may be (Android keeps only a small circle
 * of one), which is why the native splash is bare violet. It never exceeds the screen's width: a phone narrower than this
 * would cut off her Z's, which reach 94% of the way across it (seen on a phone, 9 December 2026), so on a narrow phone
 * she takes `SCREEN_SHARE` of the width.
 */
const CANVAS = 432;
/** The most of the screen's width she may take, so her Z's keep a margin to the screen's edge (reported on 10 December 2026). */
const SCREEN_SHARE = 0.85;

/** The side of the square on a screen of this size: the most it may be, or less where the screen would cut it off. */
export const introSide = (screenWidth: number, screenHeight: number) => Math.min(CANVAS, screenWidth * SCREEN_SHARE, screenHeight * SCREEN_SHARE);

/**
 * The splash's last moment, drawn by the app (design/DESIGN.md §14, Start-up). It sits over everything from the first
 * frame: the native splash's violet with Lyra asleep on it. When the app is ready the native splash fades and she is
 * there; then she wakes up (`Lyra_Splash.json`) and it all fades away to the screen underneath. With reduce motion she
 * does not move. It takes every touch until it is gone, so nothing underneath can be tapped while she wakes up.
 */
export function SplashIntro() {
  const [gone, setGone] = useState(false);
  const { width, height } = useWindowDimensions();
  const side = introSide(width, height);
  const reduceMotion = useReducedMotion();
  const revealed = useAppRevealed();
  const animation = introArt();
  const cover = useSharedValue(1);
  const frame = useSharedValue(0);

  useEffect(() => {
    if (!revealed) return;
    const finish = () => setGone(true);
    const plays = !reduceMotion && animation !== null;
    if (plays) {
      frame.set(withDelay(NATIVE_FADE_MS, withTiming(intro.op - 1, { duration: INTRO_MS, easing: Easing.linear })));
    }
    cover.set(
      withDelay(
        NATIVE_FADE_MS + (plays ? INTRO_MS : 0),
        withTiming(0, { duration: duration.base, easing: Easing.bezier(...ease.exit) }, (finished) => {
          if (finished) scheduleOnRN(finish);
        }),
      ),
    );
  }, [revealed, reduceMotion, animation, cover, frame]);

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
      {animation !== null && (
        <Canvas style={{ width: side, height: side }}>
          <Group transform={[{ scale: side / intro.w }]}>
            <Skottie animation={animation} frame={frame} />
          </Group>
        </Canvas>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: iconViolet, alignItems: 'center', justifyContent: 'center' },
});
