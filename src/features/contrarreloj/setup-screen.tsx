import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TIMED_CLOCKS } from '@/core/contrarreloj';
import type { TimedClock } from '@/core/contrarreloj';
import { loadRunChoice, saveRunChoice } from '@/data/settings-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { ChoiceList } from '@/ui/choice-list';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { clockOf, formatOf, MIN_RUN_WORDS, RUN_FORMAT_IDS, RUN_FORMATS } from './formats';
import type { RunFormatId } from './formats';
import { loadRecords, loadRunWords, runCategory } from './run-data';

const CLOCK_COPY = {
  'fixed-60': { name: 'contrarreloj.clockMinute', pitch: 'contrarreloj.pitch' },
  refill: { name: 'contrarreloj.clockRefill', pitch: 'contrarreloj.pitchRefill' },
} as const;

const recordKey = (clock: TimedClock, format: RunFormatId) => `${clock} ${format}`;

/**
 * Before a run (design/DESIGN.md §14, Contrarreloj): which clock and format, each format with its record on that clock,
 * and "Jugar".
 */
export function ContrarrelojSetupScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(async () => {
    const [words, last] = await Promise.all([loadRunWords(db, new Date()), loadRunChoice(db)]);
    if (words === null) return { playable: false as const };
    const choices = TIMED_CLOCKS.flatMap((clock) => RUN_FORMAT_IDS.map((id) => ({ clock, id })));
    const found = await loadRecords(
      db,
      choices.map(({ clock, id }) => runCategory(clock, RUN_FORMATS[id], words)),
    );
    const records = new Map(choices.map(({ clock, id }, index) => [recordKey(clock, id), found[index]]));
    return { playable: true as const, records, format: formatOf(last.format).id, clock: clockOf(last.clock) };
  }, [db]);
  const loaded = useFocusLoad(load, 'The Contrarreloj setup');
  const data = loaded.status === 'ready' ? loaded.data : null;
  /** What was picked on this visit; until then, what was played last. */
  const [picked, setPicked] = useState<RunFormatId | null>(null);
  const [pickedClock, setPickedClock] = useState<TimedClock | null>(null);
  const clock = pickedClock ?? (data?.playable ? data.clock : clockOf(undefined));
  const number = new Intl.NumberFormat(i18n.language);

  const options = data?.playable
    ? RUN_FORMAT_IDS.map((id) => {
        const record = data.records.get(recordKey(clock, id)) ?? null;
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
  const chosen = picked ?? (data?.playable ? data.format : null);

  const play = (format: RunFormatId) => {
    saveRunChoice(db, { format, clock }, new Date()).catch((error: unknown) =>
      console.error('The choice could not be remembered.', error),
    );
    router.push({ pathname: '/contrarreloj/run', params: { format, clock } });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title={t('contrarreloj.title')} closeLabel={t('contrarreloj.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="body" color="textMuted">
          {t(CLOCK_COPY[clock].pitch)}
        </ThemedText>
        {loaded.status === 'failed' && <ThemedText variant="body">{t('study.failed')}</ThemedText>}
        {data?.playable === false && (
          <ThemedText variant="body">{t('contrarreloj.locked', { total: MIN_RUN_WORDS })}</ThemedText>
        )}
        {data?.playable === true && (
          <SegmentedControl
            options={TIMED_CLOCKS.map((value) => ({ value, label: t(CLOCK_COPY[value].name) }))}
            value={clock}
            onChange={setPickedClock}
            accessibilityLabel={t('contrarreloj.clock')}
          />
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
