import { StyleSheet, TextInput } from 'react-native';

import { space, useTheme } from './theme';

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Shown while empty, and what a screen reader calls the field. */
  placeholder: string;
  /** Takes the focus when it appears, for a field the learner just asked for. */
  autoFocus?: boolean;
}

/** A one-line search box (design/DESIGN.md §11): `surface`, `radiusLg`, at least 48dp tall, `body` type. */
export function SearchField({ value, onChangeText, placeholder, autoFocus }: SearchFieldProps) {
  const { colors, radius, size, text } = useTheme();
  return (
    <TextInput
      autoFocus={autoFocus}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      accessibilityLabel={placeholder}
      returnKeyType="search"
      autoCapitalize="none"
      autoCorrect={false}
      clearButtonMode="while-editing"
      style={[
        text.body,
        styles.field,
        {
          // A line height would clip or drop the typed text at large font sizes; the box grows from its padding.
          lineHeight: undefined,
          minHeight: size.touchMin,
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          color: colors.text,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  field: { borderWidth: 1, paddingHorizontal: space.s4, paddingVertical: space.s3 },
});
