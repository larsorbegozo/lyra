import { Tabs } from 'expo-router/js-tabs';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { StartGate } from '@/features/onboarding/start-gate';
import { giveSelectionTick } from '@/ui/feedback';
import { duration } from '@/ui/theme';

import { TabBar } from './tab-bar';
import { TABS } from './tabs';

/** Connects the pill to the navigator: a press is announced first, so a screen in view can scroll to its top. */
function renderTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const current = state.routes[state.index].name;
  return (
    <TabBar
      current={current}
      bottomInset={insets.bottom}
      onPress={(name) => {
        const route = state.routes.find((candidate) => candidate.name === name);
        if (route === undefined) return;
        const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (name === current || event.defaultPrevented) return;
        giveSelectionTick();
        navigateToTab(route.key);
      }}
    />
  );
}

/** The five tabs (design/DESIGN.md §13). Android back on any other goes to Inicio first. */
export function TabsLayout() {
  return (
    <StartGate>
      <Tabs
        tabBar={renderTabBar}
        // Inicio is in the middle of the bar, so "initial" is the route file's anchor, not the first tab.
        backBehavior="initialRoute"
        // Leave detachInactiveScreens at its default: with it off, a tab's Skia drawings stay blank on coming back (iOS).
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          transitionSpec: { animation: 'timing', config: { duration: duration.fast } },
        }}
      >
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.route} name={tab.route} />
        ))}
      </Tabs>
    </StartGate>
  );
}
