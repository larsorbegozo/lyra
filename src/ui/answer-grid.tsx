import type { ReactElement } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { space, stackedFontScale } from './theme';

const COLUMNS = 2;

/**
 * Lays answer tiles out as a grid of two columns, or one under the other with large text, where half the screen would
 * split words (design/DESIGN.md §14).
 */
export function AnswerGrid({ children }: { children: readonly ReactElement[] }) {
  const columns = useWindowDimensions().fontScale >= stackedFontScale ? 1 : COLUMNS;
  const rows = Array.from({ length: Math.ceil(children.length / columns) }, (_, row) =>
    children.slice(row * columns, (row + 1) * columns),
  );

  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row[0].key} testID="answer-row" style={styles.row}>
          {row.map((tile) => (
            <View key={tile.key} style={styles.cell}>
              {tile}
            </View>
          ))}
          {/* An odd last tile keeps its column's width. */}
          {row.length < columns && <View style={styles.cell} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.s3 },
  // A row's tiles share its height, so an answer that wraps never leaves its neighbor shorter.
  row: { flexDirection: 'row', gap: space.s3 },
  cell: { flex: 1 },
});
