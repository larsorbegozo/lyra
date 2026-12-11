import { useEffect, useMemo, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import type { Animated as PagerAnimated } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { TAB_BAR_GAP, TAB_BAR_RAISE, TAB_BAR_SIDE } from '@/ui/tab-bar-layout';
import { duration, invisible, nightScene, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

import { Crossfade, FadeLayer } from './crossfade';
import { TABS } from './tabs';

type Tab = (typeof TABS)[number];

/**
 * How far a tab's label follows the system font size. Five labels do not fit a phone's width at the largest sizes
 * (design/DESIGN.md §16, open).
 */
const LABEL_SCALE_CAP = 1.15;

/** How far above the raised circle the page starts to fade out behind the bar. */
const FADE_LEAD = space.s7;

interface TabBarProps {
  /** The route in view. */
  current: string;
  /** Where the pager is, in tabs: 1.5 is halfway between the second and the third. The mark follows it. */
  position: PagerAnimated.AnimatedInterpolation<number>;
  /** Called for every press, also on the tab already in view (which scrolls its screen to the top). */
  onPress: (route: Tab['route']) => void;
  /** The system's bottom inset. */
  bottomInset: number;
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

/** The floating pill (design/DESIGN.md §13), in the theme's palette. It steps out of the way while the keyboard is up. */
export function TabBar(props: TabBarProps) {
  const typing = useKeyboardUp();
  if (typing) return null;
  return (
    <>
      <Fade bottomInset={props.bottomInset} />
      <Pill {...props} />
    </>
  );
}

/**
 * The page fading out into its background behind the pill, so what scrolls under it never competes with the tabs
 * (design/DESIGN.md §13). It starts clear a little above the raised circle, is solid from the top of the pill down, and
 * takes no touches.
 */
function Fade({ bottomInset }: { bottomInset: number }) {
  const { colors, size } = useTheme();
  const height = bottomInset + TAB_BAR_GAP + size.tabBarHeight + TAB_BAR_RAISE + FADE_LEAD;
  // Solid a quarter of the way down the pill, so nothing is read beside or below it.
  const solidFrom = FADE_LEAD + TAB_BAR_RAISE + size.tabBarHeight / 4;
  return (
    <Animated.View
      entering={FadeIn.duration(duration.fast)}
      exiting={FadeOut.duration(duration.instant)}
      pointerEvents="none"
      style={[
        styles.fade,
        {
          height,
          backgroundImage: `linear-gradient(to bottom, ${invisible(colors.background)} 0px, ${colors.background} ${solidFrom}px)`,
        },
      ]}
    />
  );
}

/**
 * The pill and its tabs. The tabs are drawn beside the pill, not inside it, in a box tall enough for the raised circle:
 * Android gives no touches to what sticks out of its parent.
 */
function Pill({ current, position, onPress, bottomInset }: TabBarProps) {
  const { t } = useTranslation();
  const { radius, size } = useTheme();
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
          { backgroundColor: nightScene.tabBar, borderColor: nightScene.tabBarBorder },
          { height: size.tabBarHeight, borderRadius: radius.pill },
        ]}
      />
      <View
        accessibilityRole="tablist"
        accessibilityLabel={t('tabs.label')}
        pointerEvents="box-none"
        // As high as the pill under it, or Android draws the pill's shadow layer over the tabs.
        style={[styles.tabs, { minHeight: size.tabBarHeight + TAB_BAR_RAISE }]}
      >
        {TABS.map((tab, index) => (
          <TabButton
            key={tab.route}
            tab={tab}
            index={index}
            position={position}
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
  /** Its place in the row, from 0. */
  index: number;
  position: TabBarProps['position'];
  active: boolean;
  onPress: () => void;
}

function TabButton({ tab, index, position, active, onPress }: TabButtonProps) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const { style: popStyle, pop } = usePop();
  useEffect(() => {
    if (active) pop();
  }, [active, pop]);
  // How much this is the tab in view: all on its screen, none from a neighbouring one on. The pager's pages are TABS in
  // order (tabs-layout.tsx), so `index` is this tab's place in both.
  const shown = useMemo(
    () =>
      position.interpolate({ inputRange: [index - 1, index, index + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' }),
    [position, index],
  );

  const name = t(tab.label);
  const Mark = tab.raised ? RaisedMark : FlatMark;
  // A "Pronto" tab looks locked until it is the one in view.
  const restingText = tab.soon ? 'textDisabled' : 'textMuted';
  const restingIcon = tab.soon ? colors.textDisabled : colors.textMuted;

  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t(tab.soon ? 'tabs.positionSoon' : 'tabs.position', {
        name,
        position: index + 1,
        total: TABS.length,
      })}
      // The raised tab takes the box's whole height; the others only the pill's.
      style={[styles.tab, !tab.raised && { height: size.tabBarHeight }]}
      surfaceStyle={() => [styles.surface, tab.raised ? styles.raisedSurface : styles.flatSurface]}
    >
      {/* The mark behind the tab in view: a layer that fades in whole, never a background added to a mounted view. */}
      {!tab.raised && (
        <FadeLayer
          shown={shown}
          style={[
            styles.mark,
            { borderRadius: radius.xl, backgroundColor: nightScene.tabActive, borderColor: nightScene.tabActiveBorder },
          ]}
        />
      )}
      <Animated.View style={popStyle}>
        <Crossfade shown={shown}>{(lit) => <Mark tab={tab} active={lit} resting={restingIcon} />}</Crossfade>
      </Animated.View>
      <Crossfade shown={shown} testID={`tab-lit-${tab.route}`}>
        {(lit) => (
          <ThemedText
            variant="tabLabel"
            color={lit ? (tab.raised ? 'primaryText' : 'text') : restingText}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={LABEL_SCALE_CAP}
          >
            {name}
          </ThemedText>
        )}
      </Crossfade>
    </PressDown>
  );
}

interface MarkProps {
  tab: Tab;
  active: boolean;
  /** The icon's color while the tab is not the one in view. */
  resting: string;
}

/** A tab's icon, filled and bright when it is the one in view, with a lock while its feature is not built. */
function FlatMark({ tab, active, resting }: MarkProps) {
  const { colors, size } = useTheme();
  const color = active ? colors.text : resting;
  return (
    <View style={styles.icon}>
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
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: { position: 'absolute', left: TAB_BAR_SIDE, right: TAB_BAR_SIDE },
  pill: { position: 'absolute', left: 0, right: 0, bottom: 0, borderWidth: 1.5 },
  // Inside the tab's own box, a little in from its edges, behind the icon and the label.
  mark: { position: 'absolute', top: space.s1, bottom: space.s1, left: space.s1, right: space.s1, borderWidth: 1 },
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
