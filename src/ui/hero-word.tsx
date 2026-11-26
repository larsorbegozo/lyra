import { useState } from 'react';
import type { TextProps } from 'react-native';

import { useTheme, wordHeroMinSize } from './theme';
import { ThemedText } from './themed-text';

/** How much smaller the word gets per step when it does not fit on one line (design/DESIGN.md §3). */
const SHRINK_STEP = 4;

/**
 * A word shown big. It starts at `wordHero` and shrinks step by step to 28sp while it does not fit on one line, then
 * wraps; it never truncates. Mount it with `key={wordId}` so each word starts big.
 */
export function HeroWord({ style, ...text }: Omit<TextProps, 'onTextLayout'>) {
  const hero = useTheme().text.wordHero;
  const [fontSize, setFontSize] = useState(hero.fontSize ?? wordHeroMinSize);
  const lineRatio = (hero.lineHeight ?? fontSize) / (hero.fontSize ?? fontSize);
  return (
    <ThemedText
      {...text}
      variant="wordHero"
      style={[style, { fontSize, lineHeight: Math.round(fontSize * lineRatio) }]}
      onTextLayout={(event) => {
        if (event.nativeEvent.lines.length > 1 && fontSize > wordHeroMinSize) {
          setFontSize(Math.max(wordHeroMinSize, fontSize - SHRINK_STEP));
        }
      }}
    />
  );
}
