import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Achievement } from '@/core/quests';
import { space, stackedFontScale } from '@/ui/theme';

import { Arrive } from '@/ui/arrive';
import { Medal } from './medal';

const ACROSS = 3;

interface MedalGridProps {
  achievements: readonly Achievement[];
  large?: boolean;
  /** Each medal comes in after the one before, counting from this place. */
  arriveFrom?: number;
}

/** Medals three across, one per row at a large font. */
export function MedalGrid({ achievements, large, arriveFrom }: MedalGridProps) {
  const across = useWindowDimensions().fontScale >= stackedFontScale ? 1 : ACROSS;
  const rows = Array.from({ length: Math.ceil(achievements.length / across) }, (_, row) => row * across);
  return (
    <View style={styles.grid}>
      {rows.map((start) => (
        <View key={start} style={styles.row}>
          {Array.from({ length: across }, (_, column) => {
            const achievement = achievements[start + column];
            // An empty place keeps the last row's medals as wide as the others.
            if (!achievement) return <View key={column} style={styles.place} />;
            const medal = <Medal achievement={achievement} large={large} />;
            return (
              <View key={achievement.id} style={styles.place}>
                {arriveFrom === undefined ? medal : <Arrive index={arriveFrom + start + column} fill>{medal}</Arrive>}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.s3 },
  row: { flexDirection: 'row', gap: space.s3 },
  place: { flex: 1 },
});
