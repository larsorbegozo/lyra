import { router } from 'expo-router';
import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { KeyboardScreen } from '@/features/games/keyboard-screen';

import { SETTLE_SCALE, settleIn } from './sheet-motion';
import { radius, screenGutter, space, spring, useTheme } from './theme';

/** How far down, in dp, the sheet must be dragged to close, or how fast. */
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 800;
/** Movement before a drag starts, so a tap on the top of the sheet stays a tap. */
const DRAG_START = 8;

const close = () => router.back();

/**
 * How far a sheet that is closing has gone, from 0 to 1. The route showing the sheet provides it (`exitLayout`) and the
 * sheet moves with it; outside such a route there is none.
 */
export const SheetExitContext = createContext<SharedValue<number> | null>(null);

interface BottomSheetProps {
  /** What a screen reader calls the scrim, which closes the sheet. */
  closeLabel: string;
  /** Rows of the sheet are this far apart. */
  gap?: number;
  /** Art that draws the sheet, its handle included, instead of the plain surface. It does not scroll. */
  backdrop?: ReactNode;
  children: ReactNode;
}

/**
 * A sheet over the screen below (design/DESIGN.md §14, Language menu): `surface`, `radiusXl` on top, a scrim behind. It
 * closes with a drag down on its handle, a tap on the scrim or Android back. Everything in it scrolls, so at the largest
 * text sizes every row can still be reached, and it rises with the keyboard when a field is typed into. The route
 * showing it is see-through and fades in (`_layout.tsx`); the sheet itself settles in from a little smaller, and fades
 * back out as it closes while the scrim fades.
 */
export function BottomSheet({ closeLabel, gap = space.s1, backdrop, children }: BottomSheetProps) {
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const drag = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetY: DRAG_START,
    onUpdate: ({ translationY }) => {
      'worklet';
      drag.set(Math.max(0, translationY));
    },
    onDeactivate: ({ translationY, velocityY, canceled }) => {
      'worklet';
      if (!canceled && (translationY > CLOSE_DISTANCE || velocityY > CLOSE_VELOCITY)) scheduleOnRN(close);
      else drag.set(withSpring(0, spring.settle));
    },
  });
  const exit = useContext(SheetExitContext);
  const sheetStyle = useAnimatedStyle(() => {
    const away = exit?.get() ?? 0;
    // It leaves as it arrived: fading, a little smaller (with reduce motion, only fading). A drag still follows the finger.
    return {
      opacity: 1 - away,
      transform: [{ translateY: drag.get() }, { scale: reduceMotion ? 1 : 1 - away * (1 - SETTLE_SCALE) }],
    };
  });
  const scrimStyle = useAnimatedStyle(() => ({ opacity: 1 - (exit?.get() ?? 0) }));

  return (
    <KeyboardScreen style={styles.screen}>
      <Animated.View style={[StyleSheet.absoluteFill, scrimStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={close}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
        />
      </Animated.View>
      <Animated.View
        // With reduce motion the whole screen fades in instead (the route's animation, design/DESIGN.md §6).
        entering={reduceMotion ? undefined : settleIn}
        style={[
          styles.sheet,
          backdrop === undefined && [styles.plain, { backgroundColor: colors.surface }],
          { paddingBottom: insets.bottom + space.s4 },
          sheetStyle,
        ]}
      >
        {backdrop !== undefined && (
          <View style={[StyleSheet.absoluteFill, styles.backdrop]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {backdrop}
          </View>
        )}
        <GestureDetector gesture={pan}>
          <View style={[styles.grip, { minHeight: size.touchMin }]}>
            {backdrop === undefined && <View style={[styles.handle, { backgroundColor: colors.border }]} />}
          </View>
        </GestureDetector>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap }}>
          {children}
        </ScrollView>
      </Animated.View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '85%',
    paddingHorizontal: screenGutter,
  },
  plain: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  backdrop: { pointerEvents: 'none' },
  // The band the sheet is dragged by: the handle, with room around it to be grabbed.
  grip: { alignItems: 'center', justifyContent: 'center' },
  handle: { width: space.s8, height: space.s1, borderRadius: radius.pill },
});
