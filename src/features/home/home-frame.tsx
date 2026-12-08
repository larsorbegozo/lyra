import { useIsFocused, useScrollToTop } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { homeTopSpace, screenGutter, space, useTheme } from '@/ui/theme';

import { Horizon } from './horizon';

interface HomeFrameProps {
  /** The top of Home, on the night horizon: the brand and Lyra. */
  night: ReactNode;
  children: ReactNode;
}

/**
 * The screen Home scrolls in (design/DESIGN.md §2): the page of the theme under a night horizon. It scrolls under the
 * status bar, stays clear of the tab bar and goes back to the top when its tab is pressed again.
 */
export function HomeFrame({ night, children }: HomeFrameProps) {
  const { scheme, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  // A screen covered by another stays mounted, so the status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  const depth = useRef(Infinity);
  // The screen's top padding, which the band reaches back over.
  const top = insets.top + homeTopSpace;
  // State changes only when the scroll crosses the horizon.
  const [belowHorizon, setBelowHorizon] = useState(false);
  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
    setBelowHorizon(nativeEvent.contentOffset.y + insets.top / 2 > depth.current);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The status bar is dark only over paper: the light page, once the horizon has scrolled away. */}
      {focused && <StatusBar style={scheme === 'light' && belowHorizon ? 'dark' : 'light'} />}
      <ScrollView
        ref={scroll}
        contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: clearance }]}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <Horizon
          above={top}
          onDepth={(value) => {
            depth.current = value;
          }}
        >
          {night}
        </Horizon>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter },
});
