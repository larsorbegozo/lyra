import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { StoredWord } from '@/data/word-repository';
import type { Clip } from '@/features/audio/use-word-clips';
import { otherTranslations, shownTerm, shownTranslation } from '@/features/vocabulary/word-text';
import { AudioButton } from '@/ui/audio-button';
import { Button } from '@/ui/button';
import { FitText } from '@/ui/fit-text';
import { GamePrompt } from '@/ui/game-prompt';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { splitExample } from './complete-sentence/round';

/** A sentence with the word being learned picked out, where it appears as written. */
function Marked({ text, mark }: { text: string; mark: string }) {
  const { colors } = useTheme();
  const parts = splitExample(text, mark);
  if (parts === null) return text;
  return (
    <>
      {parts.before}
      <Text style={{ color: colors.starText }}>{text.slice(parts.before.length, text.length - parts.after.length)}</Text>
      {parts.after}
    </>
  );
}

/**
 * What a new word opens with (design/DESIGN.md §14, Pixel look of the games): the word, what it means and its example.
 * Mount it with `key={wordId}` so each word starts big.
 */
export function NewWordCard({ word, clip }: { word: StoredWord; clip: (path: string | null) => Clip | null }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const term = shownTerm(word);
  const others = otherTranslations(word);
  const termAudio = clip(word.audio);
  const exampleAudio = clip(word.exampleAudio);
  const slowAudio = clip(word.exampleSlowAudio);

  return (
    <View style={styles.card}>
      <GamePrompt text={t('study.newWord')} />
      <View style={styles.word}>
        <FitText variant="wordHero" color="headword" accessibilityRole="header" style={styles.shrink}>
          {term}
        </FitText>
        {termAudio !== null && <AudioButton {...termAudio} accessibilityLabel={t('audio.listenTo', { text: term })} />}
      </View>
      <View>
        <ThemedText variant="sentence" color="primaryText" style={styles.centered}>
          {shownTranslation(word)}
        </ThemedText>
        {others.length > 0 && (
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {t('words.also', { translations: others.join(', ') })}
          </ThemedText>
        )}
        {word.hint !== null && (
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {word.hint}
          </ThemedText>
        )}
      </View>
      {word.example !== null && (
        <View style={[styles.example, theme.raised?.panel, { borderRadius: theme.radius.xl }]}>
          <ThemedText variant="heading" style={styles.centered}>
            <Marked text={word.example} mark={word.term} />
          </ThemedText>
          {word.exampleTranslation !== null && (
            <ThemedText variant="body" color="textMuted" style={styles.centered}>
              <Marked text={word.exampleTranslation} mark={shownTranslation(word)} />
            </ThemedText>
          )}
          {(exampleAudio !== null || slowAudio !== null) && (
            <View style={styles.buttons}>
              {exampleAudio !== null && (
                <View style={styles.button}>
                  <Button
                    variant="secondary"
                    icon="speaker"
                    label={t('audio.listen')}
                    accessibilityHint={t('audio.listenExample')}
                    onPress={exampleAudio.onPlay}
                  />
                </View>
              )}
              {slowAudio !== null && (
                <View style={styles.button}>
                  <Button
                    variant="secondary"
                    icon="turtle"
                    label={t('audio.slow')}
                    accessibilityHint={t('audio.listenExampleSlow')}
                    onPress={slowAudio.onPlay}
                  />
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s6 },
  word: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s6 },
  shrink: { flexShrink: 1, textAlign: 'center' },
  centered: { textAlign: 'center' },
  example: { padding: space.s5, gap: space.s2 },
  // The two buttons share the width, and go one over the other when their labels no longer fit.
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s3, marginTop: space.s3 },
  button: { flexGrow: 1, flexBasis: 140 },
});
