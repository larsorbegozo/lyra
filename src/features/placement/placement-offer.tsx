import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { loadPlacement } from '@/data/placement-repository';
import { loadPlacementOfferSeen, loadStartLevel, savePlacementOfferSeen } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listWords } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** Whether the offer below is due, read each time Home comes into focus. */
export function usePlacementOffer(db: SqlDatabase): Loaded<boolean> {
  const load = useCallback(async () => {
    const [level, seen, [word]] = await Promise.all([
      loadStartLevel(db),
      loadPlacementOfferSeen(db),
      listWords(db, 1),
    ]);
    if (level !== 'know-some' || seen || word === undefined) return false;
    return (await loadPlacement(db, word.packId)) === null;
  }, [db]);
  return useFocusLoad(load, 'The placement offer');
}

/**
 * Shown once on Home to a learner who said they know some before the test existed: they have no placement yet. Either
 * button answers it for good.
 */
export function PlacementOffer({ loaded }: { loaded: Loaded<boolean> }) {
  const { t } = useTranslation();
  const { colors, elevation, radius } = useTheme();
  const { db } = useDatabase();
  const [answered, setAnswered] = useState(false);
  if (answered || loaded.status !== 'ready' || !loaded.data) return null;

  const answer = () => {
    setAnswered(true);
    savePlacementOfferSeen(db, new Date()).catch((error: unknown) =>
      console.error('The answer to the placement offer could not be saved.', error),
    );
  };

  return (
    <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      <ThemedText variant="heading">{t('level.offerTitle')}</ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('level.offer')}
      </ThemedText>
      <Button
        variant="secondary"
        label={t('level.offerStart')}
        onPress={() => {
          answer();
          router.push({ pathname: '/level', params: { start: 'test' } });
        }}
      />
      <Button variant="ghost" label={t('level.offerLater')} onPress={answer} />
    </View>
  );
}

const styles = StyleSheet.create({ card: { gap: space.s3, padding: space.s6 } });
