// What a group's screen slides in with before the group is read (design/DESIGN.md §6): the tile that opens it sends its
// looks along in the route, and this reads them back and draws them.

import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { screenGutter, space } from '@/ui/theme';

import { GroupSilhouettes } from './group-silhouettes';
import { EmptyPartHeader } from './part-header';
import type { GroupFace } from './part-header';

export type Opening = GroupFace & { parts: number };

/** The route parameters that carry a group's looks. Route parameters are text, so empty stands for none. */
export const openingParams = ({ title, color, icon, started, parts }: Opening) => ({
  title,
  color: color ?? '',
  icon: icon ?? '',
  started: started ? '1' : '',
  parts: String(parts),
});

/** The looks this screen was opened with, or null when whoever opened it sent none. */
export function useOpening(): Opening | null {
  const { title, color, icon, started, parts } = useLocalSearchParams<Partial<ReturnType<typeof openingParams>>>();
  if (!title) return null;
  return { title, color: color || null, icon: icon || null, started: started === '1', parts: Number(parts) || 0 };
}

export function GroupOpening({ opening }: { opening: Opening }) {
  return (
    <View style={styles.opening}>
      <EmptyPartHeader face={opening} />
      <GroupSilhouettes parts={opening.parts} />
    </View>
  );
}

const styles = StyleSheet.create({
  // What does not fit runs past the bottom edge.
  opening: { flex: 1, overflow: 'hidden', gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
