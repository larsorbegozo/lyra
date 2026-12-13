import { useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { KeyboardController } from 'react-native-keyboard-controller';
import type { ParseKeys } from 'i18next';

import { audioSource } from '@/data/audio-source';
import { usePlayOnStart, useWordClips } from '@/features/audio/use-word-clips';
import type { Clip } from '@/features/audio/use-word-clips';
import { Button } from '@/ui/button';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { space } from '@/ui/theme';
import { TextField } from '@/ui/text-field';
import { ThemedText } from '@/ui/themed-text';

import { shownTerm, shownTranslation } from '../../vocabulary/word-text';
import { clock } from '../clock';
import type { BoardProps } from '../game';
import { RevealBottomContext, SheetDock } from '../sheet-dock';
import { ListenHint } from './listen-hint';
import { TypedComparison } from './typed-comparison';
import { giveUp, hintsUsed, startTyping, submitTyped } from './typing-round';
import type { TypingRound, TypingState } from './typing-round';

/**
 * What the word's recording is to the game. A hint: "Escuchar" plays it and counts, and it plays once the answer is
 * in, closing the loop from spelling to sound. The question: it plays as the round starts, and the learner can say they
 * cannot listen right now.
 */
export type RecordingRole = { kind: 'hint' } | { kind: 'question'; onCannotListen: () => void };

interface TypingBoardProps extends Pick<BoardProps<TypingRound>, 'round' | 'onAnswer' | 'onComplete'> {
  recording: RecordingRole;
  /** What asks for the word, above the field. Gets the word's recording, on the board's own player. */
  prompt: (audio: Clip | null) => ReactNode;
  /** What to say when the learner types one of the round's alternatives. */
  otherWordNotice: ParseKeys;
}

/**
 * A field for the word, whatever asks for it. The answer is reported once, when the round is decided; then the
 * feedback sheet's "Seguir" ends the round.
 */
export function TypingBoard({ round, onAnswer, onComplete, recording, prompt, otherWordNotice }: TypingBoardProps) {
  const { t } = useTranslation();
  const clips = useWordClips();
  const { word } = round;
  const revealBottom = useContext(RevealBottomContext);
  const isHint = recording.kind === 'hint';
  usePlayOnStart(clips.play, isHint ? null : audioSource(word.packId, word.audio));
  const [shownAt] = useState(clock);
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<TypingState>(startTyping);
  const audio = clips.clipFor(word.packId, word.audio);
  const playsOnAnswer = isHint && audio !== null;

  const apply = (next: TypingState) => {
    setState(next);
    if (state.outcome !== null || next.outcome === null) return;
    onAnswer({
      wordId: word.id,
      correct: next.outcome === 'correct',
      hintsUsed: hintsUsed(next),
      responseTimeMs: clock() - shownAt,
    });
    // Without its slide, so the feedback shows at once, as in every game, and not over a screen that is still moving.
    void KeyboardController.dismiss({ animated: false });
    if (playsOnAnswer) audio.onPlay();
  };
  const submit = () => apply(submitTyped(round, state, typed));
  const listenAsHint = () => {
    setState({ ...state, listened: true });
    audio?.onPlay();
  };

  return (
    <View style={styles.board}>
      {prompt(audio)}

      {state.outcome === null ? (
        <View style={styles.answer}>
          <TextField
            label={t('typing.field')}
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={submit}
            autoFocus
            autoComplete="off"
            importantForAutofill="no"
            returnKeyType="done"
            submitBehavior="submit"
          />
          {/* At large system fonts the notice appears below the keyboard, so it asks to be shown. */}
          {state.notice !== null && (
            <ThemedText variant="bodyStrong" style={styles.centered} accessibilityLiveRegion="polite" onLayout={revealBottom}>
              {t(state.notice === 'almost' ? 'typing.almost' : otherWordNotice)}
            </ThemedText>
          )}
          <Button large variant="primary" label={t('typing.check')} onPress={submit} />
          {/* One row, so it all stays above the keyboard; it wraps when the words do not fit. */}
          <View style={styles.helps}>
            {isHint && audio !== null && <ListenHint onPress={listenAsHint} />}
            <Button variant="ghost" label={t('typing.dontKnow')} onPress={() => apply(giveUp(state))} />
            {recording.kind === 'question' && (
              <Button variant="ghost" label={t('listening.cannot')} onPress={recording.onCannotListen} />
            )}
          </View>
        </View>
      ) : (
        <>
          <TypedComparison round={round} state={state} />
          <SheetDock>
            <FeedbackSheet
              playsWord={playsOnAnswer}
              outcome={state.outcome}
              term={shownTerm(word)}
              translation={shownTranslation(word)}
              audio={audio}
              onContinue={onComplete}
            />
          </SheetDock>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s4 },
  answer: { gap: space.s3 },
  helps: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-evenly', gap: space.s3 },
  centered: { textAlign: 'center' },
});
