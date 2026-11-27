import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DAILY_GOALS } from '@/core/stats';
import type { DailyGoal } from '@/core/stats';
import { loadDailyGoal, loadPreferences, saveDailyGoal, savePreference } from '@/data/settings-repository';
import type { Preferences } from '@/data/settings-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { loadStartPoint } from '@/features/placement/start-point';
import { ReminderCard } from '@/features/reminders/reminder-card';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { setFeedbackEnabled } from '@/ui/feedback';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { SwitchRow } from '@/ui/switch-row';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const ROWS = [
  { name: 'listeningGames', title: 'settings.listening', note: 'settings.listeningNote' },
  { name: 'sounds', title: 'settings.sounds', note: 'settings.soundsNote' },
  { name: 'haptics', title: 'settings.haptics', note: 'settings.hapticsNote' },
  { name: 'newWordAudio', title: 'settings.newWordAudio', note: 'settings.newWordAudioNote' },
] as const;

/** Ajustes (design/DESIGN.md §14): the daily goal, the switches for this phone, the learner's level and the way to the credits. */
export function SettingsScreen() {
  const { t } = useTranslation();
  const { colors, elevation, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [failed, setFailed] = useState(false);
  const [goal, setGoal] = useState<DailyGoal | null>(null);
  const load = useCallback(() => loadStartPoint(db), [db]);
  const startPoint = useFocusLoad(load, 'The start point');
  const point = startPoint.status === 'ready' ? startPoint.data : null;

  useEffect(() => {
    Promise.all([loadPreferences(db), loadDailyGoal(db)]).then(
      ([loadedPreferences, loadedGoal]) => {
        setPreferences(loadedPreferences);
        setGoal(loadedGoal);
      },
      (error: unknown) => {
        console.error('The settings could not be read.', error);
        setFailed(true);
      },
    );
  }, [db]);

  const reportSaving = (saving: Promise<void>) => {
    saving.catch((error: unknown) => {
      console.error('The setting could not be saved.', error);
      setFailed(true);
    });
  };

  const changeGoal = (next: DailyGoal) => {
    setGoal(next);
    reportSaving(saveDailyGoal(db, next, new Date()));
  };

  const change = (name: keyof Preferences, on: boolean) => {
    setPreferences((current) => current && { ...current, [name]: on });
    if (name === 'haptics' || name === 'sounds') setFeedbackEnabled({ [name]: on });
    reportSaving(savePreference(db, name, on, new Date()));
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title={t('settings.title')} closeLabel={t('settings.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
        {goal !== null && (
          <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
            <ThemedText variant="title">{t('settings.goal')}</ThemedText>
            <ThemedText variant="caption" color="textMuted">
              {t('settings.goalNote')}
            </ThemedText>
            <SegmentedControl
              options={DAILY_GOALS.map((value) => ({
                value,
                label: String(value),
                accessibilityLabel: t('settings.goalOption', { count: value }),
              }))}
              value={goal}
              onChange={changeGoal}
              accessibilityLabel={t('settings.goal')}
            />
          </View>
        )}
        <ReminderCard db={db} />
        {preferences !== null && (
          <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
            {ROWS.map(({ name, title, note }) => (
              <SwitchRow
                key={name}
                title={t(title)}
                note={t(note)}
                on={preferences[name]}
                onChange={(on) => change(name, on)}
              />
            ))}
          </View>
        )}
        {point !== null && (
          <View style={styles.level}>
            <Button variant="secondary" label={t('level.title')} onPress={() => router.push('/level')} />
            <ThemedText variant="caption" color="textMuted" style={styles.centered}>
              {t('level.current', { current: point.index + 1, total: point.chapters, title: point.title })}
            </ThemedText>
          </View>
        )}
        <Button variant="ghost" label={t('settings.credits')} onPress={() => router.push('/credits')} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  card: { gap: space.s2, padding: space.s4 },
  level: { gap: space.s1 },
  centered: { textAlign: 'center' },
});
