import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Constellation } from '@/ui/constellation';
import { PressDown } from '@/ui/press-down';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadPartsSky } from './load-parts-sky';
import { partLabel, partTitle } from './part-label';
import { litStars } from './parts-sky';

/** Home's card is wide and short, so the Aprender card stays near the top (design/DESIGN.md §14). */
const HOME_ASPECT = 2.2;

/**
 * Home's constellation (design/DESIGN.md §9, §14): the part being studied, small. Pressing it opens the language sky.
 * While it loads, or when no part is open, nothing shows: no empty placeholder.
 */
export function SkyCard() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  // Read again each time Home comes into focus, so a finished session shows at once.
  const load = useCallback(() => loadPartsSky(db, new Date()), [db]);
  const loaded = useFocusLoad(load, 'The part being studied');
  if (loaded.status !== 'ready') return null;
  const { parts, current } = loaded.data;
  const part = parts[current];
  if (part === undefined) return null;
  const label = partLabel(t, part);

  return (
    <PressDown
      onPress={() => router.push('/sky')}
      accessibilityRole="button"
      accessibilityLabel={t('sky.open', { label })}
      surfaceStyle={() => styles.card}
    >
      <Constellation stars={part.stars} lines={part.lines} accessibilityLabel={label} aspectRatio={HOME_ASPECT} />
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <ThemedText variant="caption" color="textMuted">
          {t('sky.progress', { title: partTitle(t, part), count: litStars(part), total: part.entries.length })}
        </ThemedText>
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({ card: { gap: space.s2 } });
