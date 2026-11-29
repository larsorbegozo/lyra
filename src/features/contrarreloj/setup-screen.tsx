import { router, Stack } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, tabularNumbers, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { MIN_RUN_WORDS, YES_NO_RUN } from './formats';
import { loadRecord, loadRunWords } from './run-data';

/**
 * Before a run (design/DESIGN.md §14, Contrarreloj): what will be played, its record and "Jugar". The choice of clock and
 * format appears here once there is more than one of each.
 */
export function ContrarrelojSetupScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(async () => {
    const words = await loadRunWords(db, new Date());
    if (words === null || words.words.length < MIN_RUN_WORDS) return { playable: false, record: null };
    const { targetLanguage, learnerLanguage } = words;
    const category = { clock: YES_NO_RUN.clock, format: YES_NO_RUN.exerciseType, targetLanguage, learnerLanguage };
    return { playable: true, record: await loadRecord(db, category) };
  }, [db]);
  const loaded = useFocusLoad(load, 'The Contrarreloj setup');
  const data = loaded.status === 'ready' ? loaded.data : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title={t('contrarreloj.title')} closeLabel={t('contrarreloj.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="body" color="textMuted">
          {t('contrarreloj.pitch')}
        </ThemedText>
        {loaded.status === 'failed' && <ThemedText variant="body">{t('study.failed')}</ThemedText>}
        {data?.playable === false && (
          <ThemedText variant="body">{t('contrarreloj.locked', { total: MIN_RUN_WORDS })}</ThemedText>
        )}
        {data?.playable === true && (
          <Card title={t('contrarreloj.yesNo')}>
            <ThemedText variant="body" color="textMuted">
              {t('contrarreloj.yesNoLine')}
            </ThemedText>
            <ThemedText variant="body" color="textMuted">
              {t('contrarreloj.clockMinute')}
            </ThemedText>
            <ThemedText variant="bodyStrong" style={tabularNumbers}>
              {data.record === null
                ? t('contrarreloj.noRecord')
                : t('contrarreloj.record', { score: new Intl.NumberFormat(i18n.language).format(data.record) })}
            </ThemedText>
          </Card>
        )}
      </ScrollView>
      {data?.playable === true && (
        <View style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}>
          <Button variant="primary" label={t('contrarreloj.play')} onPress={() => router.push('/contrarreloj/run')} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s6 },
  actions: { paddingHorizontal: screenGutter },
});
