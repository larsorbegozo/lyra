import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, ease, iconViolet } from '@/ui/theme';

import splashArt from '../../../assets/images/splash-art.json';
import splashHead from '../../../assets/images/splash-icon.png';
import {
  awaitLanding,
  findLandingSpot,
  finishLanding,
  homeMascotShown,
  isAppRevealed,
  NATIVE_FADE_MS,
  onAppRevealed,
} from './splash';
import type { WindowSquare } from './splash';

/** How the head moves from the middle of the screen to `spot`. */
interface Flight {
  dx: number;
  dy: number;
  scale: number;
}

function flightTo(head: WindowSquare, spot: WindowSquare): Flight {
  return {
    dx: spot.x + spot.size / 2 - (head.x + head.size / 2),
    dy: spot.y + spot.size / 2 - (head.y + head.size / 2),
    scale: spot.size / head.size,
  };
}

/**
 * The splash's last moment, drawn by the app (design/DESIGN.md §14, Start-up). It sits over everything from the first
 * frame and looks exactly like the native splash: the icon's violet with Lyra's head in the middle, the same image at the
 * same size. When the app is ready the native splash goes and nothing changes on screen; then her head flies to where
 * Home shows it while the violet clears, and the live head takes over from it. On any other first screen, and with
 * reduce motion, it all fades instead.
 */
export function SplashHandoff() {
  const [gone, setGone] = useState(false);
  const reduceMotion = useReducedMotion();
  const head = useAnimatedRef<View>();
  const cover = useSharedValue(1);
  const headShown = useSharedValue(1);
  const progress = useSharedValue(0);
  const flight = useSharedValue<Flight>({ dx: 0, dy: 0, scale: 1 });
  const landed = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Home's own head waits unseen, and at rest, until this one has landed on it.
  useLayoutEffect(() => {
    homeMascotShown.set(0);
    awaitLanding();
  }, []);

  useEffect(() => {
    const finish = () => setGone(true);
    const fadeAway = () => {
      homeMascotShown.set(1);
      finishLanding();
      const fade = { duration: duration.base, easing: Easing.bezier(...ease.exit) };
      headShown.set(withDelay(NATIVE_FADE_MS, withTiming(0, fade)));
      cover.set(
        withDelay(
          NATIVE_FADE_MS,
          withTiming(0, fade, (finished) => {
            if (finished) scheduleOnRN(finish);
          }),
        ),
      );
    };
    const fly = (path: Flight) => {
      flight.set(path);
      const move = { duration: duration.splashFlight, easing: Easing.bezier(...ease.standard) };
      const handOver = { duration: duration.fast, easing: Easing.linear };
      progress.set(withDelay(NATIVE_FADE_MS, withTiming(1, move)));
      cover.set(withDelay(NATIVE_FADE_MS, withTiming(0, { ...move, easing: Easing.bezier(...ease.exit) })));
      homeMascotShown.set(withDelay(NATIVE_FADE_MS + duration.splashFlight, withTiming(1, handOver)));
      headShown.set(
        withDelay(
          NATIVE_FADE_MS + duration.splashFlight,
          withTiming(0, handOver, (finished) => {
            if (finished) scheduleOnRN(finish);
          }),
        ),
      );
      // She takes her pose once she is the one on screen.
      landed.current = setTimeout(finishLanding, NATIVE_FADE_MS + duration.splashFlight + duration.fast);
    };
    const start = () => {
      if (reduceMotion || head.current === null) {
        fadeAway();
        return;
      }
      const self = head.current;
      findLandingSpot((spot) => {
        if (spot === null) {
          fadeAway();
          return;
        }
        self.measureInWindow((x, y, width) => {
          if (width === 0) fadeAway();
          else fly(flightTo({ x, y, size: width }, spot));
        });
      });
    };
    const stop = () => {
      if (landed.current !== null) clearTimeout(landed.current);
    };
    if (isAppRevealed()) {
      start();
      return stop;
    }
    const unsubscribe = onAppRevealed(start);
    return () => {
      unsubscribe();
      stop();
    };
  }, [reduceMotion, head, cover, headShown, progress, flight]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));
  const headStyle = useAnimatedStyle(() => {
    const { dx, dy, scale } = flight.get();
    const at = progress.get();
    return {
      opacity: headShown.get(),
      transform: [{ translateX: dx * at }, { translateY: dy * at }, { scale: 1 + (scale - 1) * at }],
    };
  });

  if (gone) return null;
  return (
    <View
      testID="splash-handoff"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.cover, coverStyle]} />
      <View style={styles.middle}>
        <Animated.View ref={head} collapsable={false} style={[styles.head, headStyle]}>
          {/* No fade-in (Android's default is 300 ms): it must be there, whole, before the native splash goes. */}
          <Image source={splashHead} style={styles.head} fadeDuration={0} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: iconViolet },
  middle: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  head: { width: splashArt.imageWidth, height: splashArt.imageWidth },
});
