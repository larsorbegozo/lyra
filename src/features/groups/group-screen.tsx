import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDatabase } from '@/features/startup/database-provider';
import { requestSync } from '@/features/sync/syncer';
import { Arrive, ArrivalWait, useSlidIn } from '@/ui/arrive';
import { Button } from '@/ui/button';
import { FilterChips } from '@/ui/filter-chips';
import { Icon } from '@/ui/icon';
import { ScreenHeader } from '@/ui/screen-header';
import { SwipePager } from '@/ui/swipe-pager';
import { duration, screenGutter, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useReloadableFocusLoad } from '../data-loading/use-focus-load';
import { WordRow } from '../vocabulary/word-row';
import { GroupOpening, useOpening } from './group-opening';
import { loadGroup } from './load-group';
import type { Group } from './load-group';
import { openChosenPart } from './open-chosen-part';
import { PartHeader } from './part-header';
import { PartUnlockScreen } from './part-unlock';

/**
 * Inside a group (design/DESIGN.md §9, "Inside a group, redesigned"): the group's color on top with the part in view as
 * a preview, chips to change part and, for an open one, its words with Repaso pinned under them. A closed part names
 * nothing and offers only to be opened. It opens on the part being studied.
 */
export function GroupScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  // `part` is a part to show first: one just opened from the key list (`unlocked`), or the one closest to a key (Home).
  const { id, part: shownFirst, unlocked } = useLocalSearchParams<{ id: string; part?: string; unlocked?: string }>();
  // Palabras also sends what the group looks like, to show before it is read.
  const opening = useOpening();
  const [chosen, setChosen] = useState<number | null>(null);
  // The part whose opening plays (design/DESIGN.md §9, "Opening a part"): once, and not after moving to another part.
  const [playing, setPlaying] = useState(unlocked === '1' ? (shownFirst ?? null) : null);
  const [failed, setFailed] = useState(false);
  // One opening at a time, until the group has been read again with what it spent: a press before that must not spend more.
  const unlocking = useRef(false);

  const load = useCallback(() => loadGroup(db, id, new Date()), [db, id]);
  const [loaded, reload] = useReloadableFocusLoad(load, 'The group');
  // The words and the sky are drawn once the screen has slid in: drawing them on the way made the slide stutter.
  const slidIn = useSlidIn();
  const group = slidIn && loaded.status === 'ready' ? loaded.data : null;

  const open = async (from: Group, { index, source }: NonNullable<Group['openable']>) => {
    if (unlocking.current) return;
    unlocking.current = true;
    setFailed(false);
    try {
      const partId = from.parts[index]?.id;
      if (partId === undefined) return;
      const part = { packId: from.packId, packVersion: from.packVersion, partId, source };
      const done = await openChosenPart(db, part, new Date());
      // Set before the group is read again, so the part's first render open is already its opening.
      if (done) {
        setPlaying(partId);
        setChosen(index);
      }
      await reload();
      if (!done) return;
      requestSync();
    } catch (error) {
      console.error('A part could not be opened.', error);
      setFailed(true);
    } finally {
      unlocking.current = false;
    }
  };

  const opened = group?.parts.findIndex((candidate) => candidate.id === shownFirst) ?? -1;
  const index = chosen ?? (opened >= 0 ? opened : (group?.studying ?? 0));
  const part = group?.parts[index];
  // The opening covers the screen from the start, while the group is still on its way.
  const playingAt = group?.parts.findIndex((candidate) => candidate.id === playing) ?? -1;
  const playingPart = group?.parts[playingAt];
  const showUnlock = playing !== null && (!slidIn || loaded.status === 'loading' || playingPart !== undefined);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {opening !== null && (!slidIn || loaded.status === 'loading') ? (
        <GroupOpening opening={opening} />
      ) : group === null || part === undefined ? (
        <>
          <ScreenHeader closeLabel={t('group.back')} onClose={() => router.back()} />
          <ThemedText variant="body" style={styles.message}>
            {!slidIn || loaded.status === 'loading'
              ? t('group.loading')
              : t(loaded.status === 'failed' ? 'group.failed' : 'group.missing')}
          </ThemedText>
        </>
      ) : (
        <ArrivalWait value={0}>
          <ScrollView contentContainerStyle={styles.content}>
            <Block index={0} over={opening && 'top'}>
              <SwipePager testID="group-parts" page={index} count={group.parts.length} onPageChange={setChosen}>
                <PartHeader group={group} groupId={id} index={index} />
              </SwipePager>
            </Block>
            <Block index={1} over={opening && 'silhouette'}>
              <PartChips group={group} index={index} onChange={setChosen} />
            </Block>
            {/* The words arrive as one block, not row by row. */}
            <Block index={2} over={opening && 'silhouette'}>
              {part.open ? (
                <View style={styles.words}>
                  {/* Keyed by place, as on the sky screen: another part then updates the rows instead of mounting new ones. */}
                  {part.entries.map((entry, place) => (
                    <WordRow key={place} entry={entry} />
                  ))}
                </View>
              ) : (
                <View style={styles.closed}>
                  <Icon name="lock" color={colors.textMuted} size={size.iconLg} />
                  <ThemedText variant="body" color="textMuted" style={styles.centered}>
                    {t('group.wordsHidden')}
                  </ThemedText>
                </View>
              )}
            </Block>
          </ScrollView>
          <View style={[styles.footer, { paddingBottom: insets.bottom + space.s3 }]}>
            {failed && <ThemedText variant="body">{t('group.openFailed')}</ThemedText>}
            <Action group={group} groupId={id} index={index} onOpen={(openable) => void open(group, openable)} />
          </View>
        </ArrivalWait>
      )}
      {showUnlock && (
        <PartUnlockScreen
          opened={
            group !== null && playingPart?.open
              ? { title: group.title, number: playingAt + 1, words: playingPart.stars.length }
              : null
          }
          fadeIn={unlocked !== '1'}
          onDone={() => setPlaying(null)}
        />
      )}
    </View>
  );
}

