import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDatabase } from '@/features/startup/database-provider';
import { requestSync } from '@/features/sync/syncer';
import { Button } from '@/ui/button';
import { Constellation } from '@/ui/constellation';
import { IconButton } from '@/ui/icon-button';
import { NightScreen } from '@/ui/night-screen';
import { ProgressBar } from '@/ui/progress-bar';
import { ScreenHeader } from '@/ui/screen-header';
import { SwipePager } from '@/ui/swipe-pager';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useReloadableFocusLoad } from '../data-loading/use-focus-load';
import { WordRow } from '../vocabulary/word-row';
import { loadGroup } from './load-group';
import type { Group, GroupPart } from './load-group';
import { openChosenPart } from './open-chosen-part';

/**
 * Inside a group (design/DESIGN.md §9): one part at a time as stars, changed with arrows or by sliding them, the way to the next key
 * under them and, for an open part, its words (the list a screen reader walks, since stars cannot be focused). A closed
 * part shows faint dots and names nothing. It opens on the part being studied. A night screen (§2).
 */
export function GroupScreen() {
  return (
    <NightScreen seed="group">
      <GroupContent />
    </NightScreen>
  );
}

function GroupContent() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  // `part` is a part to show first: one just opened from the key list, or the one closest to a key (Home).
  const { id, part: shownFirst } = useLocalSearchParams<{ id: string; part?: string }>();
  const [chosen, setChosen] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => loadGroup(db, id, new Date()), [db, id]);
  const [loaded, reload] = useReloadableFocusLoad(load, 'The group');
  const group = loaded.status === 'ready' ? loaded.data : null;

  const open = async (from: Group, { index, source }: NonNullable<Group['openable']>) => {
    setFailed(false);
    try {
      const partId = from.parts[index]?.id;
      if (partId === undefined) return;
      const part = { packId: from.packId, packVersion: from.packVersion, partId, source };
      const done = await openChosenPart(db, part, new Date());
      await reload();
      if (!done) return;
      setChosen(index);
      requestSync();
    } catch (error) {
      console.error('A part could not be opened.', error);
      setFailed(true);
    }
  };

  const opened = group?.parts.findIndex((candidate) => candidate.id === shownFirst) ?? -1;
  const index = chosen ?? (opened >= 0 ? opened : (group?.studying ?? 0));
  const part = group?.parts[index];
  const openable = group?.openable ?? null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader title={group?.title} closeLabel={t('group.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('group.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('group.failed')}</ThemedText>}
        {loaded.status === 'ready' && part === undefined && <ThemedText variant="body">{t('group.missing')}</ThemedText>}
        {group !== null && part !== undefined && (
          <>
            <View style={styles.pager}>
              <IconButton
                icon="chevronLeft"
                accessibilityLabel={t('group.previous')}
                disabled={index === 0}
                onPress={() => setChosen(index - 1)}
              />
              <ThemedText variant="heading" style={styles.partName}>
                {t('group.part', { current: index + 1, total: group.parts.length })}
              </ThemedText>
              <IconButton
                icon="chevronRight"
                accessibilityLabel={t('group.next')}
                disabled={index === group.parts.length - 1}
                onPress={() => setChosen(index + 1)}
              />
            </View>
            <SwipePager testID="group-parts" page={index} count={group.parts.length} onPageChange={setChosen}>
              <PartSky title={group.title} number={index + 1} part={part} />
            </SwipePager>
            <KeyProgress part={part} />
            {openable !== null && (
              <Button
                variant="primary"
                label={t(openable.source === 'key' ? 'group.openPart' : 'group.openPartFree', {
                  part: openable.index + 1,
                })}
                onPress={() => void open(group, openable)}
              />
            )}
            {failed && <ThemedText variant="body">{t('group.openFailed')}</ThemedText>}
            {/* The whole group's taught words, not only this part's (design/DESIGN.md §9, "Repasar este grupo"). */}
            {group.parts.some((candidate) => candidate.lit > 0) && (
              <Button
                variant="secondary"
                label={t('group.repaso')}
                onPress={() => router.push({ pathname: '/repaso', params: { group: id } })}
              />
            )}
            <View style={styles.words}>
              {/* Keyed by place, as on the sky screen: another part then updates the rows instead of mounting new ones. */}
              {part.entries.map((entry, place) => (
                <WordRow key={place} entry={entry} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function PartSky({ title, number, part }: { title: string; number: number; part: GroupPart }) {
  const { t } = useTranslation();
  if (!part.open) {
    return (
      <Constellation
        faint
        stars={part.stars}
        lines={part.lines}
        accessibilityLabel={t('group.closedLabel', { title, current: number })}
      />
    );
  }
  return (
    <Constellation
      stars={part.stars}
      lines={part.lines}
      onStarPress={(wordId) => router.push({ pathname: '/words/[id]', params: { id: wordId } })}
      accessibilityLabel={t('group.label', { title, current: number, count: part.lit, total: part.stars.length })}
    />
  );
}

/** Under the stars: how near the part is to its key, or why there is nothing to count. */
function KeyProgress({ part }: { part: GroupPart }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  if (part.toKey === null) {
    if (part.open && !part.finished) return null;
    return (
      <ThemedText variant="body" color="textMuted" style={styles.centered}>
        {part.open ? t('group.finished') : t('group.closed')}
      </ThemedText>
    );
  }
  const { done, needed: total } = part.toKey;
  return (
    // On a surface, because a bar's track cannot be told from the night sky itself.
    <View style={[styles.key, { backgroundColor: colors.surface, borderRadius: radius.md }]}>
      <View style={styles.bar}>
        <ProgressBar progress={done / total} tone="primary" accessibilityLabel={t('group.keyProgress', { done, total })} />
      </View>
      <ThemedText variant="caption" color="textMuted" style={styles.centered}>
        {t('group.remaining', { count: total - done })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  pager: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  partName: { flex: 1, textAlign: 'center' },
  key: { gap: space.s2, padding: space.s4 },
  bar: { flexDirection: 'row' },
  centered: { textAlign: 'center' },
  words: { gap: space.s2 },
});
