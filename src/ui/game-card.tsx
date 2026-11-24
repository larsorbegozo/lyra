import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from './audio-button';
import { space, useTheme, wordHeroMinSize } from './theme';
import type { CategoryColorKey } from './theme';
import { ThemedText } from './themed-text';

interface Audio {
  onPlay: () => void;
  playing: boolean;
}

interface GameCardProps {
  /** The word in the target language. */
  term: string;
  /** Its translations in the learner's language. */
  translation: string;
  /** Which sense of the word is meant, when the pack has another word that looks the same. */
  hint: string | null;
  example: string | null;
  exampleTranslation: string | null;
  termAudio: Audio | null;
  exampleAudio: Audio | null;
  /** The thin accent along the top: the pack's category color, or `primary` while packs have none. */
  accent: 'primary' | CategoryColorKey;
}

/** How much smaller the word gets per step when it does not fit on one line (design/DESIGN.md §3). */
const SHRINK_STEP = 4;
const ACCENT_HEIGHT = 4;

/**
 * The word being studied (design/DESIGN.md §11). The word starts at `wordHero` and shrinks step by step to 28sp when
 * it does not fit on one line, then wraps; it never truncates. Mount it with `key={wordId}` so each word starts big.
 */
export function GameCard({
  term,
  translation,
  hint,
  example,
  exampleTranslation,
  termAudio,
  exampleAudio,
  accent,
}: GameCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const hero = theme.text.wordHero;
  const [fontSize, setFontSize] = useState(hero.fontSize ?? wordHeroMinSize);
  const lineRatio = (hero.lineHeight ?? fontSize) / (hero.fontSize ?? fontSize);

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
            <ThemedText
              variant="wordHero"
              accessibilityRole="header"
              style={[styles.flex, { fontSize, lineHeight: Math.round(fontSize * lineRatio) }]}
              onTextLayout={(event) => {
                if (event.nativeEvent.lines.length > 1 && fontSize > wordHeroMinSize) {
                  setFontSize(Math.max(wordHeroMinSize, fontSize - SHRINK_STEP));
                }
              }}
            >
              {term}
            </ThemedText>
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
          <ThemedText variant="heading">{translation}</ThemedText>
          {example !== null && (
            <View style={[styles.example, { borderTopColor: theme.colors.border }]}>
              <View style={styles.row}>
                <ThemedText variant="body" style={styles.flex}>
                  {example}
                </ThemedText>
                {exampleAudio !== null && (
                  <AudioButton
                    onPlay={exampleAudio.onPlay}
                    playing={exampleAudio.playing}
                    accessibilityLabel={t('audio.listenExample')}
                  />
                )}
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
  example: {
    marginTop: space.s2,
    paddingTop: space.s4,
    gap: space.s1,
    borderTopWidth: 1,
  },
});
