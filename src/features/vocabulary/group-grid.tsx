import type { Ref } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';

import { screenGutter, space, stackedFontScale } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { GroupTileCard } from './group-tile';
import type { GroupTile } from './palabras';

/**
 * The tiles of Palabras in two columns, one at large system fonts: the groups started, then the rest. A section with no
 * group is left out.
 */
export function GroupGrid({
  tiles,
  bottomClearance,
  ref,
}: {
  tiles: readonly GroupTile[];
  bottomClearance: number;
  ref: Ref<ScrollViewInstance>;
}) {
  const { t } = useTranslation();
  const oneColumn = useWindowDimensions().fontScale >= stackedFontScale;
  const sections = [
    { title: t('words.studying'), tiles: tiles.filter((tile) => tile.started) },
    { title: t('words.toOpen'), tiles: tiles.filter((tile) => !tile.started) },
  ];

  return (
    <ScrollView
      ref={ref}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.grid, { paddingBottom: bottomClearance }]}
    >
      {sections
        .filter((section) => section.tiles.length > 0)
        .map((section) => (
          <View key={section.title} style={styles.section}>
            <ThemedText variant="label" color="textMuted" accessibilityRole="header">
              {section.title}
            </ThemedText>
            <View style={styles.tiles}>
              {section.tiles.map((tile) => (
                <View key={tile.id} style={oneColumn ? styles.wholeRow : styles.halfRow}>
                  <GroupTileCard tile={tile} square={!oneColumn} />
                </View>
              ))}
            </View>
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.s5, paddingHorizontal: screenGutter },
  section: { gap: space.s3 },
  // Half the gap on each side of a tile, taken back at the edges, so two halves and their gap fill the row exactly.
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.s1, rowGap: space.s2 },
  halfRow: { width: '50%', paddingHorizontal: space.s1 },
  wholeRow: { width: '100%', paddingHorizontal: space.s1 },
});
