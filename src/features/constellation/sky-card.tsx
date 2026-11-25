import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useDatabase } from '@/features/startup/database-provider';
import { Constellation } from '@/ui/constellation';
import { PressDown } from '@/ui/press-down';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { litCount } from './sky';
import { skyLabel } from './sky-label';
import { useSky } from './use-sky';

/** Home's card is wide and short, so the Aprender card stays near the top (design/DESIGN.md §14). */
const HOME_ASPECT = 2.2;

/**
 * Home's constellation (design/DESIGN.md §9, §14): the chapter the learner is working on, small. Pressing it opens the
 * whole sky. While it loads, or when no words are installed, nothing shows: no empty placeholder.
 */
export function SkyCard() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const loaded = useSky(db);
  if (loaded.status !== 'ready') return null;
  const { chapters, current } = loaded.data;
  const chapter = chapters[current];
  if (chapter === undefined) return null;

  return (
    <PressDown
      onPress={() => router.push('/sky')}
      accessibilityRole="button"
      accessibilityLabel={t('sky.open', { label: skyLabel(t, chapter) })}
      surfaceStyle={() => styles.card}
    >
      <Constellation
        stars={chapter.stars}
        lines={chapter.lines}
        accessibilityLabel={skyLabel(t, chapter)}
        aspectRatio={HOME_ASPECT}
      />
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <ThemedText variant="caption" color="textMuted">
          {t('sky.progress', { title: chapter.title, count: litCount(chapter), total: chapter.entries.length })}
        </ThemedText>
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({ card: { gap: space.s2 } });
