import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from './audio-button';
import { FitText } from './fit-text';
import { space, useTheme } from './theme';
import type { CategoryColorKey } from './theme';
import { ThemedText } from './themed-text';

interface Audio {
  onPlay: () => void;
  playing: boolean;
}

interface GameCardProps {
  /** The word in the target language. */
  term: string;
  /** Its main translation in the learner's language. */
  translation: string;
  /** Its other translations (synonyms, variants), shown quietly under the main one. */
  otherTranslations: readonly string[];
  /** Which sense of the word is meant, when the pack has another word that looks the same. */
  hint: string | null;
  example: string | null;
  exampleTranslation: string | null;
  termAudio: Audio | null;
  exampleAudio: Audio | null;
  /** The example said slowly, played by the turtle beside its speaker. */
  exampleSlowAudio: Audio | null;
  /** The thin accent along the top: the pack's category color, or `primary` while packs have none. */
  accent: 'primary' | CategoryColorKey;
}

const ACCENT_HEIGHT = 4;
/** From this system font scale on, the sentence's buttons go under it, so it keeps the card's width. */
const STACKED_FONT_SCALE = 1.3;

/**
 * The word being studied (design/DESIGN.md §11), as a `FitText`. Mount it with `key={wordId}` so each word starts big.
 */
export function GameCard({
  term,
  translation,
  otherTranslations,
  hint,
  example,
  exampleTranslation,
  termAudio,
  exampleAudio,
  exampleSlowAudio,
  accent,
}: GameCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const stacked = useWindowDimensions().fontScale >= STACKED_FONT_SCALE;

  return (
    // The shadow lives on the outer view; the inner one clips the accent to the rounded corners (iOS drops shadows
    // on views that clip).
    <View
      style={[
        theme.elevation[2],
        {
          borderRadius: theme.radius.xl,
          backgroundColor: theme.colors.surfaceRaised,
        },
      ]}
    >
      <View style={[styles.clip, { borderRadius: theme.radius.xl }]}>
        <View
          style={{
            height: ACCENT_HEIGHT,
            backgroundColor: accent === 'primary' ? theme.colors.primary : theme.category[accent].fill,
          }}
        />
        <View style={styles.body}>
          <View style={styles.row}>
            <FitText variant="wordHero" accessibilityRole="header" style={styles.flex}>
              {term}
            </FitText>
            {termAudio !== null && (
              <AudioButton
                onPlay={termAudio.onPlay}
                playing={termAudio.playing}
                accessibilityLabel={t('audio.listenTo', { text: term })}
              />
            )}
          </View>
          {hint !== null && (
            <ThemedText variant="label" color="textMuted">
              {hint}
            </ThemedText>
          )}
          <View>
            <ThemedText variant="heading">{translation}</ThemedText>
            {otherTranslations.length > 0 && (
              <ThemedText variant="body" color="textMuted">
                {t('words.also', { translations: otherTranslations.join(', ') })}
              </ThemedText>
            )}
          </View>
          {example !== null && (
            <View style={[styles.example, { borderTopColor: theme.colors.border }]}>
              <View style={stacked ? styles.stacked : styles.row}>
                <ThemedText variant="body" style={!stacked && styles.flex}>
                  {example}
                </ThemedText>
                <View style={styles.sentenceAudio}>
                  {exampleAudio !== null && (
                    <AudioButton
                      onPlay={exampleAudio.onPlay}
                      playing={exampleAudio.playing}
                      accessibilityLabel={t('audio.listenExample')}
                    />
                  )}
                  {exampleSlowAudio !== null && (
                    <AudioButton
                      slow
                      onPlay={exampleSlowAudio.onPlay}
                      playing={exampleSlowAudio.playing}
                      accessibilityLabel={t('audio.listenExampleSlow')}
                    />
                  )}
                </View>
              </View>
              {exampleTranslation !== null && (
                <ThemedText variant="body" color="textMuted">
                  {exampleTranslation}
                </ThemedText>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  body: { padding: space.s6, gap: space.s3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  flex: { flex: 1 },
  stacked: { gap: space.s2 },
  // The two buttons sit close, as one control for the sentence.
  sentenceAudio: { flexDirection: 'row', gap: space.s1 },
  example: {
    marginTop: space.s2,
    paddingTop: space.s4,
    gap: space.s1,
    borderTopWidth: 1,
  },
});
