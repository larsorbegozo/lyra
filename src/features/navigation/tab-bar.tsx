import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { giveSelectionTick } from '@/ui/feedback';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { TAB_BAR_GAP, TAB_BAR_SIDE } from '@/ui/tab-bar-layout';
import { duration, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import { TABS } from './tabs';

type Tab = (typeof TABS)[number];

/**
 * How far a tab's label follows the system font size. Five labels do not fit a phone's width at the largest sizes
 * (design/DESIGN.md §16, open).
 */
const LABEL_SCALE_CAP = 1.15;

interface TabBarProps {
  /** The route in view. */
  current: string;
  /** Called for every press, also on the tab already in view (which scrolls its screen to the top). */
  onPress: (route: Tab['route']) => void;
  /** The system's bottom inset. */
  bottomInset: number;
}

/**
 * The floating pill (design/DESIGN.md §13). On Inicio, a night screen, it takes the dark palette like everything on it.
 * It steps out of the way while the keyboard is up.
 */
export function TabBar(props: TabBarProps) {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  if (typing) return null;

  const pill = <Pill {...props} />;
  return props.current === 'index' ? <ThemeProvider scheme="dark">{pill}</ThemeProvider> : pill;
}

function Pill({ current, onPress, bottomInset }: TabBarProps) {
  const { t } = useTranslation();
  const { colors, elevation, radius, size } = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(duration.fast)}
      exiting={FadeOut.duration(duration.instant)}
      accessibilityRole="tablist"
      accessibilityLabel={t('tabs.label')}
      style={[
        styles.pill,
        { backgroundColor: colors.surface },
        elevation[2],
        { minHeight: size.tabBarHeight, borderRadius: radius.pill, bottom: bottomInset + TAB_BAR_GAP },
      ]}
    >
      {TABS.map((tab, index) => (
        <TabButton
          key={tab.route}
          tab={tab}
          position={index + 1}
          active={tab.route === current}
          onPress={() => {
            if (tab.route !== current) giveSelectionTick();
            onPress(tab.route);
          }}
        />
      ))}
    </Animated.View>
  );
}

interface TabButtonProps {
  tab: Tab;
  position: number;
  active: boolean;
  onPress: () => void;
}

function TabButton({ tab, position, active, onPress }: TabButtonProps) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const { style: popStyle, pop } = usePop();
  useEffect(() => {
    if (active) pop();
  }, [active, pop]);

  const name = t(tab.label);
  // A "Pronto" tab looks locked until it is the one in view.
  const locked = tab.soon && !active;
  const icon = active ? colors.primary : locked ? colors.textDisabled : colors.textMuted;
  const text = active ? 'primaryText' : locked ? 'textDisabled' : 'textMuted';

  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t(tab.soon ? 'tabs.positionSoon' : 'tabs.position', {
        name,
        position,
        total: TABS.length,
      })}
      style={styles.tab}
      surfaceStyle={() => [styles.surface, { minHeight: size.touchMin }]}
    >
      <Animated.View
        style={[
          styles.icon,
          popStyle,
          { borderRadius: radius.pill },
          active && { backgroundColor: colors.primarySoft },
        ]}
      >
        <Icon name={tab.icon} color={icon} size={size.iconMd} filled={active} />
        {tab.soon && (
          <View style={styles.lock}>
            <Icon name="lock" color={icon} size={space.s3} filled />
          </View>
        )}
      </Animated.View>
      <ThemedText
        variant="tabLabel"
        color={text}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={LABEL_SCALE_CAP}
      >
        {name}
      </ThemedText>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: TAB_BAR_SIDE,
    right: TAB_BAR_SIDE,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.s1,
  },
  tab: { flex: 1 },
  surface: { alignItems: 'center', justifyContent: 'center', paddingVertical: space.s1 },
  icon: { paddingHorizontal: space.s3, paddingVertical: space.s1 },
  lock: { position: 'absolute', top: 0, right: space.s1 },
});
