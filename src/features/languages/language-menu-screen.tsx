import { router } from 'expo-router';
import { useCallback } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { ArtBackdrop } from '@/ui/art-backdrop';
import { BottomSheet } from '@/ui/bottom-sheet';
import { FitText } from '@/ui/fit-text';
import { Flag } from '@/ui/flag';
import { LANGUAGE_GRID_WIDTH, languageArt } from '@/ui/language-art';
import { PressDown } from '@/ui/press-down';
import { languageRule, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadLanguageMenu } from './language-menu';
import type { StartedLanguage } from './language-menu';
import { languageName, languageTitle } from './language-name';
import type { UpcomingLanguage } from './upcoming-languages';

const close = () => router.back();

/** "142 estrellas · 3 grupos". */
const summary = (t: TFunction, { stars, groups }: StartedLanguage): string =>
  t('languageMenu.summary', {
    stars: t('languageMenu.stars', { count: stars }),
    groups: t('languageMenu.groups', { count: groups }),
  });

function StartedRow({ language, current }: { language: StartedLanguage; current: boolean }) {
  const { t } = useTranslation();
  const { size } = useTheme();
  const title = languageTitle(t, language.language);
  const line = summary(t, language);
  const content = (
    <View style={styles.row}>
      <Flag name={language.flag} />
      <View style={styles.rowText}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        <View style={styles.summary}>
          <Image source={languageArt.star} style={styles.star} />
          <ThemedText variant="caption" color="textMuted" style={styles.rowText}>
            {line}
          </ThemedText>
        </View>
      </View>
      {current && <Image source={languageArt.selected} style={styles.check} />}
    </View>
  );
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
      surfaceStyle={() => [{ minHeight: size.listRowMin }]}
    >
      {current ? <ArtBackdrop source={languageArt.active}>{content}</ArtBackdrop> : content}
    </PressDown>
  );
}

function UpcomingRow({ language, first }: { language: UpcomingLanguage; first: boolean }) {
  const { t } = useTranslation();
  const { size } = useTheme();
  const title = languageTitle(t, language.language);
  return (
    <View
      accessible
      accessibilityLabel={t('languageMenu.upcomingLabel', { language: title })}
      style={[styles.row, !first && styles.ruled, { minHeight: size.listRowMin }]}
    >
      <Flag name={language.flag} muted />
      <ThemedText variant="bodyStrong" color="textMuted" style={styles.rowText}>
        {title}
      </ThemedText>
      <Image source={languageArt.lock} style={styles.lock} />
    </View>
  );
}

/** The night panel, the mountains behind the title and the globe on its books, on the pack's grid. */
function Scene() {
  const scale = useWindowDimensions().width / LANGUAGE_GRID_WIDTH;
  const at = (left: number, top: number, width: number, height: number) =>
    ({ position: 'absolute', left: left * scale, top: top * scale, width: width * scale, height: height * scale }) as const;
  return (
    <ArtBackdrop source={languageArt.panel} style={StyleSheet.absoluteFill}>
      <Image source={languageArt.mountains} style={at(6, 56.5, 408, 58)} />
      <Image source={languageArt.globe} style={at(320, 17.5, 72, 111)} />
      <Image source={languageArt.spark} style={at(311, 36, 12, 12)} />
      <Image source={languageArt.spark} style={at(388.5, 71.5, 15, 15)} />
    </ArtBackdrop>
  );
}

function Menu() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(() => loadLanguageMenu(db), [db]);
  const loaded = useFocusLoad(load, 'The language menu');
  const menu = loaded.status === 'ready' ? loaded.data : null;
  const scale = useWindowDimensions().width / LANGUAGE_GRID_WIDTH;

  return (
    <BottomSheet closeLabel={t('languageMenu.close')} backdrop={<Scene />}>
      {/* Clear of the globe. */}
      <View style={{ paddingRight: 90 * scale }}>
        <FitText variant="title" color="headword" accessibilityRole="header">
          {t('languageMenu.title')}
        </FitText>
        {menu !== null && (
          <ThemedText variant="bodyStrong" color="primaryText">
            {t('languageMenu.from', { language: languageName(t, menu.learnerLanguage) })}
          </ThemedText>
        )}
      </View>
      {menu !== null && (
        <>
          <ThemedText variant="bodyStrong" color="primaryText" style={styles.section}>
            {t('languageMenu.started')}
          </ThemedText>
          {menu.started.map((language, index) => (
            // The current language comes first (`LanguageMenu.started`).
            <StartedRow key={language.packId} language={language} current={index === 0} />
          ))}
          {menu.upcoming.length > 0 && (
            <>
              <ThemedText variant="bodyStrong" color="primaryText" style={styles.section}>
                {t('languageMenu.upcoming')}
              </ThemedText>
              {menu.upcoming.map((language, index) => (
                <UpcomingRow key={language.language} language={language} first={index === 0} />
              ))}
            </>
          )}
        </>
      )}
    </BottomSheet>
  );
}

/**
 * The language menu (design/DESIGN.md §14, Language menu): a sheet over Inicio with the language being learned and the
 * languages still to come, in the violet night in both themes. It closes like any `BottomSheet`, or with the current
 * language.
 */
export function LanguageMenuScreen() {
  return (
    <ThemeProvider scheme="profile">
      <Menu />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.s4, marginBottom: space.s1, marginHorizontal: space.s1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingHorizontal: space.s5,
    paddingVertical: space.s2,
  },
  ruled: { borderTopWidth: 1, borderTopColor: languageRule },
  rowText: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  star: { width: 14, height: 14 },
  check: { width: 32, height: 32 },
  lock: { width: 16, height: 18 },
});
