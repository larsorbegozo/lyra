import { Text } from 'react-native';
import type { TextProps } from 'react-native';

import { useTheme } from './theme';
import type { Palette, TextStyleName } from './theme';

interface ThemedTextProps extends TextProps {
  variant: TextStyleName;
  /** A palette token. Defaults to `text`. */
  color?: keyof Palette;
}

/** Text in one of the type-scale styles and a palette color. Always scales with the system font size. */
export function ThemedText({ variant, color = 'text', style, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  return <Text {...rest} style={[theme.text[variant], { color: theme.colors[color] }, style]} />;
}
