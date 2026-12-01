import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { PartProgress } from '@/core/keys';
import { GroupIcon } from '@/ui/group-icon';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { categoryKeyOf, size as sizes, space, stackedFontScale, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { KeyBar } from './key-bar';

interface KeyTileProps {
  title: string;
  /** What the tile says about the part: "Parte 1", or "Parte 2 · 1 llave". */
  line: string;
  /** The words counted, "9 de 12 palabras", under the bar and apart from the part's number. */
  count?: string;
  /** A last small line, such as how many words are missing. */
  note?: string | null;
  /** Keys of the group's look, as its pack names them. */
  color: string | null;
  icon: string | null;
  /** The way to the key, drawn as a bar; left out for a part that can be opened now. */
  progress?: PartProgress;
  /** A short mark over the title, such as "Recomendado". */
  badge?: string;
  /** Whether it is the chosen one of a choice; undefined for a tile that is not part of one. */
  selected?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

/**
 * A group's tile on the keys screen (design/DESIGN.md §9, "The keys screen"): the look of its tile in Palabras, with the
 * part and, for one on its way to a key, how far it is. In a choice it is a radio, gold-outlined with a check when chosen.
 */
export function KeyTile({
  title,
  line,
  count,
  note,
  color,
  icon,
  progress,
  badge,
  selected,
  accessibilityLabel,
  onPress,
}: KeyTileProps) {
  const { colors, category, radius, size } = useTheme();
  const look = category[categoryKeyOf(color)];
  const chosen = selected === true;
  return (
    <PressDown
      style={styles.slot}
      onPress={onPress}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={selected === undefined ? undefined : { checked: chosen }}
      accessibilityLabel={accessibilityLabel}
      surfaceStyle={() => [
        styles.tile,
        { borderRadius: radius.tile, backgroundColor: look.tile, borderColor: chosen ? colors.star : look.tile },
      ]}
    >
      {/* The tile tones are light in both modes, so what sits on one takes the light palette's ink. */}
      <ThemeProvider scheme="light">
        <TileContent title={title} line={line} count={count} note={note} badge={badge} progress={progress}>
          <View style={styles.top}>
            <GroupIcon name={icon} color={colors.onTile} />
            {chosen && <Icon name="check" color={colors.onTile} size={size.iconSm} />}
          </View>
        </TileContent>
      </ThemeProvider>
    </PressDown>
  );
}

function TileContent({
  title,
  line,
  count,
  note,
  badge,
  progress,
  children,
}: Pick<KeyTileProps, 'title' | 'line' | 'count' | 'note' | 'badge' | 'progress'> & { children: ReactNode }) {
  // The name above and the bar below, so the tiles of a row are the same height however long a name is, and their bars
  // line up.
  return (
    <>
      <View style={styles.text}>
        {children}
        {badge !== undefined && (
          <ThemedText variant="caption" color="onTile">
            {badge}
          </ThemedText>
        )}
        <ThemedText variant="bodyStrong" color="onTile" numberOfLines={2}>
          {title}
        </ThemedText>
        <ThemedText variant="label" color="onTile">
          {line}
        </ThemedText>
      </View>
      <View style={styles.text}>
        {count !== undefined && (
          <ThemedText variant="label" color="onTile">
            {count}
          </ThemedText>
        )}
        {progress !== undefined && <KeyBar progress={progress} />}
        {note != null && (
          <ThemedText variant="caption" color="onTile">
            {note}
          </ThemedText>
        )}
      </View>
    </>
  );
}

/** Tiles in two columns, one at large system fonts so no word is split (the same rule as Palabras). */
export function KeyTileGrid({ tiles }: { tiles: readonly { key: string; tile: ReactNode }[] }) {
  const oneColumn = useWindowDimensions().fontScale >= stackedFontScale;
  return (
    <View style={styles.grid}>
      {tiles.map(({ key, tile }) => (
        <View key={key} style={oneColumn ? styles.whole : styles.half}>
          {tile}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Fills its slot, so two tiles of a row are the same height.
  slot: { flexGrow: 1 },
  tile: { flexGrow: 1, justifyContent: 'space-between', gap: space.s2, padding: space.s3, borderWidth: 2, minHeight: sizes.keyTileMin },
  text: { gap: space.s1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // Half the gap on each side of a tile, taken back at the edges, so two halves and their gap fill the row exactly.
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.s1, rowGap: space.s2 },
  half: { width: '50%', paddingHorizontal: space.s1 },
  whole: { width: '100%', paddingHorizontal: space.s1 },
});
