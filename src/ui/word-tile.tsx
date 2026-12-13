import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { lookFor } from './answer-tile';
import type { AnswerTileState } from './answer-tile';
import { Icon } from './icon';
import { PressDown } from './press-down';
import { space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface WordTileProps {
  text: string;
  /** The same states as an AnswerTile; `selected` is how a tile the hint locked looks. */
  state: AnswerTileState;
  onPress: () => void;
  /** What a screen reader says, when it is more than the text and the state (which tile, and where). */
  accessibilityLabel?: string;
  /** Placed by the hint and fixed there: a small lock says so. */
  locked?: boolean;
}

/**
 * One word of a sentence being built (design/DESIGN.md §11, §14 Ordena la frase): an AnswerTile's look at word size,
 * sharing its state looks. It is as wide as its word and never truncates it. Its size never changes with its state: the
 * check or X is a small badge on the top-right corner, outside the text.
 */
export function WordTile({ text, state, onPress, accessibilityLabel, locked = false }: WordTileProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const look = lookFor(state, theme, t);
  const disabled = state === 'disabled';
  // Padding shrinks as the border grows, so the text does not move when the state changes.
  const sides = theme.raised === null ? space.s3 : space.s5;
  const padding = { paddingHorizontal: sides - look.borderWidth, paddingVertical: space.s2 - look.borderWidth };
  const badge = look.icon ?? (locked ? { name: 'lock' as const, color: theme.colors.text } : null);

  return (
    <PressDown
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? look.announce?.(text) ?? text}
      accessibilityState={{ selected: state === 'selected', disabled }}
      surfaceStyle={(pressed) => [
        styles.surface,
        padding,
        pressed || disabled ? theme.elevation[0] : theme.elevation[1],
        {
          minHeight: theme.size.touchMin,
          minWidth: theme.size.touchMin,
          borderRadius: theme.raised === null ? theme.radius.md : theme.radius.lg,
          backgroundColor: look.background,
          borderColor: look.borderColor,
          borderWidth: look.borderWidth,
        },
        theme.raised?.[state === 'disabled' ? 'idle' : state],
      ]}
    >
      <ThemedText variant="bodyStrong" style={styles.text}>
        {text}
      </ThemedText>
      {badge !== null && (
        <View style={styles.badge} pointerEvents="none">
          <Icon name={badge.name} color={badge.color} size={theme.size.iconBadge} />
        </View>
      )}
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: { justifyContent: 'center', alignItems: 'center' },
  text: { textAlign: 'center' },
  badge: { position: 'absolute', top: space.s0, right: space.s1 },
});
