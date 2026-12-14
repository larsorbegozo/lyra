import { Image, StyleSheet, TextInput, View } from 'react-native';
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
  /**
   * A pixel icon inside the box, at its start: the sign-in's field. The label then shows inside the box until something
   * is typed, and the box is shorter, with a quieter edge.
   */
  icon?: { source: number; width: number; height: number };
}

/**
 * A one-line box to type into, with its label above and an error under it (design/DESIGN.md §11): `surface`, 1dp
 * `border`, `radiusLg`, at least 48dp tall, `body` type. No auto-correct and no auto-capitals, which is right for the
 * emails and codes it is used for.
 */
export function TextField({ label, value, onChangeText, error, icon, ...input }: TextFieldProps) {
  const { colors, radius, size, text, raised } = useTheme();
  // In the raised looks (games, welcome, sign-in) the box is a focused frame: darker, lit at the edge, bigger type.
  const game = raised !== null;
  return (
    <View style={styles.field}>
      {icon === undefined && (
        <ThemedText variant="label" color="textMuted">
          {label}
        </ThemedText>
      )}
      <View>
        <TextInput
          {...input}
          value={value}
          onChangeText={onChangeText}
          accessibilityLabel={label}
          placeholder={icon === undefined ? undefined : label}
          placeholderTextColor={colors.textMuted}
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
            icon !== undefined && { paddingStart: space.s4 + icon.width + space.s3 },
            {
              // A line height would clip or drop the typed text at large font sizes; the box grows from its padding.
              lineHeight: undefined,
              minHeight: icon !== undefined ? size.signInField : game ? size.buttonHeightLarge : size.touchMin,
              borderRadius: game ? radius.xl : radius.lg,
              borderWidth: game ? 2 : 1,
              backgroundColor: game ? colors.surfaceRaised : colors.surface,
              borderColor: error !== undefined ? colors.wrong : game && icon === undefined ? colors.primaryText : colors.border,
              color: colors.text,
            },
          ]}
        />
        {icon !== undefined && (
          <View style={styles.icon} pointerEvents="none">
            <Image source={icon.source} style={{ width: icon.width, height: icon.height }} />
          </View>
        )}
      </View>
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
  icon: { position: 'absolute', top: 0, bottom: 0, start: space.s4, justifyContent: 'center' },
});
