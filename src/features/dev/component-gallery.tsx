import { Redirect, router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORD_STATES } from '@/core/learning';
import { audioSource } from '@/data/audio-source';
import { countWords, listWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { useClipPlayer } from '@/features/audio/use-clip-player';
import type { DayResult } from '@/features/games/day-result';
import { StreakBlock } from '@/features/games/streak-block';
import { shownTerm, shownTranslation } from '@/features/vocabulary/word-text';
import { useDatabase } from '@/features/startup/database-provider';
import { AnswerTile } from '@/ui/answer-tile';
import type { AnswerTileState } from '@/ui/answer-tile';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/checkbox';
import { ChoiceList } from '@/ui/choice-list';
import { Constellation } from '@/ui/constellation';
import type { SkyStar } from '@/ui/constellation';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { GoalProgress } from '@/ui/goal-progress';
import type { AnswerOutcome } from '@/ui/feedback-sheet';
import { MASCOT_POSES } from '@/ui/mascot-poses';
import { MascotSlot } from '@/ui/mascot-slot';
import { NightSky } from '@/ui/night-sky';
import { SegmentedControl } from '@/ui/segmented-control';
import { SessionHeader } from '@/ui/session-header';
import { StateBadge } from '@/ui/state-badge';
import { StreakChip } from '@/ui/streak-chip';
import { TimeStepper } from '@/ui/time-stepper';
import { screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';
import type { ColorScheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const tileStates: readonly AnswerTileState[] = ['idle', 'selected', 'correct', 'wrong', 'disabled'];
const SESSION_SIZE = 20;
/** One star of each look a word can have (design/DESIGN.md §9), left to right, so all of them can be seen on the phone. */
const sampleStars: readonly SkyStar[] = (
  [
    ['new', false],
    ['learning', false],
    ['familiar', false],
    ['mastered', false],
    ['familiar', true],
    ['mastered', true],
  ] as const
).map(([state, due], i) => ({ id: `${state}-${String(due)}`, state, due, x: (i + 0.5) / 6, y: i % 2 === 0 ? 0.42 : 0.58 }));
const sampleLines = sampleStars.slice(1).map((star, i) => [sampleStars[i].id, star.id] as const);
/** A week with each kind of day, for the results' streak block. */
const sampleDay: DayResult = {
  streak: { kind: 'ongoing', days: 4 },
  firstOfDay: true,
  week: (['counted', 'missed', 'counted', 'counted', 'pending', 'future', 'future'] as const).map((status, i) => ({
    date: `2026-01-${String(5 + i).padStart(2, '0')}`,
    status,
  })),
};
const segments = [10, 20, 30].map((value) => ({ value, label: String(value) }));

const longest = (words: readonly StoredWord[], text: (word: StoredWord) => string) =>
  words.reduce((best, word) => (text(word).length > text(best).length ? word : best));

/** Real words from the installed pack: the first one, and the ones with the longest term and translation. */
function useSampleWords(): StoredWord[] {
  const { db } = useDatabase();
  const [words, setWords] = useState<StoredWord[]>([]);
  useEffect(() => {
    let active = true;
    countWords(db)
      .then((count) => listWords(db, count))
      .then(
        (all) => {
          if (!active || all.length === 0) return;
          const picks = [all[0], longest(all, (w) => w.term), longest(all, shownTranslation)];
          setWords([...new Map(picks.map((word) => [word.id, word])).values()]);
        },
        (error: unknown) => console.error('The sample words could not be read.', error),
      );
    return () => {
      active = false;
    };
  }, [db]);
  return words;
}

/**
 * Development-only screen that shows every shared component in each of its states, with real pack words, in light and
 * dark, so they can be checked on the phone (including at the largest system font) before a game uses them.
 */
export function ComponentGallery() {
  const [scheme, setScheme] = useState<ColorScheme>('light');
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ThemeProvider scheme={scheme}>
      <Stack.Screen options={{ headerShown: false }} />
      <Gallery onScheme={setScheme} />
    </ThemeProvider>
  );
}

function Gallery({ onScheme }: { onScheme: (scheme: ColorScheme) => void }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const words = useSampleWords();
  const { play, isPlaying } = useClipPlayer();
  const [done, setDone] = useState(3);
  const [ticked, setTicked] = useState(true);
  const [segment, setSegment] = useState(20);
  const [choice, setChoice] = useState<'short' | 'long' | null>(null);
  const [states, setStates] = useState<Record<string, AnswerTileState>>({});
  const [feedback, setFeedback] = useState<AnswerOutcome | null>(null);

  const cycle = (key: string) =>
    setStates((current) => {
      const next = tileStates[(tileStates.indexOf(current[key] ?? 'idle') + 1) % tileStates.length];
      return { ...current, [key]: next };
    });

  const word = words[0];
  const clip = word ? audioSource(word.packId, word.audio) : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <SessionHeader done={done} total={SESSION_SIZE} onClose={() => setDone(0)} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s10 }]}>
        <ThemedText variant="display" accessibilityRole="header">
          {t('dev.title')}
        </ThemedText>
        <View style={styles.row}>
          <Button variant="secondary" label={t('dev.themeLight')} onPress={() => onScheme('light')} />
          <Button variant="secondary" label={t('dev.themeDark')} onPress={() => onScheme('dark')} />
        </View>
        <Button variant="ghost" label={t('dev.advance')} onPress={() => setDone((n) => (n + 1) % (SESSION_SIZE + 1))} />

        {/* A phone with progress never sees onboarding on its own, so this is how to look at it. */}
        <Button variant="secondary" label={t('dev.onboarding')} onPress={() => router.push('/onboarding')} />

        <ThemedText variant="title">{t('dev.buttons')}</ThemedText>
        <Button variant="primary" label={t('dev.primary')} onPress={() => undefined} />
        <Button variant="secondary" label={t('dev.secondary')} icon="speaker" onPress={() => undefined} />
        <Button variant="ghost" label={t('dev.ghost')} onPress={() => undefined} />
        <Button variant="danger" label={t('dev.danger')} onPress={() => undefined} />
        <Button variant="secondary" label={t('dev.disabled')} disabled onPress={() => undefined} />
        <Button variant="secondary" label={t('dev.longLabel')} onPress={() => undefined} />

        <ThemedText variant="title">{t('dev.checkbox')}</ThemedText>
        <Checkbox label={t('dev.checkboxLabel')} checked={ticked} onChange={setTicked} />
        <Checkbox label={t('dev.checkboxLabel')} checked={false} onChange={setTicked} error={t('dev.checkboxError')} />

        <ThemedText variant="title">{t('dev.streak')}</ThemedText>
        <View style={styles.row}>
          {[true, false].map((lit) => (
            <StreakChip
              key={String(lit)}
              count="4"
              lit={lit}
              accessibilityLabel={t(lit ? 'home.streakCounted' : 'home.streakPending', { count: 4 })}
              onPress={() => undefined}
            />
          ))}
        </View>
        <GoalProgress progress={0.7} label={t('home.goalShort', { done: 14, goal: 20 })} />
        <GoalProgress progress={1} label={t('home.goalReached')} />
        <StreakBlock day={sampleDay} />
        {/* At its latest, so both the enabled and the disabled arrow are in view. */}
        <TimeStepper
          label="23:00"
          onEarlier={() => undefined}
          onLater={() => undefined}
          atEarliest={false}
          atLatest
          earlierLabel={t('reminder.earlier')}
          laterLabel={t('reminder.later')}
        />

        <ThemedText variant="title">{t('dev.segments')}</ThemedText>
        <SegmentedControl options={segments} value={segment} onChange={setSegment} accessibilityLabel={t('dev.segments')} />

        <ThemedText variant="title">{t('dev.choices')}</ThemedText>
        <ChoiceList
          options={[
            { value: 'short', label: t('dev.primary') },
            { value: 'long', label: t('dev.longLabel'), description: t('dev.checkboxLabel') },
          ]}
          value={choice}
          onChange={setChoice}
          accessibilityLabel={t('dev.choices')}
        />

        <ThemedText variant="title">{t('dev.nightSky')}</ThemedText>
        <NightSky style={styles.sky}>
          <MascotSlot size="lg" />
        </NightSky>
        <View style={styles.row}>
          <MascotSlot size="sm" />
          <MascotSlot size="md" />
        </View>
        <View style={styles.row}>
          {MASCOT_POSES.map((pose) => (
            <MascotSlot key={pose} size="md" pose={pose} />
          ))}
        </View>
        <NightSky style={styles.sky}>
          <MascotSlot size="home" pose="curious" avatar />
        </NightSky>

        <ThemedText variant="title">{t('dev.stars')}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {t('dev.starsHint')}
        </ThemedText>
        <View style={[styles.stars, { backgroundColor: colors.sky, borderRadius: radius.xl }]}>
          <Constellation stars={sampleStars} lines={sampleLines} aspectRatio={2.2} accessibilityLabel={t('dev.starsHint')} />
        </View>
        <View style={styles.row}>
          {WORD_STATES.map((state) => (
            <StateBadge key={state} state={state} />
          ))}
        </View>

        <ThemedText variant="title">{t('dev.tiles')}</ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {t('dev.tilesHint')}
        </ThemedText>
        {words.map((sample) => (
          <View key={sample.id} style={styles.pair}>
            {[shownTerm(sample), shownTranslation(sample)].map((text, side) => {
              const key = `${sample.id}:${side}`;
              return (
                <View key={key} style={styles.half}>
                  <AnswerTile text={text} state={states[key] ?? 'idle'} onPress={() => cycle(key)} />
                </View>
              );
            })}
          </View>
        ))}

        <ThemedText variant="title">{t('dev.feedback')}</ThemedText>
        <View style={styles.row}>
          <Button variant="secondary" label={t('dev.showCorrect')} onPress={() => setFeedback('correct')} />
          <Button variant="secondary" label={t('dev.showWrong')} onPress={() => setFeedback('wrong')} />
        </View>
      </ScrollView>
      {/* The container stays mounted so the sheet's own exit animation runs when it is removed. */}
      <View style={styles.sheetArea} pointerEvents="box-none">
        {feedback !== null && word !== undefined && (
          <FeedbackSheet
            key={feedback}
            outcome={feedback}
            term={shownTerm(word)}
            translation={shownTranslation(word)}
            audio={clip === null ? null : { onPlay: () => play(clip), playing: isPlaying(clip) }}
            onContinue={() => setFeedback(null)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s3 },
  pair: { flexDirection: 'row', gap: space.s3 },
  half: { flex: 1 },
  sky: { aspectRatio: 1 },
  stars: { overflow: 'hidden' },
  sheetArea: { position: 'absolute', start: 0, end: 0, bottom: 0 },
});
