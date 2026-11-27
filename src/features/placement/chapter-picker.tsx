import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { loadSky } from '@/features/constellation/load-sky';
import { litCount } from '@/features/constellation/sky';
import { useDatabase } from '@/features/startup/database-provider';
import { ChoiceList } from '@/ui/choice-list';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadPlacementPack, loadStartPoint, recordPlacement } from './start-point';

interface ChapterPickerProps {
  /** Leaves without changing anything. */
  onBack: () => void;
  /** Called once the chosen chapter is the start point. */
  onChosen: () => void;
}

/** The pack's chapters in teaching order, each with how many of its words are lit; tapping one makes it the start. */
export function ChapterPicker({ onBack, onChosen }: ChapterPickerProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    const [sky, start] = await Promise.all([loadSky(db), loadStartPoint(db)]);
    return { chapters: sky.chapters, start };
  }, [db]);
  const loaded = useFocusLoad(load, 'The chapters');

  const choose = (chapterId: string) => {
    loadPlacementPack(db)
      .then((pack) => recordPlacement(db, pack, chapterId, 'manual', new Date()))
      .then(onChosen, (error: unknown) => {
        console.error('The start chapter could not be saved.', error);
        setFailed(true);
      });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('level.choose')} closeLabel={t('level.back')} onClose={onBack} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        <ThemedText variant="body" color="textMuted">
          {t('level.note')}
        </ThemedText>
        {(failed || loaded.status === 'failed') && <ThemedText variant="body">{t('level.failed')}</ThemedText>}
        {loaded.status === 'ready' && (
          <ChoiceList
            accessibilityLabel={t('level.choose')}
            value={loaded.data.start?.chapterId ?? null}
            onChange={choose}
            options={loaded.data.chapters.map((chapter, index) => ({
              value: chapter.id,
              label: chapter.title,
              description: t('level.chapterLit', {
                current: index + 1,
                count: litCount(chapter),
                total: chapter.entries.length,
              }),
            }))}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
});
