import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Icon } from './icon';
import type { IconName } from './icon';
import { PressDown } from './press-down';
import { duration, invisible, space, tileFontScaleCaps, useTheme } from './theme';
import type { Theme } from './theme';
import { ThemedText } from './themed-text';

export type AnswerTileState = 'idle' | 'selected' | 'correct' | 'wrong' | 'disabled';

interface AnswerTileProps {
  text: string;
  state: AnswerTileState;
  onPress: () => void;
}

/**
 * The steps the text goes down while it does not fit (design/DESIGN.md §3): smaller styles first, then the smallest one
 * following the system font size less and less. It still wraps at the last step. A cap the system size does not reach
 * would change nothing, and an unchanged text is not laid out again, so it is not a step.
 */
const fitSteps = (fontScale: number) => [
  { variant: 'bodyStrong' as const },
  { variant: 'body' as const },
  { variant: 'label' as const },
  ...tileFontScaleCaps
    .filter((cap) => cap < fontScale)
    .map((cap) => ({ variant: 'label' as const, maxFontSizeMultiplier: cap })),
];
/** More lines than this do not fit. */
const MAX_LINES = 3;
/** A line may end or start here without splitting a word. Chinese and Japanese break between any two characters. */
const BREAKABLE = /[\s/\-()\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/;

/** Whether the layout split a word across two lines, which happens when a word is wider than the tile. */
const splitsAWord = (lines: readonly { text: string }[]): boolean =>
  lines.slice(1).some((next, index) => {
    const end = lines[index].text.slice(-1);
    const start = next.text.slice(0, 1);
    return end !== '' && start !== '' && !BREAKABLE.test(end) && !BREAKABLE.test(start);
  });
const DIMMED_CONTENT_OPACITY = 0.5;

interface Look {
  background: string;
  borderColor: string;
  borderWidth: number;
  icon: { name: IconName; color: string } | null;
  /** What a screen reader says: the result is spoken, not only shown in color. */
  announce: ((text: string) => string) | null;
}

function lookFor(state: AnswerTileState, { colors, scheme }: Theme, t: TFunction): Look {
  // In dark mode surfaces separate by a 1dp border instead of a shadow (design/DESIGN.md §4).
  const resting: Look = {
    background: colors.surface,
    borderColor: scheme === 'dark' ? colors.border : invisible(colors.primary),
    borderWidth: 1,
    icon: null,
    announce: null,
  };
  const looks: Record<AnswerTileState, Look> = {
    idle: resting,
    disabled: resting,
    selected: { ...resting, background: colors.primarySoft, borderColor: colors.primary, borderWidth: 2 },
    correct: {
      background: colors.correctSoft,
      borderColor: colors.correct,
      borderWidth: 2,
      icon: { name: 'check', color: colors.correct },
      announce: (text) => t('answer.correct', { text }),
    },
    wrong: {
      background: colors.wrongSoft,
      borderColor: colors.wrong,
      borderWidth: 2,
      icon: { name: 'close', color: colors.wrong },
      announce: (text) => t('answer.wrong', { text }),
    },
  };
  return looks[state];
}

/**
 * A tappable answer in a game (design/DESIGN.md §11). State is shown by color, border and icon, never color alone.
 * Its size never changes with its state, so answering never moves the tiles around it.
 */
export function AnswerTile({ text, state, onPress }: AnswerTileProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const look = lookFor(state, theme, t);
  const disabled = state === 'disabled';
  const steps = fitSteps(useWindowDimensions().fontScale);
  // How far down the steps the text had to go; a new text starts at the top again.
  const [fit, setFit] = useState({ text, step: 0 });
  const step = fit.text === text ? Math.min(fit.step, steps.length - 1) : 0;
  // Padding shrinks as the border grows, so the text does not move when the state changes. The sides are narrow: two
  // tiles share a row in Word Match, and every dp counts for a long word.
  const padding = { paddingHorizontal: space.s2 - look.borderWidth, paddingVertical: space.s3 - look.borderWidth };
  const iconSlot = { width: theme.size.iconSm };

  return (
    <PressDown
      style={styles.fill}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={look.announce?.(text) ?? text}
      accessibilityState={{ selected: state === 'selected', disabled }}
      surfaceStyle={(pressed) => [
        styles.surface,
        padding,
        // Pressed drops one level; a tile that can no longer be answered rests flat.
        disabled || pressed ? theme.elevation[0] : theme.elevation[1],
        {
          minHeight: theme.size.answerTileMinHeight,
          borderRadius: theme.radius.lg,
          backgroundColor: look.background,
          borderColor: look.borderColor,
          borderWidth: look.borderWidth,
        },
      ]}
    >
      <View style={[styles.content, disabled && styles.dimmed]}>
        {/* The icon has a slot on each side in every state, so the text keeps the same width (and line count) when a
            check or X appears, and stays centered. Without it a long answer wrapped and grew taller on answering. */}
        <View style={iconSlot} />
        <ThemedText
          {...steps[step]}
          style={styles.text}
          onTextLayout={(event) => {
            const { lines } = event.nativeEvent;
            const tooBig = lines.length > MAX_LINES || splitsAWord(lines);
            if (tooBig && step < steps.length - 1) setFit({ text, step: step + 1 });
          }}
        >
          {text}
        </ThemedText>
        <View testID="answer-tile-icon-slot" style={iconSlot}>
          {look.icon !== null && (
            // A fade, not a pop: allowed with reduce motion too (design/DESIGN.md §6).
            <Animated.View key={look.icon.name} entering={FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never)}>
              <Icon name={look.icon.name} color={look.icon.color} size={theme.size.iconSm} />
            </Animated.View>
          )}
        </View>
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  // A tile fills the height its parent gives it, so tiles side by side in a row are always the same height.
  fill: { flexGrow: 1 },
  surface: { flexGrow: 1, justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  dimmed: { opacity: DIMMED_CONTENT_OPACITY },
  text: { flex: 1, textAlign: 'center' },
});
