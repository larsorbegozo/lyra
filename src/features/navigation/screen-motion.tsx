import { useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { I18nManager, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ArrivalWait } from '@/ui/arrive';
import { SheetExitContext } from '@/ui/bottom-sheet';
import { homeArt } from '@/ui/home-art';
import { TAB_HEADER_ROW } from '@/ui/tab-header-layout';
import { duration, ease, screenGutter, useTheme } from '@/ui/theme';

/** The routes that show a sheet over the screen below rather than a screen of their own. */
const SHEETS = new Set(['languages', 'edit-profile', 'part-done']);

/** The ways a screen is closed. Anything else that removes it (a replace) goes ahead at once. */
const CLOSING = new Set(['GO_BACK', 'POP', 'POP_TO_TOP']);

type Curve = readonly [number, number, number, number];

interface Leg {
  ms: number;
  curve: Curve;
}

/**
 * How a screen of its own arrives and leaves (design/DESIGN.md §6, Screens): where it starts, as shares of the window,
 * how long each way takes and how soon it is solid. A screen that goes back a short distance leaves on the standard curve: on the exit curve
 * it hardly moved before it was gone, which read as a cut.
 */
export const MOTIONS = {
  /** A step further into what the learner was reading. */
  step: {
    enter: { ms: duration.screen, curve: ease.standard },
    exit: { ms: duration.base, curve: ease.standard },
    from: { x: 0.25, y: 0, scale: 1 },
    solidAt: 2,
    fromAvatar: false,
  },
  /** Perfil: it grows out of the avatar that opens it, as a round bubble that squares off as it fills the screen. */
  avatar: {
    enter: { ms: duration.slow, curve: ease.grow },
    exit: { ms: duration.base, curve: ease.standard },
    from: { x: 0, y: 0, scale: 0.1 },
    // Solid sooner: the bubble has to be seen while it is small.
    solidAt: 5,
    fromAvatar: true,
  },
  /** Starting to do something. */
  activity: {
    enter: { ms: duration.activity, curve: ease.enter },
    exit: { ms: duration.base, curve: ease.exit },
    // It settles from a touch larger than the screen, so no edge ever shows while it scales.
    from: { x: 0, y: 0, scale: 1.025 },
    solidAt: 2,
    fromAvatar: false,
  },
};

export type ScreenKind = keyof typeof MOTIONS;

/**
 * Set by a screen that opens in the place of the one before it (such as the restore screen the account opens), so
 * it only fades in, with the screen it replaces still behind it.
 */
export const IN_PLACE = { inPlace: '1' } as const;

const isInPlace = (params: object | undefined) => params !== undefined && 'inPlace' in params;

/**
 * The navigator's own part in opening a screen. It does nothing for a screen that moves itself in; it fades in the
 * sheets, the tabs, and a screen that takes another's place, because only the navigator can keep the old one behind.
 */
export function navigatorAnimation(route: { name: string; params?: object }): 'fade' | 'none' {
  return route.name === '(tabs)' || SHEETS.has(route.name) || isInPlace(route.params) ? 'fade' : 'none';
}

/**
 * Holds a screen on the stack while it leaves: closing it (its button, Android back, a sheet's drag) first runs the way
 * out, from 0 to 1, and only then removes it. Android's own closing animation can start after the screen's content is
 * already gone, which reads as a hard cut. With `enterMs` it also runs the way in, from 1 to 0, as it opens.
 */
function useAwayProgress(exit: Leg, enter?: Leg) {
  const navigation = useNavigation();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<'open' | 'leaving' | 'gone'>('open');
  const remove = useRef<() => void>(() => {});
  const away = useSharedValue(enter === undefined ? 0 : 1);

  const timing = useCallback(
    (ms: number, [x1, y1, x2, y2]: Curve) =>
      reduceMotion
        ? { duration: duration.fast, reduceMotion: ReduceMotion.Never }
        : { duration: ms, easing: Easing.bezier(x1, y1, x2, y2) },
    [reduceMotion],
  );

  useEffect(() => {
    if (enter !== undefined) away.set(withTiming(0, timing(enter.ms, enter.curve)));
  }, [away, enter, timing]);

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
      withTiming(1, timing(exit.ms, exit.curve), () => {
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

/** Where the middle of the tabs' avatar is: at the start of the header's row (`TabHeader`). */
function useAvatarPoint(): [number, number, number] {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const inset = screenGutter + homeArt.avatarRim.width / 2;
  return [I18nManager.isRTL ? width - inset : inset, insets.top + TAB_HEADER_ROW / 2, 0];
}

/**
 * A screen that opens over another moves in and out with its content on it, or fades with reduce motion
 * (design/DESIGN.md §6, Screens). Its route is see-through (`_layout.tsx`), so this paints the page and the screen below
 * shows as it moves.
 *
 * Every route file wraps its screen in this, and not the navigator's `screenLayout`: the router only holds a screen on
 * the stack for a `usePreventRemove` called from inside that screen.
 */
export function movingScreen<Props extends object>(Screen: ComponentType<Props>, kind: ScreenKind = 'step') {
  const { enter, exit, from, solidAt, fromAvatar } = MOTIONS[kind];
  return function MovingScreen(props: Props) {
    const { colors } = useTheme();
    const reduceMotion = useReducedMotion();
    const { width, height } = useWindowDimensions();
    const avatar = useAvatarPoint();
    const params = useLocalSearchParams();
    // Read once: a route's params can change while it is open, and it must not arrive twice.
    const [inPlace] = useState(() => isInPlace(params));
    const away = useAwayProgress(exit, inPlace ? undefined : enter);
    const style = useAnimatedStyle(() => {
      const gone = away.get();
      if (reduceMotion) return { opacity: 1 - gone };
      return {
        // Solid early (`solidAt` 2 is halfway), so the two screens are not read through each other for long.
        opacity: Math.min(1, (1 - gone) * solidAt),
        borderRadius: fromAvatar ? (gone * width) / 2 : 0,
        transform: [
          { translateX: gone * from.x * width },
          { translateY: gone * from.y * height },
          { scale: 1 - gone * (1 - from.scale) },
        ],
      };
    });
    return (
      <Animated.View
        style={[
          styles.screen,
          { backgroundColor: colors.background },
          fromAvatar && { transformOrigin: avatar },
          style,
        ]}
      >
        {/* Its blocks wait for it to be nearly in place (design/DESIGN.md §6, Entrances). */}
        <ArrivalWait value={duration.screenBlocks}>
          <Screen {...props} />
        </ArrivalWait>
      </Animated.View>
    );
  };
}

/** The same for a route that shows a sheet: the sheet and its scrim leave each their own way (`BottomSheet`). */
export function movingSheet<Props extends object>(Screen: ComponentType<Props>) {
  return function MovingSheet(props: Props) {
    const away = useAwayProgress({ ms: duration.base, curve: ease.exit });
    return (
      <SheetExitContext value={away}>
        <Screen {...props} />
      </SheetExitContext>
    );
  };
}

const styles = StyleSheet.create({ screen: { flex: 1, overflow: 'hidden' } });
