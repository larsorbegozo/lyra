import { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { giveSelectionTick } from '@/ui/feedback';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { TAB_BAR_GAP, TAB_BAR_RAISE, TAB_BAR_SIDE } from '@/ui/tab-bar-layout';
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

/** A tick for each change of tab, however it came: a press or a swipe. */
function useTickOnChange(current: string) {
  const last = useRef(current);
  useEffect(() => {
    if (last.current !== current) giveSelectionTick();
    last.current = current;
  }, [current]);
}

function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setUp(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setUp(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return up;
}

/**
 * The floating pill (design/DESIGN.md §13). Over a night screen it takes the dark palette like everything on it.
 * It steps out of the way while the keyboard is up.
 */
export function TabBar(props: TabBarProps) {
  const { current } = props;
  useTickOnChange(current);
  const typing = useKeyboardUp();
  const { scheme } = useTheme();
  if (typing) return null;

  const night = TABS.some((tab) => tab.route === current && tab.night);
  // Always inside a provider: adding or removing one would remount the bar, which then fades out and in again.
  return (
    <ThemeProvider scheme={night ? 'dark' : scheme}>
      <Pill {...props} />
    </ThemeProvider>
  );
}

/**
 * The pill and its tabs. The tabs are drawn beside the pill, not inside it, in a box tall enough for the raised circle:
 * Android gives no touches to what sticks out of its parent.
 */
function Pill({ current, onPress, bottomInset }: TabBarProps) {
  const { t } = useTranslation();
  const { colors, elevation, radius, size } = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(duration.fast)}
      exiting={FadeOut.duration(duration.instant)}
      pointerEvents="box-none"
      style={[styles.bar, { bottom: bottomInset + TAB_BAR_GAP }]}
    >
      <View
        style={[
          styles.pill,
          { backgroundColor: colors.surface },
          elevation[2],
          { height: size.tabBarHeight, borderRadius: radius.pill },
        ]}
      />
      <View
        accessibilityRole="tablist"
        accessibilityLabel={t('tabs.label')}
        pointerEvents="box-none"
        // As high as the pill under it, or Android draws the pill's shadow layer over the tabs.
        style={[styles.tabs, { minHeight: size.tabBarHeight + TAB_BAR_RAISE, elevation: elevation[2].elevation }]}
      >
        {TABS.map((tab, index) => (
          <TabButton
            key={tab.route}
            tab={tab}
            position={index + 1}
            active={tab.route === current}
            onPress={() => onPress(tab.route)}
          />
        ))}
      </View>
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
  const { colors, size } = useTheme();
  const { style: popStyle, pop } = usePop();
  useEffect(() => {
    if (active) pop();
  }, [active, pop]);

  const name = t(tab.label);
  // A "Pronto" tab looks locked until it is the one in view.
  const locked = tab.soon && !active;
  const text = active ? 'primaryText' : locked ? 'textDisabled' : 'textMuted';
  const Mark = tab.raised ? RaisedMark : FlatMark;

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
      // The raised tab takes the box's whole height; the others only the pill's.
      style={[styles.tab, !tab.raised && { height: size.tabBarHeight }]}
      surfaceStyle={() => [styles.surface, tab.raised ? styles.raisedSurface : styles.flatSurface]}
    >
      <Animated.View style={popStyle}>
        <Mark tab={tab} active={active} resting={locked ? colors.textDisabled : colors.textMuted} />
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

interface MarkProps {
  tab: Tab;
  active: boolean;
  /** The icon's color while the tab is not the one in view. */
  resting: string;
}

/** A tab's icon over a soft pill when it is the one in view, with a lock while its feature is not built. */
function FlatMark({ tab, active, resting }: MarkProps) {
  const { colors, radius, size } = useTheme();
  const color = active ? colors.primary : resting;
  return (
    <View style={[styles.icon, { borderRadius: radius.pill }, active && { backgroundColor: colors.primarySoft }]}>
      <Icon name={tab.icon} color={color} size={size.iconMd} filled={active} />
      {tab.soon && (
        <View style={styles.lock}>
          <Icon name="lock" color={color} size={size.iconBadge} filled />
        </View>
      )}
    </View>
  );
}

/** The middle tab's icon, in a circle that stands out of the pill and lights up when it is the one in view. */
function RaisedMark({ tab, active, resting }: MarkProps) {
  const { colors, radius, size } = useTheme();
  return (
    <View
      style={[
        styles.circle,
        {
          width: size.touchMin,
          height: size.touchMin,
          borderRadius: radius.pill,
          backgroundColor: active ? colors.primary : colors.primarySoft,
          borderColor: active ? colors.primary : colors.border,
          boxShadow: active ? [{ offsetX: 0, offsetY: space.s1, blurRadius: space.s4, color: colors.primary }] : undefined,
        },
      ]}
    >
      <Icon name={tab.icon} color={active ? colors.onPrimary : resting} size={size.iconMd} filled={active} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: TAB_BAR_SIDE, right: TAB_BAR_SIDE },
  pill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  tabs: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: space.s1 },
  tab: { flex: 1 },
  surface: { alignItems: 'center' },
  flatSurface: { flex: 1, justifyContent: 'center' },
  // Its label sits where the others' do, under the circle that stands out of the pill.
  raisedSurface: { justifyContent: 'flex-end', gap: space.s3, paddingBottom: space.s2 },
  icon: { paddingHorizontal: space.s3, paddingVertical: space.s1 },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  lock: { position: 'absolute', top: 0, right: space.s1 },
});
