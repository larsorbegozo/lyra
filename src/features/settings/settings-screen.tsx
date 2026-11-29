import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DAILY_GOALS } from '@/core/stats';
import type { DailyGoal } from '@/core/stats';
import {
  loadDailyGoal,
  loadPreferences,
  loadThemeChoice,
  saveDailyGoal,
  savePreference,
  saveThemeChoice,
  THEME_CHOICES,
} from '@/data/settings-repository';
import type { Preferences, ThemeChoice } from '@/data/settings-repository';
import { ReminderCard } from '@/features/reminders/reminder-card';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { setFeedbackEnabled } from '@/ui/feedback';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { SettingsCard } from '@/ui/settings-card';
import { SwitchRow } from '@/ui/switch-row';
import { applyThemeChoice, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const ROWS = [
  { name: 'listeningGames', title: 'settings.listening', note: 'settings.listeningNote' },
  { name: 'sounds', title: 'settings.sounds', note: 'settings.soundsNote' },
  { name: 'haptics', title: 'settings.haptics', note: 'settings.hapticsNote' },
  { name: 'newWordAudio', title: 'settings.newWordAudio', note: 'settings.newWordAudioNote' },
] as const;

const THEME_LABELS = {
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  dark: 'settings.themeDark',
} as const;

interface Choices {
  preferences: Preferences;
  goal: DailyGoal;
  theme: ThemeChoice;
}

/**
 * Ajustes (design/DESIGN.md §14): the daily goal, the theme, this phone's switches, the placement test and the way to
 * the credits.
 */
export function SettingsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const [choices, setChoices] = useState<Choices | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([loadPreferences(db), loadDailyGoal(db), loadThemeChoice(db)]).then(
      ([preferences, goal, theme]) => setChoices({ preferences, goal, theme }),
      (error: unknown) => {
        console.error('The settings could not be read.', error);
        setFailed(true);
      },
    );
  }, [db]);

  /** Shows the choice at once and saves it behind. */
  const choose = (changed: Partial<Choices>, saving: Promise<void>) => {
    setChoices((current) => current && { ...current, ...changed });
    saving.catch((error: unknown) => {
      console.error('The setting could not be saved.', error);
      setFailed(true);
    });
  };

  const changeGoal = (goal: DailyGoal) => choose({ goal }, saveDailyGoal(db, goal, new Date()));

  const changeTheme = (theme: ThemeChoice) => {
    applyThemeChoice(theme);
    choose({ theme }, saveThemeChoice(db, theme, new Date()));
  };

  const changeSwitch = (current: Preferences, name: keyof Preferences, on: boolean) => {
    const preferences = { ...current, [name]: on };
    setFeedbackEnabled(preferences);
    choose({ preferences }, savePreference(db, name, on, new Date()));
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title={t('settings.title')} closeLabel={t('settings.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
        {choices !== null && (
          <SettingsCard title={t('settings.goal')} note={t('settings.goalNote')}>
            <SegmentedControl
              options={DAILY_GOALS.map((value) => ({
                value,
                label: String(value),
                accessibilityLabel: t('settings.goalOption', { count: value }),
              }))}
              value={choices.goal}
              onChange={changeGoal}
              accessibilityLabel={t('settings.goal')}
            />
          </SettingsCard>
        )}
        <ReminderCard db={db} />
        {choices !== null && (
          <>
            <SettingsCard title={t('settings.theme')} note={t('settings.themeNote')}>
              <SegmentedControl
                options={THEME_CHOICES.map((value) => ({ value, label: t(THEME_LABELS[value]) }))}
                value={choices.theme}
                onChange={changeTheme}
                accessibilityLabel={t('settings.theme')}
              />
            </SettingsCard>
            <SettingsCard>
              {ROWS.map(({ name, title, note }) => (
                <SwitchRow
                  key={name}
                  title={t(title)}
                  note={t(note)}
                  on={choices.preferences[name]}
                  onChange={(on) => changeSwitch(choices.preferences, name, on)}
                />
              ))}
            </SettingsCard>
          </>
        )}
        <Button variant="secondary" label={t('level.title')} onPress={() => router.push('/level')} />
        <Button variant="ghost" label={t('settings.credits')} onPress={() => router.push('/credits')} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
});
