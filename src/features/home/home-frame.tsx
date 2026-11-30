import { useIsFocused, useScrollToTop } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance, ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NightScreen } from '@/ui/night-screen';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';

import { Horizon } from './horizon';

interface HomeFrameProps {
  /** The top of Home: the brand and the constellation. */
  sky: ReactNode;
  children: ReactNode;
}

/**
 * The screen Home scrolls in (design/DESIGN.md §2): a night screen in dark mode, and in light mode paper under a night
 * horizon. This is the one place Home's two looks differ.
 */
export function HomeFrame(props: HomeFrameProps) {
  const { scheme } = useTheme();
  if (scheme === 'light') return <PaperHome {...props} />;
  return (
    <NightScreen seed="home">
      <HomeScroll>
        <View style={styles.sky}>{props.sky}</View>
        {props.children}
      </HomeScroll>
    </NightScreen>
  );
}

/** Light mode: the status bar is light while the horizon is under it, and dark once it has scrolled away. */
function PaperHome({ sky, children }: HomeFrameProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // A screen covered by another stays mounted, so the status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  const depth = useRef(Infinity);
  // State changes only when the scroll crosses the horizon.
  const [onPaper, setOnPaper] = useState(false);
  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
    setOnPaper(nativeEvent.contentOffset.y + insets.top / 2 > depth.current);

  return (
    <View style={[styles.paper, { backgroundColor: colors.background }]}>
      {focused && <StatusBar style={onPaper ? 'dark' : 'light'} />}
      <HomeScroll onScroll={onScroll}>
        <Horizon
          above={insets.top + space.s6}
          onDepth={(value) => {
            depth.current = value;
          }}
        >
          {sky}
        </Horizon>
        {children}
      </HomeScroll>
    </View>
  );
}

/** Home's scroll: under the status bar, clear of the tab bar, and back to the top when its tab is pressed again. */
function HomeScroll({ onScroll, children }: Pick<ScrollViewProps, 'onScroll' | 'children'>) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s6, paddingBottom: clearance }]}
      onScroll={onScroll}
      scrollEventThrottle={16}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  paper: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter },
  sky: { gap: space.s6 },
});
