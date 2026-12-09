import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { AccessibilityState } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon';
import { IconTile } from './icon-tile';
import { PressDown } from './press-down';
import { invisible, space, useTheme } from './theme';
import type { CategoryColorKey } from './theme';
import { ThemedText } from './themed-text';

interface SettingRowProps {
  icon: IconName;
  /** The tile's category tone. Decoration only. */
  tone: CategoryColorKey;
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
  icon,
  tone,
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
  const line = (
    <>
      <IconTile icon={icon} tone={tone} />
      <View style={styles.text}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        {note !== undefined && (
          <ThemedText variant="caption" color="textMuted">
            {note}
          </ThemedText>
        )}
      </View>
      {trailing}
      {chevron && <Icon name="chevronRight" color={colors.textMuted} />}
    </>
  );
  return (
    <View style={[styles.row, { borderTopColor: colors.border }]}>
      {onPress === undefined ? (
        <View style={[styles.line, { minHeight: size.listRowMin }]}>{line}</View>
      ) : (
        <PressDown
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
  row: { borderTopWidth: StyleSheet.hairlineWidth },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4, paddingVertical: space.s2 },
  text: { flex: 1 },
  below: { gap: space.s2, paddingHorizontal: space.s4, paddingBottom: space.s3 },
});
