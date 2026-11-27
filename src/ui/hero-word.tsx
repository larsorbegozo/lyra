import type { TextProps } from 'react-native';

import { FitText } from './fit-text';
import { wordHeroMinSize } from './theme';

/** A word shown big, shrinking down to 28sp before it wraps. Mount it with `key={wordId}` so each word starts big. */
export function HeroWord(props: Omit<TextProps, 'onTextLayout'>) {
  return <FitText {...props} variant="wordHero" minSize={wordHeroMinSize} />;
}
