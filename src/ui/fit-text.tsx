import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import type { TextProps } from 'react-native';

import { splitsAWord } from './splits-a-word';
import { fitMinSize, splitWordFontScaleCaps, useTheme } from './theme';
import type { Palette } from './theme';
import { ThemedText } from './themed-text';

/** How much smaller the text gets per step when it does not fit on one line (design/DESIGN.md §3). */
const SHRINK_STEP = 4;

interface FitTextProps extends Omit<TextProps, 'onTextLayout'> {
  color?: keyof Palette;
  /** The type style it starts at: a word being studied, or a screen's title. */
  variant: keyof typeof fitMinSize;
}

/**
 * Big text that must not break inside a word. It starts at its type style and shrinks step by step down to `fitMinSize`
 * while it does not fit on one line, then wraps; it never truncates. The system font size still applies on top, except for
 * a screen title (`display`) with a word still wider than the screen: that follows it less, one cap at a time, until the
 * word is whole. Give it a `key` that changes with the text, so new text starts big.
 */
export function FitText({ variant, style, ...text }: FitTextProps) {
  const start = useTheme().text[variant];
  const minSize = fitMinSize[variant];
  const [fontSize, setFontSize] = useState(start.fontSize ?? minSize);
  const { fontScale } = useWindowDimensions();
  // A cap the system size does not reach would change nothing, and an unchanged text is not laid out again.
  const caps = variant === 'display' ? splitWordFontScaleCaps.filter((cap) => cap < fontScale) : [];
  const [capsApplied, setCapsApplied] = useState(0);
  const lineRatio = (start.lineHeight ?? fontSize) / (start.fontSize ?? fontSize);
  return (
    <ThemedText
      {...text}
      variant={variant}
      style={[style, { fontSize, lineHeight: Math.round(fontSize * lineRatio) }]}
      maxFontSizeMultiplier={caps[capsApplied - 1]}
      onTextLayout={(event) => {
        const { lines } = event.nativeEvent;
        if (lines.length > 1 && fontSize > minSize) {
          setFontSize(Math.max(minSize, fontSize - SHRINK_STEP));
        } else if (capsApplied < caps.length && splitsAWord(lines)) {
          setCapsApplied(capsApplied + 1);
        }
      }}
    />
  );
}
