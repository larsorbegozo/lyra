import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadPreferences, savePreference } from '@/data/settings-repository';
import type { Preferences } from '@/data/settings-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { setHapticsEnabled } from '@/ui/haptics';
import { ScreenHeader } from '@/ui/screen-header';
import { SwitchRow } from '@/ui/switch-row';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const ROWS = [
  { name: 'listeningGames', title: 'settings.listening', note: 'settings.listeningNote' },
  { name: 'haptics', title: 'settings.haptics', note: 'settings.hapticsNote' },
  { name: 'newWordAudio', title: 'settings.newWordAudio', note: 'settings.newWordAudioNote' },
] as const;

/** Ajustes (design/DESIGN.md §14): the switches for this phone, and the way to the credits. */
export function SettingsScreen() {
  const { t } = useTranslation();
  const { colors, elevation, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadPreferences(db).then(setPreferences, (error: unknown) => {
      console.error('The settings could not be read.', error);
      setFailed(true);
    });
  }, [db]);

  const change = (name: keyof Preferences, on: boolean) => {
    setPreferences((current) => current && { ...current, [name]: on });
    if (name === 'haptics') setHapticsEnabled(on);
    savePreference(db, name, on, new Date()).catch((error: unknown) => {
      console.error('The setting could not be saved.', error);
      setFailed(true);
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title={t('settings.title')} closeLabel={t('settings.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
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
        <Button variant="ghost" label={t('settings.credits')} onPress={() => router.push('/credits')} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  card: { gap: space.s2, padding: space.s4 },
});
