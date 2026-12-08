import { useNavigation, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ArrivalWait } from '@/ui/arrive';
import { SheetExitContext } from '@/ui/bottom-sheet';
import { duration, ease, exitDurationShare, useTheme } from '@/ui/theme';

/** The routes that show a sheet over the screen below rather than a screen of their own. */
const SHEETS = new Set(['languages', 'edit-profile']);

/** The routes where the learner starts doing something, rather than going a step further into what they were reading. */
const ACTIVITIES = new Set(['session', 'repaso', 'contrarreloj/run', 'onboarding']);

/** The ways a screen is closed. Anything else that removes it (a replace) goes ahead at once. */
const CLOSING = new Set(['GO_BACK', 'POP', 'POP_TO_TOP']);

/**
 * How a screen of its own arrives, and leaves the same way (design/DESIGN.md §6, Screens): from where it starts, as
 * shares of the window, and how long it takes to arrive.
 */
const STEP = { enterMs: duration.screen, x: 0.25, y: 0, scale: 1, origin: '50% 50%' };
/** Perfil grows from the avatar that opens it, at the top right of Inicio. */
const FROM_AVATAR = { enterMs: duration.screen, x: 0, y: 0, scale: 0.9, origin: '92% 6%' };
const ACTIVITY = { enterMs: duration.slow, x: 0, y: 0.12, scale: 0.96, origin: '50% 50%' };

const motionOf = (name: string) => (name === 'profile' ? FROM_AVATAR : ACTIVITIES.has(name) ? ACTIVITY : STEP);

interface Route {
  name: string;
  params?: object;
}

/**
 * Set by a screen that opens in the place of the one before it (`router.replace`), such as the group whose part a key
 * just opened: it only fades in, with the screen it replaces still behind it.
 */
export const IN_PLACE = { inPlace: '1' } as const;

const isInPlace = (route: Route) => route.params !== undefined && 'inPlace' in route.params;

/**
 * The navigator's own part in opening a screen. It does nothing for a screen that moves itself in; it fades in the
 * sheets, the tabs, and a screen that takes another's place, because only the navigator can keep the old one behind.
 */
export function navigatorAnimation(route: Route): 'fade' | 'none' {
  return route.name === '(tabs)' || SHEETS.has(route.name) || isInPlace(route) ? 'fade' : 'none';
}

/**
 * Holds a screen on the stack while it leaves: closing it (its button, Android back, a sheet's drag) first runs the way
 * out, from 0 to 1, and only then removes it. Android's own closing animation can start after the screen's content is
 * already gone, which reads as a hard cut. With `enterMs` it also runs the way in, from 1 to 0, as it opens.
 */
function useAwayProgress(exitMs: number, enterMs?: number) {
  const navigation = useNavigation();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<'open' | 'leaving' | 'gone'>('open');
  const remove = useRef<() => void>(() => {});
  const away = useSharedValue(enterMs === undefined ? 0 : 1);

  const timing = useCallback(
    (ms: number, [x1, y1, x2, y2]: readonly [number, number, number, number]) =>
      reduceMotion
        ? { duration: duration.fast, reduceMotion: ReduceMotion.Never }
        : { duration: ms, easing: Easing.bezier(x1, y1, x2, y2) },
    [reduceMotion],
  );

  useEffect(() => {
    if (enterMs !== undefined) away.set(withTiming(0, timing(enterMs, ease.standard)));
  }, [away, enterMs, timing]);

  usePreventRemove(phase !== 'gone', ({ data, repeat }) => {
    if (phase !== 'open') return;
    remove.current = repeat;
    // A screen under another one has nothing to show on its way out.
    if (!CLOSING.has(data.action.type) || !navigation.isFocused()) {
      setPhase('gone');
      return;
    }
    // The screen is already out of view when it is removed, so the navigator has nothing left to animate.
    navigation.setOptions({ animation: 'none' });
    setPhase('leaving');
    away.set(
      withTiming(1, timing(exitMs, ease.exit), () => {
        'worklet';
        scheduleOnRN(setPhase, 'gone');
      }),
    );
  });

  useEffect(() => {
    if (phase === 'gone') remove.current();
  }, [phase]);

  return away;
}

/**
 * A screen that opens over another moves in and out with its content on it, or fades with reduce motion
 * (design/DESIGN.md §6, Screens). Its route is see-through (`_layout.tsx`), so this paints the page and the screen below
 * shows as it moves.
 */
function ScreenMotion({ route, children }: { route: Route; children: ReactNode }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { enterMs, x, y, scale, origin } = motionOf(route.name);
  // Read once: a route's params can change while it is open, and it must not arrive twice.
  const [inPlace] = useState(() => isInPlace(route));
  const away = useAwayProgress(enterMs * exitDurationShare, inPlace ? undefined : enterMs);
  const style = useAnimatedStyle(() => {
    const gone = away.get();
    if (reduceMotion) return { opacity: 1 - gone };
    return {
      // Solid by halfway, so the two screens are not read through each other for long.
      opacity: Math.min(1, (1 - gone) * 2),
      transform: [
        { translateX: gone * x * width },
        { translateY: gone * y * height },
        { scale: 1 - gone * (1 - scale) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.screen, { backgroundColor: colors.background, transformOrigin: origin }, style]}>
      {/* Its blocks wait for it to be nearly in place (design/DESIGN.md §6, Entrances). */}
      <ArrivalWait value={duration.screenBlocks}>{children}</ArrivalWait>
    </Animated.View>
  );
}

/** The same for a route that shows a sheet: the sheet and its scrim leave each their own way (`BottomSheet`). */
function SheetExit({ children }: { children: ReactNode }) {
  const away = useAwayProgress(duration.base);
  return <SheetExitContext value={away}>{children}</SheetExitContext>;
}

/** The root stack's `screenLayout`: every screen but the tabs, which have nothing under them, moves as its kind does. */
export function motionLayout({ route, children }: { route: Route; children: ReactElement }): ReactElement {
  if (route.name === '(tabs)') return children;
  if (SHEETS.has(route.name)) return <SheetExit>{children}</SheetExit>;
  return <ScreenMotion route={route}>{children}</ScreenMotion>;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
