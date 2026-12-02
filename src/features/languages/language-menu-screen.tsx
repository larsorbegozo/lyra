import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { BottomSheet } from '@/ui/bottom-sheet';
import { FitText } from '@/ui/fit-text';
import { Flag } from '@/ui/flag';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { radius, space, stackedFontScale, useTheme } from '@/ui/theme';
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
 * languages still to come. It closes like any `BottomSheet`, or with the current language.
 */
export function LanguageMenuScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(() => loadLanguageMenu(db), [db]);
  const loaded = useFocusLoad(load, 'The language menu');
  const menu = loaded.status === 'ready' ? loaded.data : null;

  return (
    <BottomSheet closeLabel={t('languageMenu.close')}>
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
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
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
