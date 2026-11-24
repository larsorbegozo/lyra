import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { duration, space, useTheme } from './theme';
import type { Theme } from './theme';
import { ThemedText } from './themed-text';

export type AnswerTileState = 'idle' | 'selected' | 'correct' | 'wrong' | 'disabled';

interface AnswerTileProps {
  text: string;
  state: AnswerTileState;
  onPress: () => void;
}

/** Lines of `bodyStrong` before the text steps down to `body` (design/DESIGN.md §3). It still wraps after that. */
const MAX_STRONG_LINES = 3;
const DIMMED_CONTENT_OPACITY = 0.5;

interface Look {
  background: string;
  borderColor: string;
  borderWidth: number;
  elevated: boolean;
  icon: { name: IconName; color: string } | null;
  dimmed: boolean;
}

function lookFor(state: AnswerTileState, { colors, scheme }: Theme): Look {
  // In dark mode surfaces separate by a 1dp border instead of a shadow (design/DESIGN.md §4).
  const restingBorder = scheme === 'dark' ? colors.border : 'transparent';
  const looks: Record<AnswerTileState, Look> = {
    idle: { background: colors.surface, borderColor: restingBorder, borderWidth: 1, elevated: true, icon: null, dimmed: false },
    selected: { background: colors.primarySoft, borderColor: colors.primary, borderWidth: 2, elevated: true, icon: null, dimmed: false },
    correct: {
      background: colors.correctSoft,
      borderColor: colors.correct,
      borderWidth: 2,
      elevated: true,
      icon: { name: 'check', color: colors.correct },
      dimmed: false,
    },
    wrong: {
      background: colors.wrongSoft,
      borderColor: colors.wrong,
      borderWidth: 2,
      elevated: true,
      icon: { name: 'close', color: colors.wrong },
      dimmed: false,
    },
    disabled: { background: colors.surface, borderColor: restingBorder, borderWidth: 1, elevated: false, icon: null, dimmed: true },
  };
  return looks[state];
}

/** A tappable answer in a game (design/DESIGN.md §11). State is shown by color, border and icon, never color alone. */
export function AnswerTile({ text, state, onPress }: AnswerTileProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const look = lookFor(state, theme);
  // The text that measured longer than MAX_STRONG_LINES; a new text starts in `bodyStrong` again.
  const [tooLongFor, setTooLongFor] = useState<string | null>(null);
  const label = state === 'correct' ? t('answer.correct', { text }) : state === 'wrong' ? t('answer.wrong', { text }) : text;
  // Padding shrinks as the border grows, so the text does not move when the state changes.
  const padding = { paddingHorizontal: space.s4 - look.borderWidth, paddingVertical: space.s3 - look.borderWidth };

  return (
    <PressDown
      onPress={onPress}
      disabled={state === 'disabled'}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: state === 'selected', disabled: state === 'disabled' }}
      surfaceStyle={(pressed) => [
        styles.surface,
        padding,
        look.elevated && !pressed ? theme.elevation[1] : theme.elevation[0],
        {
          minHeight: theme.size.answerTileMinHeight,
          borderRadius: theme.radius.lg,
          backgroundColor: look.background,
          borderColor: look.borderColor,
          borderWidth: look.borderWidth,
        },
      ]}
    >
      <View style={[styles.content, look.dimmed && styles.dimmed]}>
        <ThemedText
          variant={tooLongFor === text ? 'body' : 'bodyStrong'}
          style={styles.text}
          onTextLayout={(event) => {
            if (tooLongFor !== text && event.nativeEvent.lines.length > MAX_STRONG_LINES) setTooLongFor(text);
          }}
        >
          {text}
        </ThemedText>
        {look.icon !== null && (
          // A fade, not a pop: allowed with reduce motion too (design/DESIGN.md §6).
          <Animated.View key={look.icon.name} entering={FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never)}>
            <Icon name={look.icon.name} color={look.icon.color} size={theme.size.iconSm} />
          </Animated.View>
        )}
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  surface: { justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s2 },
  dimmed: { opacity: DIMMED_CONTENT_OPACITY },
  text: { textAlign: 'center', flexShrink: 1 },
});
