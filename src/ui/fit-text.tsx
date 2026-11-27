import { useState } from 'react';
import type { TextProps } from 'react-native';

import { useTheme } from './theme';
import type { TextStyleName } from './theme';
import { ThemedText } from './themed-text';

/** How much smaller the text gets per step when it does not fit on one line (design/DESIGN.md §3). */
const SHRINK_STEP = 4;

interface FitTextProps extends Omit<TextProps, 'onTextLayout'> {
  /** The type style it starts at. */
  variant: TextStyleName;
  /** The smallest it gets (sp) before it wraps. */
  minSize: number;
}

/**
 * Big text that must not break inside a word. It starts at its type style and shrinks step by step down to `minSize`
 * while it does not fit on one line, then wraps; it never truncates. The system font size still applies on top. Give it a
 * `key` that changes with the text, so new text starts big.
 */
export function FitText({ variant, minSize, style, ...text }: FitTextProps) {
  const start = useTheme().text[variant];
  const [fontSize, setFontSize] = useState(start.fontSize ?? minSize);
  const lineRatio = (start.lineHeight ?? fontSize) / (start.fontSize ?? fontSize);
  return (
    <ThemedText
      {...text}
      variant={variant}
      style={[style, { fontSize, lineHeight: Math.round(fontSize * lineRatio) }]}
      onTextLayout={(event) => {
        if (event.nativeEvent.lines.length > 1 && fontSize > minSize) {
          setFontSize(Math.max(minSize, fontSize - SHRINK_STEP));
        }
      }}
    />
  );
}
