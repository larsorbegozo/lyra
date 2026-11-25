import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { radius, size, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface CodeFieldProps {
  /** Shown above the boxes, and what a screen reader calls the field. */
  label: string;
  /** The digits typed so far, never more than `length`. */
  value: string;
  onChangeText: (digits: string) => void;
  /** How many boxes, and so how many digits the code has. */
  length: number;
  /** What went wrong with the code, said in words under the boxes with a `wrong` border (never color alone). */
  error?: string;
  autoFocus?: boolean;
}

/**
 * A code typed into one box per digit (design/DESIGN.md §11). One real, invisible input lies over the boxes, so the
 * keyboard, pasting, the phone's code suggestion and a screen reader all work as for any text field; the boxes only draw
 * what it holds. The box waiting for the next digit has a `primary` border.
 */
export function CodeField({ label, value, onChangeText, length, error, autoFocus }: CodeFieldProps) {
  const { colors } = useTheme();
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(autoFocus === true);
  const next = Math.min(value.length, length - 1);

  return (
    <View style={styles.field}>
      <ThemedText variant="label" color="textMuted">
        {label}
      </ThemedText>
      {/* iOS ignores touches on a view this transparent, so the boxes focus the input themselves. */}
      <Pressable accessible={false} onPress={() => input.current?.focus()} style={styles.row}>
        {Array.from({ length }, (_, index) => (
          <View
            key={index}
            // The input below speaks for all of them.
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={[
              styles.box,
              {
                backgroundColor: colors.surface,
                borderColor:
                  error !== undefined ? colors.wrong : focused && index === next ? colors.primary : colors.border,
              },
            ]}
          >
            <ThemedText variant="title">{value[index] ?? ''}</ThemedText>
          </View>
        ))}
        <TextInput
          ref={input}
          value={value}
          onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          inputMode="numeric"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={length}
          caretHidden
          autoFocus={autoFocus}
          style={styles.input}
        />
      </Pressable>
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
  row: { flexDirection: 'row', gap: space.s2 },
  box: {
    flex: 1,
    minHeight: size.buttonHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: radius.md,
  },
  // Over the boxes, so a tap anywhere on them focuses it. Hidden, but still the field the keyboard types into.
  input: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0 },
});
