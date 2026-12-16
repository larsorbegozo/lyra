import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TIMED_CLOCKS } from '@/core/contrarreloj';
import type { TimedClock } from '@/core/contrarreloj';
import { loadRunChoice, saveRunChoice } from '@/data/settings-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { LYRA_ART } from '@/features/lyra/lyra-art';
import { Button } from '@/ui/button';
import { CloseButton } from '@/ui/close-button';
import { MotionSprite } from '@/ui/motion-sprite';
import { NightScreen } from '@/ui/night-screen';
import { SegmentedControl } from '@/ui/segmented-control';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import stopwatchStill from '../../../assets/session-intro/contrarreloj-icon-still.png';
import stopwatch from '../../../assets/session-intro/contrarreloj-icon.webp';
import minuteIcon from '../../../assets/words/group/learning.png';
import { FormatList } from './format-list';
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
  const { t } = useTranslation();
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

  const chosen = picked ?? (data?.playable ? data.format : null);

  const play = (format: RunFormatId) => {
    saveRunChoice(db, { format, clock }, new Date()).catch((error: unknown) =>
      console.error('The choice could not be remembered.', error),
    );
    router.push({ pathname: '/contrarreloj/run', params: { format, clock } });
  };

  return (
    <NightScreen seed="contrarreloj" look="race">
      <Stack.Screen options={{ headerShown: false }} />
      {/* First, so a screen reader meets it first; over the content by its z-index. */}
      <CloseButton
        label={t('contrarreloj.back')}
        onPress={() => router.back()}
        style={[styles.close, { top: insets.top + space.s2 }]}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.s2, paddingBottom: insets.bottom + space.s6 },
        ]}
      >
        {loaded.status === 'failed' && <ThemedText variant="body" style={styles.centered}>{t('study.failed')}</ThemedText>}
        {data?.playable === false && <Locked />}
        {data?.playable === true && (
          <>
            <View style={styles.head}>
              <MotionSprite {...STOPWATCH} width={STOPWATCH_SIZE} />
              <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
                {t('contrarreloj.title')}
              </ThemedText>
            </View>
            <SegmentedControl
              options={TIMED_CLOCKS.map((value) => ({ value, label: t(CLOCK_COPY[value].name), leading: <ClockMark clock={value} /> }))}
              value={clock}
              onChange={setPickedClock}
              accessibilityLabel={t('contrarreloj.clock')}
            />
            <ThemedText variant="label" color="textMuted" style={styles.centered}>
              {t(CLOCK_COPY[clock].pitch)}
            </ThemedText>
            <FormatList value={chosen} onChange={setPicked} recordOf={(id) => data.records.get(recordKey(clock, id)) ?? null} />
            {chosen !== null && <Button variant="primary" large label={t('contrarreloj.play')} onPress={() => play(chosen)} />}
          </>
        )}
      </ScrollView>
    </NightScreen>
  );
}

function ClockMark({ clock }: { clock: TimedClock }) {
  const { t } = useTranslation();
  return clock === 'refill' ? (
    <ThemedText variant="label" color="starText" accessible={false}>
      {t('contrarreloj.refillMark')}
    </ThemedText>
  ) : (
    <Image source={minuteIcon} style={styles.mark} />
  );
}

/** Too few taught words to play: what it takes, and where to go for them. */
function Locked() {
  const { t } = useTranslation();
  const { radius, raised } = useTheme();
  return (
    <View style={styles.locked}>
      <MotionSprite {...LYRA_ART.reading} width={LYRA_SIZE} style={styles.lyra} />
      <View style={[styles.notice, { borderRadius: radius.lg }, raised?.panel]}>
        <ThemedText variant="heading" accessibilityRole="header" style={styles.centered}>
          {t('contrarreloj.lockedTitle')}
        </ThemedText>
        <ThemedText variant="label" color="textMuted" style={styles.centered}>
          {t('contrarreloj.lockedBody', { total: MIN_RUN_WORDS })}
        </ThemedText>
        <View style={styles.noticeAction}>
          <Button variant="primary" label={t('contrarreloj.lockedAction')} onPress={() => router.dismissTo('/words')} />
        </View>
      </View>
    </View>
  );
}

const STOPWATCH = { moving: stopwatch, still: stopwatchStill };
const STOPWATCH_SIZE = 112;
const LYRA_SIZE = 188;

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter },
  locked: { flexGrow: 1, justifyContent: 'center' },
  head: { alignItems: 'center', gap: space.s1 },
  centered: { textAlign: 'center' },
  close: { position: 'absolute', end: space.s2, zIndex: 1 },
  mark: { width: space.s5, height: space.s5 },
  lyra: { alignSelf: 'center' },
  notice: { gap: space.s2, padding: space.s5 },
  noticeAction: { marginTop: space.s3 },
});
