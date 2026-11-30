import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useWordClips } from '@/features/audio/use-word-clips';
import { Button } from '@/ui/button';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { space } from '@/ui/theme';
import { TextField } from '@/ui/text-field';
import { ThemedText } from '@/ui/themed-text';

import { shownTerm, shownTranslation } from '../../vocabulary/word-text';
import { clock } from '../clock';
import type { BoardProps } from '../game';
import { SheetDock } from '../sheet-dock';
import { giveUp, hintsUsed, startTyping, submitTyped } from './round';
import type { TypingRound, TypingState } from './round';
import { TypedComparison } from './typed-comparison';
import { useKeyboardClose } from './use-keyboard-close';

const NOTICES = { almost: 'typeWord.almost', 'other-word': 'typeWord.otherWord' } as const;

/**
 * Escribe la palabra: the meaning, and a field for the word. The answer is reported once, when the round is decided;
 * then the word's recording plays and, once the keyboard has gone, the feedback sheet's "Seguir" ends the round.
 */
export function TypeWordBoard({ round, onAnswer, onComplete }: BoardProps<TypingRound>) {
  const { t } = useTranslation();
  const clips = useWordClips();
  const { word } = round;
  const [shownAt] = useState(clock);
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<TypingState>(startTyping);
  const audio = clips.clipFor(word.packId, word.audio);
  const keyboard = useKeyboardClose();

  const apply = (next: TypingState) => {
    setState(next);
    if (state.outcome !== null || next.outcome === null) return;
    onAnswer({
      wordId: word.id,
      correct: next.outcome === 'correct',
      hintsUsed: hintsUsed(next),
      responseTimeMs: clock() - shownAt,
    });
    keyboard.close();
    audio?.onPlay();
  };
  const submit = () => apply(submitTyped(round, state, typed));
  const listen = () => {
    setState({ ...state, listened: true });
    audio?.onPlay();
  };

  return (
    <View style={styles.board}>
      <View style={styles.prompt}>
        <ThemedText variant="heading">{t('typeWord.prompt')}</ThemedText>
        <ThemedText variant="title" accessibilityRole="header">
          {shownTranslation(word)}
        </ThemedText>
        {word.hint !== null && (
          <ThemedText variant="body" color="textMuted">
            {word.hint}
          </ThemedText>
        )}
      </View>

      {state.outcome === null ? (
        <View style={styles.answer}>
          <TextField
            label={t('typeWord.field')}
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={submit}
            autoFocus
            autoComplete="off"
            importantForAutofill="no"
            returnKeyType="done"
            submitBehavior="submit"
          />
          {state.notice !== null && (
            <ThemedText variant="bodyStrong" accessibilityLiveRegion="polite">
              {t(NOTICES[state.notice])}
            </ThemedText>
          )}
          <Button variant="primary" label={t('typeWord.check')} onPress={submit} />
          {audio !== null && (
            <Button
              variant="secondary"
              icon="speaker"
              label={t('typeWord.listen')}
              accessibilityHint={t('typeWord.listenHint')}
              onPress={listen}
            />
          )}
          <Button variant="ghost" label={t('typeWord.dontKnow')} onPress={() => apply(giveUp(state))} />
        </View>
      ) : (
        <>
          <TypedComparison round={round} state={state} />
          {!keyboard.closing && (
            <SheetDock>
              <FeedbackSheet
                playsWord={audio !== null}
                outcome={state.outcome}
                term={shownTerm(word)}
                translation={shownTranslation(word)}
                audio={audio}
                onContinue={onComplete}
              />
            </SheetDock>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  prompt: { gap: space.s2 },
  answer: { gap: space.s3 },
});
