import { Canvas, Group, LinearGradient, Paint, Rect, Skia, Skottie, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, ease, iconViolet, invisible } from '@/ui/theme';

import splashArt from '../../../assets/images/splash-art.json';
import splashHead from '../../../assets/images/splash-icon.png';
import intro from '../../../assets/mascot/Lyra_Intro.json';
import { isAppRevealed, NATIVE_FADE_MS, onAppRevealed } from './splash';

const animation = Skia.Skottie.Make(JSON.stringify(intro));
/** dp per unit of the art's composition. */
const SCALE = splashArt.imageWidth / intro.w;
/** Her neck fades out as in the splash image (`assets/images/draw-splash.mjs`); only its alpha counts. */
const NECK_FADE = [iconViolet, invisible(iconViolet)];

/**
 * The splash's last moment, drawn by the app (design/DESIGN.md §14, Start-up). It sits over everything from the first
 * frame and looks exactly like the native splash. When the app is ready the native splash goes and nothing changes on
 * screen; then Lyra plays her intro and it all fades away to the screen underneath. With reduce motion it only fades.
 */
export function SplashIntro() {
  const [gone, setGone] = useState(false);
  const reduceMotion = useReducedMotion();
  const cover = useSharedValue(1);
  const frame = useSharedValue(0);
  // The splash image stands in until the intro moves, in case the canvas has not drawn yet.
  const still = useSharedValue(1);

  useEffect(() => {
    const finish = () => setGone(true);
    const start = () => {
      const plays = !reduceMotion && animation !== null;
      if (plays) {
        still.set(withDelay(NATIVE_FADE_MS, withTiming(0, { duration: 0 })));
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
  }, [reduceMotion, cover, frame, still]);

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
      <View style={styles.head}>
        {animation !== null && (
          <Canvas style={styles.head}>
            <Group layer={<Paint />}>
              <Group transform={[{ scale: SCALE }, { translateY: -splashArt.artTop }]}>
                <Skottie animation={animation} frame={frame} />
                <Rect x={0} y={0} width={intro.w} height={intro.h * 2} blendMode="dstIn">
                  <LinearGradient
                    start={vec(0, splashArt.neckFadeFrom)}
                    end={vec(0, splashArt.neckFadeTo)}
                    colors={NECK_FADE}
                  />
                </Rect>
              </Group>
            </Group>
          </Canvas>
        )}
        {/* No fade-in (Android's default is 300 ms): it must be there, whole, before the native splash goes. */}
        <Animated.View style={[StyleSheet.absoluteFill, stillStyle]}>
          <Image source={splashHead} style={styles.head} fadeDuration={0} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: iconViolet, alignItems: 'center', justifyContent: 'center' },
  head: { width: splashArt.imageWidth, height: splashArt.imageWidth },
});
