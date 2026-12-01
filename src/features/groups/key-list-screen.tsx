import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveKeysSeen } from '@/data/settings-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { requestSync } from '@/features/sync/syncer';
import { Button } from '@/ui/button';
import { ChoiceList } from '@/ui/choice-list';
import { KeyChip } from '@/ui/key-chip';
import { NightScreen } from '@/ui/night-screen';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useReloadableFocusLoad } from '../data-loading/use-focus-load';
import { loadKeyList } from './key-list';
import type { KeyList, KeyListItem } from './key-list';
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
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(() => loadKeyList(db), [db]);
  const [loaded, reload] = useReloadableFocusLoad(load, 'The key list');
  const list = loaded.status === 'ready' ? loaded.data : null;
  const keys = list?.keys ?? 0;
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
      <ScreenHeader
        title={t('keys.title')}
        closeLabel={t('keys.back')}
        onClose={() => router.back()}
        accessory={
          keys > 0 ? (
            <KeyChip
              count={new Intl.NumberFormat(i18n.language).format(keys)}
              accessibilityLabel={t('keys.count', { count: keys })}
            />
          ) : undefined
        }
      />
      {list !== null && list.items.length > 0 ? (
        <Choice list={list} reload={reload} />
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
          {loaded.status === 'loading' && (
            <ThemedText variant="body" color="textMuted">
              {t('keys.loading')}
            </ThemedText>
          )}
          {loaded.status === 'failed' && <ThemedText variant="body">{t('keys.failed')}</ThemedText>}
          {list !== null && (
            <>
              {list.onTheWay.length > 0 ? (
                <KeyWay parts={list.onTheWay} />
              ) : (
                <ThemedText variant="body">{t('keys.empty')}</ThemedText>
              )}
              <Button variant="secondary" label={t('keys.back')} onPress={() => router.back()} />
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

/** The list, scrolling, and under it the buttons, which stay in view however long the list is. */
function Choice({ list, reload }: { list: KeyList; reload: () => Promise<void> }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  // The recommended part is chosen to begin with; it is first, and the list always has one.
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const chosen = list.items.find((item) => item.partId === chosenId) ?? list.items[0];

  const open = async (item: KeyListItem) => {
    setProblem(null);
    try {
      if (!(await openChosenPart(db, item, new Date()))) {
        // Spent meanwhile (another device, a double tap): the list is read again, without what is gone.
        setProblem('gone');
        setChosenId(null);
        await reload();
        return;
      }
      requestSync();
      router.replace({ pathname: '/group', params: { id: item.groupId, part: item.partId } });
    } catch (error) {
      console.error('A part could not be opened from the key list.', error);
      setProblem('failed');
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: space.s6 }]}>
        <View style={styles.intro}>
          {list.freePicks > 0 && (
            <ThemedText variant="body">{t('keys.freePicks', { count: list.freePicks })}</ThemedText>
          )}
          {list.keys > 0 && (
            <ThemedText variant="body" color="textMuted">
              {t('keys.intro')}
            </ThemedText>
          )}
        </View>
        <ChoiceList
          accessibilityLabel={t('keys.listLabel')}
          value={chosen?.partId ?? null}
          onChange={(partId) => {
            setProblem(null);
            setChosenId(partId);
          }}
          options={list.items.map((item) => ({
            value: item.partId,
            label: item.groupTitle,
            badge: item.recommended ? t('keys.recommended') : undefined,
            description: [
              t(item.source === 'key' ? 'keys.partKey' : 'keys.partFree', { part: item.number }),
              // A group not started yet is described, as when choosing where to start.
              item.number === 1 ? item.subtitle : null,
            ]
              .filter((line) => line !== null)
              .join('\n'),
          }))}
        />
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  intro: { gap: space.s2 },
  actions: { gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s4 },
});
