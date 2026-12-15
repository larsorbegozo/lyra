import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { AccessibilityState } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { homeArt } from './home-art';
import { PressDown } from './press-down';
import { PROFILE_TILE } from './profile-art';
import { duration, invisible, pressedScale, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface SettingRowProps {
  /** The pixel tile at the start of the row (`profileArt`). Decoration only. */
  art?: number;
  title: string;
  /** One line saying what the setting does. */
  note?: string;
  /** What sits at the end of the row: a switch picture, a value. Pass `chevron` for a row that opens something. */
  trailing?: ReactNode;
  chevron?: boolean;
  /** A row that does something when pressed. Without it the row only shows its words and `below`. */
  onPress?: () => void;
  accessibilityRole?: 'button' | 'switch';
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
  /** Controls under the row's line, such as a `SegmentedControl`. They take their own touches. */
  below?: ReactNode;
}

/**
 * A row of a `RowGroup` (design/DESIGN.md §14 Profile): a tile, a title with an optional note, and what is at the end.
 * At least `listRowMin` tall. A hairline above it separates it from the row before; the group hides the first one.
 */
export function SettingRow({
  art,
  title,
  note,
  trailing,
  chevron = false,
  onPress,
  accessibilityRole = 'button',
  accessibilityLabel,
  accessibilityState,
  below,
}: SettingRowProps) {
  const { colors, radius, size } = useTheme();
  const reduceMotion = useReducedMotion();
  const line = (pressed: boolean) => (
    <>
      {/* No `accessibilityLabel`: a screen reader skips it and reads the row's words. */}
      {art !== undefined && (
        <Animated.View
          style={{
            // The tile sinks a little further than its row.
            transform: [{ scale: pressed && !reduceMotion ? pressedScale : 1 }, { translateY: pressed && !reduceMotion ? 2 : 0 }],
            transitionProperty: 'transform',
            transitionDuration: duration.instant,
          }}
        >
          <Image source={art} style={styles.art} />
        </Animated.View>
      )}
      <View style={styles.text}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        {note !== undefined && (
          <ThemedText variant="label" color="textMuted">
            {note}
          </ThemedText>
        )}
      </View>
      {trailing}
      {chevron && <Image source={homeArt.wordsChevron.source} style={homeArt.wordsChevron} />}
    </>
  );
  return (
    <View style={[styles.row, { borderTopColor: colors.border }]}>
      {onPress === undefined ? (
        <View style={[styles.line, { minHeight: size.listRowMin }]}>{line(false)}</View>
      ) : (
        <PressDown
          large
          onPress={onPress}
          accessibilityRole={accessibilityRole}
          accessibilityLabel={accessibilityLabel ?? (note === undefined ? title : `${title}. ${note}`)}
          accessibilityState={accessibilityState}
          surfaceStyle={(pressed) => [
            styles.line,
            { minHeight: size.listRowMin, borderRadius: radius.xl, backgroundColor: pressed ? colors.primarySoft : invisible(colors.primarySoft) },
          ]}
        >
          {line}
        </PressDown>
      )}
      {below !== undefined && <View style={styles.below}>{below}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { width: PROFILE_TILE, height: PROFILE_TILE },
  row: { borderTopWidth: StyleSheet.hairlineWidth },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4, paddingVertical: space.s2 },
  text: { flex: 1 },
  below: { gap: space.s2, paddingHorizontal: space.s4, paddingBottom: space.s3 },
});
