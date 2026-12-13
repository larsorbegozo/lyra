import { useIsFocused } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useReducedMotion } from 'react-native-reanimated';

import { StartGate } from '@/features/onboarding/start-gate';
import { giveSelectionTick } from '@/ui/feedback';
import { NightScene } from '@/ui/night-scene';
import { ThemeProvider } from '@/ui/theme';

import { FadeOnFocus } from './fade-on-focus';
import { TabBar } from './tab-bar';
import { TabHeader } from './tab-header';
import { TABS } from './tabs';

/** Connects the pill to the navigator: a press is announced first, so a screen in view can scroll to its top. */
function renderTabBar({ state, position, emitter, navigateToTab, insets }: MaterialTopTabBarProps) {
  const current = state.routes[state.index].name;
  return (
    <TabBar
      current={current}
      position={position}
      bottomInset={insets.bottom}
      onPress={(name) => {
        const route = state.routes.find((candidate) => candidate.name === name);
        if (route === undefined) return;
        const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (name === current || event.defaultPrevented) return;
        // A press ticks at once. A swipe gives none: the pager settles after the finger has left, so a tick would come
        // late (design/DESIGN.md §13).
        giveSelectionTick();
        navigateToTab(route.key);
      }}
    />
  );
}

/**
 * The five tabs (design/DESIGN.md §13), side by side in a pager: a swipe or a press moves between them. Android back on
 * any other goes to Inicio first. They are night screens in both schemes (design/REDESIGN-2026-12.md): the scene sits
 * behind the pager and the header floats over it, both still while the screens slide, so the screens are transparent.
 */
export function TabsLayout() {
  // With reduce motion a press does not slide the row: the screen it opens fades in.
  const reduceMotion = useReducedMotion();
  // A screen opened over the tabs keeps them mounted, so the light status bar is only asked for while they are in view.
  const focused = useIsFocused();
  return (
    <StartGate>
      <ThemeProvider scheme="dark">
        <View style={styles.layout}>
          {focused && <StatusBar style="light" />}
          <NightScene />
          <TopTabs
            tabBar={renderTabBar}
            tabBarPosition="bottom"
            // Inicio is in the middle of the bar, so "initial" is the route file's anchor, not the first tab.
            backBehavior="initialRoute"
            screenOptions={{ animationEnabled: !reduceMotion, sceneStyle: styles.scene }}
            screenLayout={({ children }) => <FadeOnFocus active={reduceMotion}>{children}</FadeOnFocus>}
          >
            {TABS.map((tab) => (
              // The Camino scrolls vertically over the whole screen, so a sideways swipe there would steal its scroll.
              <TopTabs.Screen key={tab.route} name={tab.route} options={{ swipeEnabled: tab.route !== 'index' }} />
            ))}
          </TopTabs>
          <TabHeader />
        </View>
      </ThemeProvider>
    </StartGate>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1 },
  scene: { backgroundColor: 'transparent' },
});
