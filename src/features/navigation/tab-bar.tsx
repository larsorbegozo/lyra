import { useEffect, useMemo, useState } from 'react';
import { Image, Keyboard, StyleSheet, View } from 'react-native';
import type { Animated as PagerAnimated } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { homeArt } from '@/ui/home-art';
import { TAB_BAR_GAP, useTabBarSize } from '@/ui/tab-bar-layout';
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

/** How far above the bar the page starts to fade out behind the bar. */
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

const FLAT_SKY_TABS: readonly string[] = ['index', 'words', 'quests'];

/** The floating pixel bar (design/DESIGN.md §13). It steps out of the way while the keyboard is up. */
export function TabBar(props: TabBarProps) {
  const typing = useKeyboardUp();
  if (typing) return null;
  return (
    <>
      {/* Inicio and Palabras lie on a flat night of their own, so the page fades into that there. */}
      <Fade bottomInset={props.bottomInset} into={FLAT_SKY_TABS.includes(props.current) ? nightScene.flatSky : undefined} />
      <Bar {...props} />
    </>
  );
}

/**
 * The page fading out into its background behind the bar, so what scrolls under it never competes with the tabs
 * (design/DESIGN.md §13). It starts clear a little above the bar, is solid a quarter of the way down it, and
 * takes no touches.
 */
function Fade({ bottomInset, into }: { bottomInset: number; into?: string }) {
  const { colors } = useTheme();
  const ground = into ?? colors.background;
  const bar = useTabBarSize();
  const height = bottomInset + TAB_BAR_GAP + bar.height + FADE_LEAD;
  // Solid a quarter of the way down the bar, so nothing is read beside or below it.
  const solidFrom = FADE_LEAD + bar.height / 4;
  return (
    <Animated.View
      entering={FadeIn.duration(duration.fast)}
      exiting={FadeOut.duration(duration.instant)}
      pointerEvents="none"
      style={[
        styles.fade,
        {
          height,
          backgroundImage: `linear-gradient(to bottom, ${invisible(ground)} 0px, ${ground} ${solidFrom}px)`,
        },
      ]}
    />
  );
}

function Bar({ current, position, onPress, bottomInset }: TabBarProps) {
  const { t } = useTranslation();
  const { width, height } = useTabBarSize();
  return (
    <Animated.View
      entering={FadeIn.duration(duration.fast)}
      exiting={FadeOut.duration(duration.instant)}
      pointerEvents="box-none"
      style={[styles.bar, { bottom: bottomInset + TAB_BAR_GAP }]}
    >
      <View style={{ width, height }}>
        <Image source={homeArt.navBar.source} style={[StyleSheet.absoluteFill, { width, height }]} />
        <View accessibilityRole="tablist" accessibilityLabel={t('tabs.label')} style={styles.tabs}>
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
  const { colors, size } = useTheme();
  const { scale } = useTabBarSize();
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
  const sized = (art: { width: number; height: number }) => ({ width: art.width * scale, height: art.height * scale });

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
      style={styles.tab}
      surfaceStyle={() => styles.surface}
    >
      {/* The mark behind the tab in view: a layer that fades in whole, never a background added to a mounted view. */}
      <FadeLayer shown={shown} style={styles.mark}>
        <Image source={homeArt.navSelected.source} style={sized(homeArt.navSelected)} />
      </FadeLayer>
      {/* A "Pronto" tab looks dim until it is the one in view. */}
      <Animated.View style={[popStyle, tab.soon && !active && styles.dim]}>
        <Image source={tab.icon.source} style={sized(tab.icon)} />
        {tab.soon && (
          <View style={styles.lock}>
            <Icon name="lock" color={nightScene.tabLabel} size={size.iconBadge} filled />
          </View>
        )}
      </Animated.View>
      <Crossfade shown={shown} testID={`tab-lit-${tab.route}`}>
        {(lit) => (
          <ThemedText
            variant="tabLabel"
            style={{ color: lit ? nightScene.tabLabelActive : tab.soon ? colors.textDisabled : nightScene.tabLabel }}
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

const styles = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  tabs: { flex: 1, flexDirection: 'row', paddingHorizontal: space.s1 },
  tab: { flex: 1 },
  surface: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mark: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  dim: { opacity: 0.5 },
  lock: { position: 'absolute', top: 0, right: -space.s1 },
});
