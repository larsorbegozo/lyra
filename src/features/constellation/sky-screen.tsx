import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Constellation } from '@/ui/constellation';
import { IconButton } from '@/ui/icon-button';
import { NightScreen } from '@/ui/night-screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SwipePager } from '@/ui/swipe-pager';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { WordRow } from '../vocabulary/word-row';
import { skyLabel } from './sky-label';
import { useSky } from './use-sky';

/**
 * The constellation of one chapter (design/DESIGN.md §9, §14): its stars, the chapter's words under it (the same list a
 * screen reader can walk, since the stars themselves cannot be focused) and arrows, or a slide, to the other chapters.
 * It opens on the chapter the learner is working on. Tapping a star, or a word, opens that word. A night screen (§2).
 */
export function SkyScreen() {
  return (
    <NightScreen seed="sky">
      <SkyContent />
    </NightScreen>
  );
}

/** The sky screen's content, inside the night screen so it reads the night palette. */
function SkyContent() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const loaded = useSky(db);
  const [chosen, setChosen] = useState<number | null>(null);

  const sky = loaded.status === 'ready' ? loaded.data : null;
  const index = sky === null ? 0 : (chosen ?? sky.current);
  const chapter = sky?.chapters[index];
  const total = sky?.chapters.length ?? 0;
  const goTo = (next: number) => setChosen(Math.min(Math.max(next, 0), total - 1));
  const openWord = (id: string) => router.push({ pathname: '/words/[id]', params: { id } });
  const group = chapter?.group;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader title={t('sky.title')} closeLabel={t('sky.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('sky.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('sky.failed')}</ThemedText>}
        {sky !== null && chapter === undefined && <ThemedText variant="body">{t('sky.empty')}</ThemedText>}
        {chapter !== undefined && (
          <>
            <View style={styles.pager}>
              <IconButton icon="chevronLeft" accessibilityLabel={t('sky.previous')} onPress={() => goTo(index - 1)} />
              <View style={styles.chapterName}>
                <ThemedText variant="heading" style={styles.centered}>
                  {chapter.title}
                </ThemedText>
                <ThemedText variant="caption" color="textMuted" style={styles.centered}>
                  {t('sky.chapter', { current: index + 1, total })}
                </ThemedText>
              </View>
              <IconButton icon="chevronRight" accessibilityLabel={t('sky.next')} onPress={() => goTo(index + 1)} />
            </View>
            <SwipePager testID="sky-chapters" page={index} count={total} onPageChange={goTo}>
              <Constellation
                stars={chapter.stars}
                lines={chapter.lines}
                onStarPress={openWord}
                accessibilityLabel={skyLabel(t, chapter)}
              />
            </SwipePager>
            {/* The way to a group's screen until the language sky replaces this one (design/DESIGN.md §9). */}
            {group && (
              <Button
                variant="secondary"
                label={t('sky.openGroup', { title: group.title })}
                onPress={() => router.push({ pathname: '/group', params: { id: group.id } })}
              />
            )}
            <View style={styles.words}>
              {/* Keyed by place, not by word: changing chapter then updates the same rows instead of mounting new ones
                  (each with its own icon canvas), which halved the time a chapter takes to appear. A row keeps no state
                  of its own, so nothing carries over from the word that was in its place. */}
              {chapter.entries.map((entry, place) => (
                <WordRow key={place} entry={entry} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  pager: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  chapterName: { flex: 1 },
  centered: { textAlign: 'center' },
  words: { gap: space.s2 },
});
