import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';

import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface TextFieldProps
  extends Pick<
    TextInputProps,
    | 'autoComplete'
    | 'autoFocus'
    | 'importantForAutofill'
    | 'inputMode'
    | 'maxLength'
    | 'onSubmitEditing'
    | 'returnKeyType'
    | 'submitBehavior'
    | 'textContentType'
  > {
  /** Shown above the box, and what a screen reader calls the field. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** What went wrong with the value. Said in words under the box, with a `wrong` border (never color alone). */
  error?: string;
}

/**
 * A one-line box to type into, with its label above and an error under it (design/DESIGN.md §11): `surface`, 1dp
 * `border`, `radiusLg`, at least 48dp tall, `body` type. No auto-correct and no auto-capitals, which is right for the
 * emails and codes it is used for.
 */
export function TextField({ label, value, onChangeText, error, ...input }: TextFieldProps) {
  const { colors, radius, size, text, raised } = useTheme();
  // In a game the box is the pack's focused frame: darker, lit at the edge, with bigger type.
  const game = raised !== null;
  return (
    <View style={styles.field}>
      <ThemedText variant="label" color="textMuted">
        {label}
      </ThemedText>
      <TextInput
        {...input}
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        // The games are night screens, so their keyboard (iOS) and caret are too.
        keyboardAppearance={game ? 'dark' : 'default'}
        selectionColor={game ? colors.primaryText : undefined}
        cursorColor={game ? colors.primaryText : undefined}
        style={[
          game ? text.heading : text.body,
          styles.box,
          {
            // A line height would clip or drop the typed text at large font sizes; the box grows from its padding.
            lineHeight: undefined,
            minHeight: game ? size.buttonHeightLarge : size.touchMin,
            borderRadius: game ? radius.xl : radius.lg,
            borderWidth: game ? 2 : 1,
            backgroundColor: game ? colors.surfaceRaised : colors.surface,
            borderColor: error !== undefined ? colors.wrong : game ? colors.primaryText : colors.border,
            color: colors.text,
          },
        ]}
      />
      {error !== undefined && (
        <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s1 },
  box: { paddingHorizontal: space.s4, paddingVertical: space.s3 },
});
