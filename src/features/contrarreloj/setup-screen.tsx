import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadRunFormatChoice, saveRunFormatChoice } from '@/data/settings-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { ChoiceList } from '@/ui/choice-list';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { formatOf, MIN_RUN_WORDS, RUN_FORMAT_IDS, RUN_FORMATS } from './formats';
import type { RunFormatId } from './formats';
import { loadRecord, loadRunWords, runCategory } from './run-data';

/**
 * Before a run (design/DESIGN.md §14, Contrarreloj): which format, each with its record, and "Jugar". The choice of clock
 * joins it with the Recarga clock.
 */
export function ContrarrelojSetupScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(async () => {
    const [words, last] = await Promise.all([loadRunWords(db, new Date()), loadRunFormatChoice(db)]);
    if (words === null) return { playable: false as const };
    const records = new Map(
      await Promise.all(
        RUN_FORMAT_IDS.map(async (id) => [id, await loadRecord(db, runCategory(RUN_FORMATS[id], words))] as const),
      ),
    );
    return { playable: true as const, records, last: formatOf(last).id };
  }, [db]);
  const loaded = useFocusLoad(load, 'The Contrarreloj setup');
  const data = loaded.status === 'ready' ? loaded.data : null;
  /** What was picked on this visit; until then, the format played last. */
  const [picked, setPicked] = useState<RunFormatId | null>(null);
  const number = new Intl.NumberFormat(i18n.language);

  const options = data?.playable
    ? RUN_FORMAT_IDS.map((id) => {
        const record = data.records.get(id) ?? null;
        return {
          value: id,
          label: t(RUN_FORMATS[id].title),
          description: t('contrarreloj.described', {
            line: t(RUN_FORMATS[id].line),
            record:
              record === null
                ? t('contrarreloj.noRecord')
                : t('contrarreloj.record', { score: number.format(record) }),
          }),
        };
      })
    : [];
  const chosen = picked ?? (data?.playable ? data.last : null);

  const play = (format: RunFormatId) => {
    saveRunFormatChoice(db, format, new Date()).catch((error: unknown) =>
      console.error('The format could not be remembered.', error),
    );
    router.push({ pathname: '/contrarreloj/run', params: { format } });
  };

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
          <ChoiceList
            options={options}
            value={chosen}
            onChange={setPicked}
            accessibilityLabel={t('contrarreloj.format')}
          />
        )}
      </ScrollView>
      {chosen !== null && (
        <View style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}>
          <Button variant="primary" label={t('contrarreloj.play')} onPress={() => play(chosen)} />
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
