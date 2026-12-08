import { useEffect, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  ReduceMotion,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { duration } from '@/ui/theme';

/**
 * Palabras' band slide (design/DESIGN.md §14, Learn): the header over the path moves up by as much as the path has
 * scrolled, up to the band's height, and all the way while a list covers the path (`hidden`). The band's height is
 * measured; the slide runs on the UI thread, so no React state changes while scrolling.
 */
export function useBandSlide(hidden: boolean) {
  const [bandHeight, setBandHeight] = useState(0);
  const band = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const hiding = useSharedValue(0);

  useEffect(() => {
    hiding.set(withTiming(hidden ? 1 : 0, { duration: duration.fast, reduceMotion: ReduceMotion.System }));
  }, [hiding, hidden]);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });
  const headerStyle = useAnimatedStyle(() => {
    const collapsed = Math.min(Math.max(scrolled.get(), 0), band.get());
    return { transform: [{ translateY: -Math.max(collapsed, hiding.get() * band.get()) }] };
  });
  const onBandLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    setBandHeight(height);
    band.set(height);
  };

  return { bandHeight, onBandLayout, onScroll, headerStyle };
}
