import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { duration, spring } from './theme';

interface SwipePagerProps {
  /** The page shown, from 0. Changing it, by swiping or otherwise, is up to the owner. */
  page: number;
  /** How many pages there are: a swipe past either end is resisted and springs back. */
  count: number;
  onPageChange: (page: number) => void;
  /** What the current page shows. */
  children: ReactNode;
  testID?: string;
}

/** How far a finger goes sideways before the swipe starts, and up or down before it is left to the scroll, in dp. */
const START_X = 12;
const GIVE_UP_Y = 12;
/** A swipe turns the page past this share of the screen's width, or when flicked faster than this (dp per second). */
const TURN_SHARE = 0.2;
const TURN_VELOCITY = 600;
/** The share of the finger's movement the page follows when there is no page that way. */
const END_RESISTANCE = 0.25;
/** How far to the side, as a share of the screen's width, the new page comes in from. */
const ENTER_SHARE = 0.35;

/**
 * Lets a page be changed by sliding it sideways: it follows the finger, and the next one slides in from the side it was
 * pulled from. It is an extra way, never the only one: keep buttons that do the same, for screen readers.
 */
export function SwipePager({ page, count, onPageChange, children, testID }: SwipePagerProps) {
  const { width } = useWindowDimensions();
  const offset = useSharedValue(0);
  /** Which way the last swipe turned, until the new page has come in. */
  const turned = useRef(0);

  // Brought in once the new page is what is drawn, so the old one never shows on the way in.
  useLayoutEffect(() => {
    if (turned.current === 0) return;
    offset.set(turned.current * width * ENTER_SHARE);
    offset.set(withTiming(0, { duration: duration.base }));
    turned.current = 0;
  }, [page, width, offset]);

  const turn = (step: number) => {
    turned.current = step;
    onPageChange(page + step);
  };

  const hasPage = (step: number) => {
    'worklet';
    return page + step >= 0 && page + step < count;
  };

  const pan = usePanGesture({
    testID,
    activeOffsetX: [-START_X, START_X],
    failOffsetY: [-GIVE_UP_Y, GIVE_UP_Y],
    onUpdate: ({ translationX }) => {
      'worklet';
      offset.set(hasPage(translationX < 0 ? 1 : -1) ? translationX : translationX * END_RESISTANCE);
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      'worklet';
      const step = translationX < 0 ? 1 : -1;
      const far = Math.abs(translationX) > width * TURN_SHARE || velocityX * -step > TURN_VELOCITY;
      if (!canceled && far && hasPage(step)) scheduleOnRN(turn, step);
      else offset.set(withSpring(0, spring.settle));
    },
  });

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style}>{children}</Animated.View>
    </GestureDetector>
  );
}