/** Takes over a silhouette in place: a rise from nothing would leave its spot empty for a moment. */
const fillIn = FadeIn.duration(duration.instant).reduceMotion(ReduceMotion.Never);

/**
 * One block of the screen. It arrives as on any screen, unless something of it already slid in: the top stays put and
 * the rest fills its silhouette.
 */
function Block({ index, over, children }: { index: number; over: 'top' | 'silhouette' | null; children: ReactNode }) {
  if (over === 'top') return children;
  if (over === null) return <Arrive index={index}>{children}</Arrive>;
  return <Animated.View entering={fillIn}>{children}</Animated.View>;
}

/** One chip per part. A closed one shows a lock, or a key when it can be opened now. */
function PartChips({ group, index, onChange }: { group: Group; index: number; onChange: (index: number) => void }) {
  const { t } = useTranslation();
  const options = group.parts.map((part, place) => {
    const number = place + 1;
    const openable = group.openable?.index === place;
    const state = part.open ? 'group.partOpen' : openable ? 'group.partOpenable' : 'group.partClosed';
    return {
      value: String(place),
      label: t('group.partShort', { part: number }),
      icon: part.open ? undefined : openable ? ('key' as const) : ('lock' as const),
      accessibilityLabel: t(state, { part: number }),
    };
  });
  return (
    <FilterChips
      options={options}
      value={String(index)}
      onChange={(value) => onChange(Number(value))}
      accessibilityLabel={t('group.partsLabel')}
    />
  );
}

interface ActionProps {
  group: Group;
  groupId: string;
  index: number;
  onOpen: (openable: NonNullable<Group['openable']>) => void;
}

/**
 * What the part in view offers, pinned at the bottom: Repaso of the group for an open part once a word is taught; for a
 * closed one, opening it when it can be, else why not.
 */
function Action({ group, groupId, index, onOpen }: ActionProps) {
  const { t } = useTranslation();
  const part = group.parts[index];
  if (part?.open) {
    // The whole group's taught words, not only this part's (design/DESIGN.md §9, "Repasar este grupo").
    if (!group.parts.some((candidate) => candidate.lit > 0)) return null;
    return (
      <Button
        variant="primary"
        label={t('group.repaso')}
        onPress={() => router.push({ pathname: '/repaso', params: { group: groupId } })}
      />
    );
  }
  const { openable } = group;
  if (openable?.index === index) {
    return (
      <Button
        variant="primary"
        icon="key"
        label={t(openable.source === 'key' ? 'group.openPart' : 'group.openPartFree', { part: index + 1 })}
        onPress={() => onOpen(openable)}
      />
    );
  }
  const next = group.parts.findIndex((candidate) => !candidate.open) === index;
  return (
    <ThemedText variant="body" color="textMuted" style={styles.centered}>
      {next ? t('group.earnKey') : t('group.closed')}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  message: { paddingHorizontal: screenGutter, paddingTop: space.s4 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s3 },
  words: { gap: space.s2 },
  closed: { alignItems: 'center', gap: space.s3, paddingVertical: space.s7 },
  centered: { textAlign: 'center' },
  footer: { gap: space.s2, paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
