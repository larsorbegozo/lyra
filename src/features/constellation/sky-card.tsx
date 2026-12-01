import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { PressDown } from '@/ui/press-down';
import { StripConstellation } from '@/ui/strip-constellation';
import { space } from '@/ui/theme';

import { loadPartsSky } from './load-parts-sky';
import { partLabel } from './part-label';
import { PartChip } from './part-chip';
import type { PartsSky } from './parts-sky';

/** What Home's constellation shows, read again each time Home comes into focus, so a finished session shows at once. */
export function useSkyCard(db: SqlDatabase): Loaded<PartsSky> {
  const load = useCallback(() => loadPartsSky(db, new Date()), [db]);
  return useFocusLoad(load, 'The part being studied');
}

/**
 * Home's constellation (design/DESIGN.md §14, Home): which part is being studied, as a chip, and the part as a strip of
 * small constellations. Pressing it opens the group on that part. While it loads, or when no part is open, nothing shows:
 * no empty placeholder.
 */
export function SkyCard({ loaded }: { loaded: Loaded<PartsSky> }) {
  const { t } = useTranslation();
  if (loaded.status !== 'ready') return null;
  const { parts, current } = loaded.data;
  const part = parts[current];
  if (part === undefined) return null;
  const label = partLabel(t, part);

  return (
    <PressDown
      onPress={() => router.push({ pathname: '/group', params: { id: part.groupId, part: part.id } })}
      accessibilityRole="button"
      accessibilityLabel={t('home.skyOpen', { label })}
      surfaceStyle={() => styles.card}
    >
      <PartChip part={part} />
      <StripConstellation stars={part.stars} lines={part.lines} accessibilityLabel={label} />
    </PressDown>
  );
}

const styles = StyleSheet.create({ card: { gap: space.s2 } });
