import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { giveSelectionTick } from '@/ui/feedback';
import { Flag } from '@/ui/flag';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { faint, invisible, space, useTheme } from '@/ui/theme';

import { loadCurrentLanguage } from './language-menu';
import { languageName } from './language-name';

type CurrentLanguage = NonNullable<Awaited<ReturnType<typeof loadCurrentLanguage>>>;

/** The language being studied, read again each time Home comes into focus. */
export function useCurrentLanguage(db: SqlDatabase): Loaded<CurrentLanguage | null> {
  const load = useCallback(() => loadCurrentLanguage(db), [db]);
  return useFocusLoad(load, 'The language being studied');
}

/**
 * Inicio's language switch (design/DESIGN.md §14, Language menu): the flag of the language being studied and a chevron,
 * drawn like the header's quiet chips. It opens the language menu. Nothing shows before a pack is installed.
 */
export function LanguageSwitch({ loaded }: { loaded: Loaded<CurrentLanguage | null> }) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  if (loaded.status !== 'ready' || loaded.data === null) return null;
  const { targetLanguage, flag } = loaded.data;

  return (
    <PressDown
      onPress={() => {
        giveSelectionTick();
        router.push('/languages');
      }}
      accessibilityRole="button"
      accessibilityLabel={t('languageMenu.switch', { language: languageName(t, targetLanguage) })}
      surfaceStyle={() => [
        styles.chip,
        {
          minHeight: size.touchMin,
          minWidth: size.touchMin,
          borderRadius: radius.pill,
          backgroundColor: invisible(colors.surface),
          borderColor: invisible(colors.border),
        },
      ]}
    >
      <Flag name={flag} width={size.flagSm} edge={faint(colors.starlight)} plain={colors.textMuted} />
      <Icon name="chevronDown" color={colors.textMuted} size={size.iconXs} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s1,
    borderWidth: 1,
    paddingHorizontal: space.s2,
  },
});
