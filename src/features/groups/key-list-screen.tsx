import type { TFunction } from 'i18next';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveKeysSeen } from '@/data/settings-repository';
import { IN_PLACE } from '@/features/navigation/screen-motion';
import { useDatabase } from '@/features/startup/database-provider';
import { requestSync } from '@/features/sync/syncer';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { NightScreen } from '@/ui/night-screen';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useReloadableFocusLoad } from '../data-loading/use-focus-load';
import { loadKeyList } from './key-list';
import type { KeyList, KeyListItem } from './key-list';
import { KeyRule } from './key-rule-sheet';
import { KeyTile, KeyTileGrid } from './key-tile';
import { KeyWay } from './key-way';
import { openChosenPart } from './open-chosen-part';

/**
 * Spending a key (design/DESIGN.md §9): what can be opened now, the next part of each group, with the recommended one
 * first and chosen to begin with. Any other can be chosen instead, and the key can be kept for later. A learner with
 * free picks spends those first. Opening goes to the group, on the part just opened. A night screen (§2).
 */
export function KeyListScreen() {
  return (
    <NightScreen seed="keys">
      <KeyListContent />
    </NightScreen>
  );
}

/** Why the last press opened nothing. */
type Problem = 'gone' | 'failed';

function KeyListContent() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(() => loadKeyList(db), [db]);
  const [loaded, reload] = useReloadableFocusLoad(load, 'The key list');
  const list = loaded.status === 'ready' ? loaded.data : null;
  const earned = list?.earned ?? null;
  // Looking at the list is what turns Home's gold key chip back (design/DESIGN.md §9, Making keys visible).
  useEffect(() => {
    if (earned === null) return;
    saveKeysSeen(db, earned, new Date()).catch((error: unknown) =>
      console.error('The keys looked at could not be saved.', error),
    );
  }, [db, earned]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader title={t('keys.title')} closeLabel={t('keys.back')} onClose={() => router.back()} />
      {loaded.status === 'loading' && (
        <ThemedText variant="body" color="textMuted" style={styles.message}>
          {t('keys.loading')}
        </ThemedText>
      )}
      {loaded.status === 'failed' && (
        <ThemedText variant="body" style={styles.message}>
          {t('keys.failed')}
        </ThemedText>
      )}
      {list !== null && <KeyListBody list={list} reload={reload} />}
    </View>
  );
}

/** The keys held, then what can be opened with them, then the parts on their way to the next one, then the rule. */
function KeyListBody({ list, reload }: { list: KeyList; reload: () => Promise<void> }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  // The recommended part is chosen to begin with; it is first, and the list always has one.
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  // One opening at a time: while one is being stored, or the screen is on its way to the group, nothing else is spent.
  const opening = useRef(false);
  const chosen = list.items.find((item) => item.partId === chosenId) ?? list.items[0];

  const open = async (item: KeyListItem) => {
    if (opening.current) return;
    opening.current = true;
    setProblem(null);
    try {
      if (!(await openChosenPart(db, item, new Date()))) {
        // Spent meanwhile (another device): the list is read again, without what is gone.
        opening.current = false;
        setProblem('gone');
        setChosenId(null);
        await reload();
        return;
      }
      // Kept set from here: the screen is replaced by the group, and a press before that must not spend another key.
      requestSync();
      router.replace({
        pathname: '/group', params: { id: item.groupId, part: item.partId, unlocked: '1', ...IN_PLACE },
      });
    } catch (error) {
      console.error('A part could not be opened from the key list.', error);
      opening.current = false;
      setProblem('failed');
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: space.s6 }]}>
        <KeyCount keys={list.keys} freePicks={list.freePicks} />
        {list.items.length > 0 && (
          <View style={styles.section}>
            <ThemedText variant="label" color="textMuted" accessibilityRole="header">
              {t('keys.choose')}
            </ThemedText>
            <View accessibilityRole="radiogroup" accessibilityLabel={t('keys.listLabel')}>
              <KeyTileGrid
                tiles={list.items.map((item) => ({
                  key: item.partId,
                  tile: (
                    <KeyTile
                      title={item.groupTitle}
                      line={partLine(item, t)}
                      // A group not started yet is described, as when choosing where to start.
                      note={item.number === 1 ? item.subtitle : null}
                      color={item.color}
                      icon={item.icon}
                      badge={item.recommended ? t('keys.recommended') : undefined}
                      selected={item.partId === chosen?.partId}
                      accessibilityLabel={[
                        item.recommended ? t('keys.recommended') : null,
                        item.groupTitle,
                        [partLine(item, t), item.number === 1 ? item.subtitle : null]
                          .filter((line) => line !== null)
                          .join('\n'),
                      ]
                        .filter((line) => line !== null)
                        .join('. ')}
                      onPress={() => {
                        setProblem(null);
                        setChosenId(item.partId);
                      }}
                    />
                  ),
                }))}
              />
            </View>
          </View>
        )}
        <KeyWay parts={list.onTheWay} featured={list.items.length === 0} />
        {list.items.length === 0 && list.onTheWay.length === 0 && (
          <ThemedText variant="body">{t('keys.empty')}</ThemedText>
        )}
        <KeyRule />
      </ScrollView>
      {chosen !== undefined && (
        <View style={[styles.actions, { paddingBottom: insets.bottom + space.s4 }]}>
          {/* Above the buttons, where the press was, and read out when it appears. */}
          {problem !== null && (
            <ThemedText variant="body" accessibilityLiveRegion="polite">
              {t(problem === 'gone' ? 'keys.gone' : 'keys.openFailed')}
            </ThemedText>
          )}
          <Button
            variant="primary"
            label={t(chosen.source === 'key' ? 'keys.openKey' : 'keys.openFree')}
            onPress={() => void open(chosen)}
          />
          <Button
            variant="secondary"
            label={t(list.keys > 0 ? 'keys.keep' : 'keys.later')}
            onPress={() => router.back()}
          />
        </View>
      )}
    </>
  );
}

/** What a part to open costs: "Parte 2 · 1 llave", or "Parte 1 · gratis" with a free pick. */
const partLine = (item: KeyListItem, t: TFunction) =>
  t(item.source === 'key' ? 'keys.partKey' : 'keys.partFree', { part: item.number });

/** The key, big, and how many are held: gold with one or more, quiet with none. */
function KeyCount({ keys, freePicks }: { keys: number; freePicks: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={styles.count}>
      <View accessible accessibilityLabel={t('keys.count', { count: keys })} style={styles.count}>
        <Icon name="key" color={keys > 0 ? colors.star : colors.textMuted} size={size.mascotSm} />
        <ThemedText variant="display" accessibilityRole="header">
          {t('keys.count', { count: keys })}
        </ThemedText>
      </View>
      <ThemedText variant="body" color="textMuted" style={styles.centered}>
        {t(keys > 0 ? 'keys.intro' : 'keys.none')}
      </ThemedText>
      {freePicks > 0 && (
        <ThemedText variant="body" style={styles.centered}>
          {t('keys.freePicks', { count: freePicks })}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  message: { paddingHorizontal: screenGutter, paddingTop: space.s4 },
  content: { gap: space.s5, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  section: { gap: space.s3 },
  count: { alignItems: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
  actions: { gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s4 },
});
