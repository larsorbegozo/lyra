import { router } from 'expo-router';
import { useCallback } from 'react';
import { Image, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { Flag } from '@/ui/flag';
import { giveSelectionTick } from '@/ui/feedback';
import { homeArt } from '@/ui/home-art';
import { PressDown } from '@/ui/press-down';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadCurrentLanguage } from './language-menu';
import type { CurrentLanguage } from './language-menu';
import { languageName } from './language-name';

/** The language being studied, read again each time Home comes into focus. */
export function useCurrentLanguage(db: SqlDatabase): Loaded<CurrentLanguage | null> {
  const load = useCallback(() => loadCurrentLanguage(db), [db]);
  return useFocusLoad(load, 'The language being studied');
}

/**
 * The language's flag and the name in the tabs' header with a chevron: it opens the language menu (design/DESIGN.md §14, Language menu). Before a
 * pack is installed there is nothing to switch, so the name stands alone.
 */
export function LanguageSwitch({ loaded, name }: { loaded: Loaded<CurrentLanguage | null>; name: string }) {
  const { t } = useTranslation();
  const { size } = useTheme();
  const label = (
    <ThemedText variant="label" numberOfLines={1} style={styles.name}>
      {name}
    </ThemedText>
  );
  if (loaded.status !== 'ready' || loaded.data === null) return label;
  const { targetLanguage, flag } = loaded.data;
  const { chevron } = homeArt;

  return (
    <PressDown
      onPress={() => {
        giveSelectionTick();
        router.push('/languages');
      }}
      accessibilityRole="button"
      accessibilityLabel={t('languageMenu.switch', { language: languageName(t, targetLanguage) })}
      style={styles.press}
      surfaceStyle={() => [styles.row, { minHeight: size.touchMin }]}
    >
      <Flag name={flag} small />
      {label}
      <Image source={chevron.source} style={{ width: chevron.width, height: chevron.height }} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  press: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  name: { flexShrink: 1 },
});
