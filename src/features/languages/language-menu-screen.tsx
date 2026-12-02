import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { TFunction } from 'i18next';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { FitText } from '@/ui/fit-text';
import { Flag } from '@/ui/flag';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { slideUpSoft } from '@/ui/sheet-motion';
import { radius, screenGutter, space, spring, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadLanguageMenu } from './language-menu';
import type { StartedLanguage } from './language-menu';
import { languageName, languageTitle } from './language-name';
import type { UpcomingLanguage } from './upcoming-languages';

/** How far down, in dp, the sheet must be dragged to close, or how fast. */
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 800;
/** Movement before a drag starts, so a tap on the top of the sheet stays a tap. */
const DRAG_START = 8;

const close = () => router.back();

/** "142 estrellas · 3 grupos". */
const summary = (t: TFunction, { stars, groups }: StartedLanguage): string =>
  t('languageMenu.summary', {
    stars: t('languageMenu.stars', { count: stars }),
    groups: t('languageMenu.groups', { count: groups }),
  });

function StartedRow({ language, current }: { language: StartedLanguage; current: boolean }) {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  const title = languageTitle(t, language.language);
  const line = summary(t, language);
  // Pressing the current language closes the menu. Choosing another started language comes with the second language
  // pair (design/DESIGN.md §14, Language menu, "Building it").
  return (
    <PressDown
      onPress={close}
      accessibilityRole="button"
      accessibilityState={{ selected: current }}
      accessibilityLabel={
        current ? t('languageMenu.current', { language: title, summary: line }) : `${title}. ${line}`
      }
      surfaceStyle={() => [
        styles.row,
        current && styles.currentRow,
        { minHeight: size.listRowMin },
        current && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
      ]}
    >
      <Flag name={language.flag} width={size.flagLg} edge={colors.border} plain={colors.textMuted} />
      <View style={styles.rowText}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {line}
        </ThemedText>
      </View>
      {current && <Icon name="check" color={colors.primary} />}
    </PressDown>
  );
}

function UpcomingRow({ language }: { language: UpcomingLanguage }) {
  const { t } = useTranslation();
  const { colors, radius: radii, size } = useTheme();
  // At large text the chip goes under the name, so the name is never split.
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const title = languageTitle(t, language.language);
  const soon = (
    <View style={[styles.soon, { backgroundColor: colors.surfaceSunken, borderRadius: radii.pill }]}>
      <ThemedText variant="caption" color="textMuted">
        {t('languageMenu.soon')}
      </ThemedText>
    </View>
  );
  return (
    <View
      accessible
      accessibilityLabel={t('languageMenu.upcomingLabel', { language: title })}
      style={[styles.row, { minHeight: size.listRowMin }]}
    >
      <Flag name={language.flag} width={size.flagLg} edge={colors.border} plain={colors.textMuted} muted />
      <View style={styles.rowText}>
        <ThemedText variant="body" color="textMuted">
          {title}
        </ThemedText>
        {stacked && soon}
      </View>
      {!stacked && soon}
    </View>
  );
}

/**
 * The language menu (design/DESIGN.md §14, Language menu): a sheet over Inicio with the language being learned and the
 * languages still to come. It closes with a drag down on its handle, a tap on the scrim, Android back, or the current
 * language.
 */
export function LanguageMenuScreen() {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  const { db } = useDatabase();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const load = useCallback(() => loadLanguageMenu(db), [db]);
  const loaded = useFocusLoad(load, 'The language menu');
  const drag = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetY: DRAG_START,
    onUpdate: ({ translationY }) => {
      'worklet';
      drag.set(Math.max(0, translationY));
    },
    onDeactivate: ({ translationY, velocityY, canceled }) => {
      'worklet';
      if (!canceled && (translationY > CLOSE_DISTANCE || velocityY > CLOSE_VELOCITY)) scheduleOnRN(close);
      else drag.set(withSpring(0, spring.settle));
    },
  });
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.get() }] }));

  const menu = loaded.status === 'ready' ? loaded.data : null;

  return (
    <View style={styles.screen}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('languageMenu.close')}
        onPress={close}
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
      />
      <Animated.View
        // With reduce motion the whole screen fades in instead (the route's animation, design/DESIGN.md §6).
        entering={reduceMotion ? undefined : slideUpSoft}
        style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + space.s4 }, dragStyle]}
      >
        <GestureDetector gesture={pan}>
          <View style={[styles.grip, { minHeight: size.touchMin }]}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </View>
        </GestureDetector>
        {/* Everything scrolls, title included, so at the largest text sizes every row can still be reached. */}
        <ScrollView contentContainerStyle={styles.list}>
          <FitText variant="title" accessibilityRole="header">
            {t('languageMenu.title')}
          </FitText>
          {menu !== null && (
            <>
              <ThemedText variant="body" color="textMuted">
                {t('languageMenu.from', { language: languageName(t, menu.learnerLanguage) })}
              </ThemedText>
              <ThemedText variant="caption" color="textMuted" style={styles.section}>
                {t('languageMenu.started')}
              </ThemedText>
              {menu.started.map((language, index) => (
                // The current language comes first (`LanguageMenu.started`).
                <StartedRow key={language.packId} language={language} current={index === 0} />
              ))}
              {menu.upcoming.length > 0 && (
                <>
                  <ThemedText variant="caption" color="textMuted" style={styles.section}>
                    {t('languageMenu.upcoming')}
                  </ThemedText>
                  {menu.upcoming.map((language) => (
                    <UpcomingRow key={language.language} language={language} />
                  ))}
                </>
              )}
            </>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '85%',
    paddingHorizontal: screenGutter,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  // The band the sheet is dragged by: the handle, with room around it to be grabbed.
  grip: { alignItems: 'center', justifyContent: 'center' },
  handle: { width: space.s8, height: space.s1, borderRadius: radius.pill },
  list: { gap: space.s1 },
  section: { marginTop: space.s3, marginBottom: space.s1, marginHorizontal: space.s1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    paddingHorizontal: space.s3,
    paddingVertical: space.s2,
    borderRadius: radius.lg,
  },
  currentRow: { borderWidth: 1 },
  rowText: { flex: 1, alignItems: 'flex-start', gap: space.s1 },
  soon: { paddingHorizontal: space.s2, paddingVertical: space.s1 },
});
