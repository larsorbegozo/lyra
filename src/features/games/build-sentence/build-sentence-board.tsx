import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated from 'react-native-reanimated';

import { useWordClips } from '@/features/audio/use-word-clips';
import { AudioButton } from '@/ui/audio-button';
import { Button } from '@/ui/button';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useShake } from '@/ui/use-shake';
import type { AnswerTileState } from '@/ui/answer-tile';

import { shownTerm, shownTranslation } from '../../vocabulary/word-text';
import { clock } from '../clock';
import { splitExample } from '../complete-sentence/round';
import type { BoardProps } from '../game';
import { SheetDock } from '../sheet-dock';
import { BankTile, LineTile } from './line-tile';
import { applyHint, canHint, checkLine, EMPTY_LINE, isLineFull, placeTile, removeTile } from './round';
import type { Spots } from './use-flight';
import type { BuildRound, LineCheck, LineState } from './round';

/** The example split around the word being reviewed, so it can be shown in color. Null when the word is not in it. */
function highlightTerm(example: string, term: string): { before: string; term: string; after: string } | null {
  const parts = splitExample(example, term);
  return parts === null ? null : { ...parts, term: example.slice(parts.before.length, example.length - parts.after.length) };
}

/**
 * Ordena la frase: the translation as the clue, an answer line and the shuffled tiles. Tapping a tile moves it to the
 * line or back; "Comprobar" is the one try, and "Pista" places the next right tile. The answer is reported once, when
 * the line is checked; the feedback sheet's "Seguir" then ends the round.
 */
export function BuildSentenceBoard({ round, onAnswer, onComplete, autoplayAudio }: BoardProps<BuildRound>) {
  const { t } = useTranslation();
  const theme = useTheme();
  const clips = useWordClips();
  const { style: shakeStyle, shake } = useShake();
  const { word, tiles, bank } = round;
  const [shownAt] = useState(clock);
  const [state, setState] = useState<LineState>(EMPTY_LINE);
  const [checked, setChecked] = useState<LineCheck | null>(null);
  const [asked, setAsked] = useState(false);
  const [spots] = useState<Spots>(() => new Map());
  const sentenceAudio = clips.clipFor(word.packId, word.exampleAudio);

  const textOf = (id: number) => tiles[id].text;
  const move = (next: LineState) => {
    setState(next);
    setAsked(false);
    AccessibilityInfo.announceForAccessibility(
      t('buildSentence.lineSoFar', { sentence: next.line.map(textOf).join(' ') }),
    );
  };

  const check = () => {
    if (!isLineFull(round, state)) {
      setAsked(true);
      AccessibilityInfo.announceForAccessibility(t('buildSentence.fillAll'));
      return;
    }
    const result = checkLine(round, state);
    setChecked(result);
    if (!result.correct) shake();
    onAnswer({
      wordId: word.id,
      correct: result.correct,
      hintsUsed: state.hintUsed ? 1 : 0,
      responseTimeMs: clock() - shownAt,
    });
    // The sentence plays once, as a courtesy, and only now: before the answer it would say the order.
    if (autoplayAudio) sentenceAudio?.onPlay();
  };

  const lineTileState = (slot: number): AnswerTileState => {
    if (checked !== null) return checked.correct ? 'correct' : checked.wrongAt[slot] ? 'wrong' : 'idle';
    return slot < state.locked ? 'selected' : 'idle';
  };
  const lineLabel = (id: number, slot: number): string => {
    const text = textOf(id);
    if (checked !== null) return t(checked.correct || !checked.wrongAt[slot] ? 'answer.correct' : 'answer.wrong', { text });
    if (slot < state.locked) return t('buildSentence.locked', { word: text });
    return t('buildSentence.remove', { word: text, position: slot + 1, total: tiles.length });
  };

  const rightSentence = word.example === null ? null : highlightTerm(word.example, word.term);

  return (
    <View style={styles.board}>
      <View style={styles.prompt}>
        <ThemedText variant="body" color="textMuted">
          {t('buildSentence.prompt')}
        </ThemedText>
        <ThemedText variant="title" accessibilityRole="header">
          {round.translation}
        </ThemedText>
      </View>

      <View style={styles.lineArea}>
        <Animated.View
          style={[styles.line, shakeStyle]}
          accessibilityLabel={t('buildSentence.line')}
        >
          {state.line.length === 0 && (
            <View style={[styles.baseline, { borderColor: theme.colors.border }]} pointerEvents="none" />
          )}
          {round.opening !== '' && <ThemedText variant="bodyStrong">{round.opening}</ThemedText>}
          {state.line.map((id, slot) => (
            <LineTile
              key={id}
              id={id}
              spots={spots}
              text={textOf(id)}
              state={lineTileState(slot)}
              position={slot}
              accessibilityLabel={lineLabel(id, slot)}
              onPress={() => checked === null && move(removeTile(state, id))}
            />
          ))}
          {round.closing !== '' && <ThemedText variant="bodyStrong">{round.closing}</ThemedText>}
        </Animated.View>
        {asked && (
          <ThemedText variant="bodyStrong" accessibilityLiveRegion="polite">
            {t('buildSentence.fillAll')}
          </ThemedText>
        )}
        {checked !== null && !checked.correct && rightSentence !== null && (
          <View style={styles.reveal}>
            <ThemedText variant="label" color="textMuted">
              {t('buildSentence.rightOrder')}
            </ThemedText>
            <ThemedText variant="body">
              {rightSentence.before}
              <ThemedText variant="bodyStrong" color="primaryText">
                {rightSentence.term}
              </ThemedText>
              {rightSentence.after}
            </ThemedText>
          </View>
        )}
        {checked !== null && sentenceAudio !== null && (
          <View style={styles.audio}>
            <AudioButton {...sentenceAudio} accessibilityLabel={t('audio.listenExample')} />
          </View>
        )}
      </View>

      {checked === null ? (
        <>
          <View style={styles.bank}>
            {bank.map((tile) => (
              <BankTile
                key={tile.id}
                id={tile.id}
                spots={spots}
                text={tile.text}
                placed={state.line.includes(tile.id)}
                accessibilityLabel={t('buildSentence.add', { word: tile.text })}
                onPress={() => move(placeTile(state, tile.id))}
              />
            ))}
          </View>
          <View style={styles.actions}>
            <Button variant="primary" label={t('typing.check')} onPress={check} />
            {canHint(round, state) && (
              <Button variant="ghost" label={t('buildSentence.hint')} onPress={() => move(applyHint(round, state))} />
            )}
          </View>
        </>
      ) : (
        <SheetDock>
          <FeedbackSheet
            playsWord={autoplayAudio && sentenceAudio !== null}
            outcome={checked.correct ? 'correct' : 'wrong'}
            term={shownTerm(word)}
            translation={shownTranslation(word)}
            audio={clips.clipFor(word.packId, word.audio)}
            onContinue={onComplete}
          />
        </SheetDock>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  prompt: { gap: space.s2 },
  lineArea: { gap: space.s3 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s2, minHeight: size.touchMin },
  // Before the first tap: where tiles will go, as one empty row with a baseline.
  // A dashed border draws on iOS only when all four sides are set, so the line is a strip with no height of its own.
  baseline: { position: 'absolute', left: space.s0, right: space.s0, bottom: space.s0, height: space.s0, borderWidth: 1, borderStyle: 'dashed' },
  reveal: { gap: space.s1 },
  audio: { alignSelf: 'flex-start' },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  actions: { gap: space.s3, marginTop: 'auto' },
});
