import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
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
import { duration, ease, useTheme } from '@/ui/theme';

/** The routes that show a sheet over the screen below rather than a screen of their own. */
const SHEETS = new Set(['languages', 'edit-profile']);

/** The ways a screen is closed. Anything else that removes it (a replace) goes ahead at once. */
const CLOSING = new Set(['GO_BACK', 'POP', 'POP_TO_TOP']);

/**
 * Holds a screen on the stack while it leaves: closing it (its button, Android back, a sheet's drag) first runs the way
 * out, from 0 to 1, and only then removes it. Android's own closing animation can start after the screen's content is
 * already gone, which reads as a hard cut.
 */
function useExitProgress() {
  const navigation = useNavigation();
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<'open' | 'leaving' | 'gone'>('open');
  const remove = useRef<() => void>(() => {});
  const away = useSharedValue(0);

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
    const timing = reduceMotion
      ? { duration: duration.fast, reduceMotion: ReduceMotion.Never }
      : { duration: duration.base, easing: Easing.bezier(...ease.exit) };
    away.set(
      withTiming(1, timing, () => {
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
 * A screen that opened over another leaves by sliding down with its content on it, or fading with reduce motion
 * (design/DESIGN.md §13). Its route is see-through (`_layout.tsx`), so this paints the page and the screen below shows
 * as it moves.
 */
function ScreenExit({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const away = useExitProgress();
  const style = useAnimatedStyle(() =>
    reduceMotion ? { opacity: 1 - away.get() } : { transform: [{ translateY: away.get() * height }] },
  );
  return (
    <Animated.View style={[styles.screen, { backgroundColor: colors.background }, style]}>
      {/* Its blocks wait for the slide that brings it in (design/DESIGN.md §6, Entrances). */}
      <ArrivalWait value={duration.slow}>{children}</ArrivalWait>
    </Animated.View>
  );
}

/** The same for a route that shows a sheet: the sheet and its scrim leave each their own way (`BottomSheet`). */
function SheetExit({ children }: { children: ReactNode }) {
  const away = useExitProgress();
  return <SheetExitContext value={away}>{children}</SheetExitContext>;
}

/** The root stack's `screenLayout`: every screen but the tabs, which have nothing under them, leaves with a motion. */
export function exitLayout({ route, children }: { route: { name: string }; children: ReactElement }): ReactElement {
  if (route.name === '(tabs)') return children;
  const Exit = SHEETS.has(route.name) ? SheetExit : ScreenExit;
  return <Exit>{children}</Exit>;
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
