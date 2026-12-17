import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PLACEMENT_MAX_ITEMS } from '@/core/placement';
import { NightScreen } from '@/ui/night-screen';
import { StepFrame } from '@/ui/step-frame';
import { useDatabase } from '@/features/startup/database-provider';
import { AnswerGrid } from '@/ui/answer-grid';
import { AnswerTile } from '@/ui/answer-tile';
import { Button } from '@/ui/button';
import { SessionHeader } from '@/ui/session-header';
import { duration, screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { usePlacementTest } from './use-placement-test';
import type { PlacementResult, PlacementState } from './use-placement-test';
import { shownTerm } from '@/features/vocabulary/word-text';

const enter = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never);

interface PlacementScreenProps {
  /** Leaves the test, placing nothing. */
  onBack: () => void;
  /** The learner would rather start from zero. */
  onFromZero: () => void;
  /** Called once the test has placed the learner. */
  onPlaced: () => void;
  /** Leaves the result. */
  onContinue: () => void;
}

/** The placement test (design/DESIGN.md §14, "Prueba de nivel"): its introduction, the words and the result. */
export function PlacementScreen(props: PlacementScreenProps) {
  const { t } = useTranslation();
  const [started, setStarted] = useState(false);
  const { onBack, onFromZero } = props;
  if (started) return <PlacementTest {...props} />;
  return (
    <StepFrame
      pose="listening"
      onBack={onBack}
      actions={
        <>
          <Button variant="primary" label={t('placement.start')} onPress={() => setStarted(true)} />
          <Button variant="ghost" label={t('placement.fromZero')} onPress={onFromZero} />
        </>
      }
    >
      <ThemedText variant="title" accessibilityRole="header">
        {t('placement.title')}
      </ThemedText>
      <ThemedText variant="body">{t('placement.intro')}</ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('placement.tip')}
      </ThemedText>
    </StepFrame>
  );
}

function PlacementTest({ onBack, onFromZero, onPlaced, onContinue }: PlacementScreenProps) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { state, answer } = usePlacementTest(db, onPlaced);

  if (state.kind === 'asking') {
    return (
      <NightScreen seed="placement" look="game">
        <Question state={state} onAnswer={answer} onClose={onBack} />
      </NightScreen>
    );
  }
  if (state.kind === 'result') return <Result result={state.result} onContinue={onContinue} />;
  const failed = state.kind === 'failed';
  return (
    <StepFrame
      onBack={onBack}
      actions={failed ? <Button variant="primary" label={t('placement.fromZero')} onPress={onFromZero} /> : null}
    >
      <ThemedText variant="body" color={failed ? 'text' : 'textMuted'} accessibilityLiveRegion="polite">
        {t(failed ? 'placement.failed' : 'placement.loading')}
      </ThemedText>
    </StepFrame>
  );
}

interface QuestionProps {
  state: Extract<PlacementState, { kind: 'asking' }>;
  onAnswer: (optionWordId: string | null) => void;
  onClose: () => void;
}

/** One word and its meanings. Nothing says whether the pick was right: it is a test, so it teaches nothing. */
function Question({ state, onAnswer, onClose }: QuestionProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { word, options } = state.item;
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* The test stops when it is sure enough, so the bar measures against the most it can ask. */}
      <SessionHeader done={state.answered} total={PLACEMENT_MAX_ITEMS} onClose={onClose} counted={false} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: space.s4 + insets.bottom }]}>
        <Animated.View key={word.id} entering={enter} style={styles.question}>
          <View style={styles.prompt}>
            <ThemedText variant="heading">{t('chooseMeaning.prompt')}</ThemedText>
            <ThemedText variant="wordHero" color="headword" accessibilityRole="header">
              {shownTerm(word)}
            </ThemedText>
            {word.hint !== null && (
              <ThemedText variant="body" color="textMuted">
                {word.hint}
              </ThemedText>
            )}
          </View>
          <AnswerGrid>
            {options.map((option) => (
              <AnswerTile
                key={option.wordId}
                text={option.text}
                state={state.chosen === option.wordId ? 'selected' : 'idle'}
                onPress={() => onAnswer(option.wordId)}
              />
            ))}
          </AnswerGrid>
          <Button variant="ghost" label={t('placement.dontKnow')} onPress={() => onAnswer(null)} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function Result({ result, onContinue }: { result: PlacementResult; onContinue: () => void }) {
  const { t } = useTranslation();
  const { startPart, opened, wordsToCheck } = result;
  return (
    <StepFrame pose="celebrating" actions={<Button variant="primary" label={t('placement.continue')} onPress={onContinue} />}>
      <ThemedText variant="title" accessibilityRole="header">
        {t('placement.done')}
      </ThemedText>
      {startPart === 0 && <ThemedText variant="body">{t('placement.fromStart')}</ThemedText>}
      {startPart > 0 && (
        <ThemedText variant="body">
          {opened > 0 ? t('placement.opened', { count: opened }) : t('placement.nothingNew')}
        </ThemedText>
      )}
      {wordsToCheck > 0 && <ThemedText variant="body">{t('placement.toCheck', { count: wordsToCheck })}</ThemedText>}
    </StepFrame>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  question: { flexGrow: 1, gap: space.s6 },
  prompt: { gap: space.s3 },
});
