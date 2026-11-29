import { router, Stack, useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveKeyNoticeHidden } from '@/data/settings-repository';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { SkyCard } from '@/features/constellation/sky-card';
import { PlacementOffer } from '@/features/placement/placement-offer';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';
import { Button } from '@/ui/button';
import { GoalProgress } from '@/ui/goal-progress';
import { IconButton } from '@/ui/icon-button';
import { KeyChip } from '@/ui/key-chip';
import { NightScreen } from '@/ui/night-screen';
import { StreakChip } from '@/ui/streak-chip';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useHomeKeys } from './home-keys';
import type { HomeKeys } from './home-keys';
import { KeyNotice } from './key-notice';
import { RepasoRow } from './repaso-row';
import { useNextSession } from './use-next-session';
import type { NextSession } from './use-next-session';
import { useToday } from './use-today';
import type { Today } from './use-today';

/** The line under "Aprender": what the next session holds, in words a learner reads at a glance. */
function summarize(next: Loaded<NextSession>, t: TFunction): string {
  if (next.status === 'loading') return t('home.counting');
  if (next.status === 'failed') return t('home.countFailed');
  const parts = [
    next.data.newWords > 0 ? t('home.newWords', { count: next.data.newWords }) : null,
    next.data.checks > 0 ? t('home.checks', { count: next.data.checks }) : null,
    next.data.reviews > 0 ? t('home.reviews', { count: next.data.reviews }) : null,
  ].filter((part): part is string => part !== null);
  if (parts.length === 0) return t('home.nothingDue');
  return parts.reduce((first, second) => t('home.both', { first, second }));
}

/** The key chip in words: the keys held, or how close the next one is. */
function keyChipLabel({ keys, next, fresh }: HomeKeys, t: TFunction): string {
  if (keys > 0) return t(fresh ? 'home.keysNew' : 'sky.keysButton', { count: keys });
  if (next === null) return t('sky.keysButton', { count: 0 });
  return t('home.nextKey', { group: next.groupTitle, part: next.number, done: next.done, needed: next.needed });
}

/** With a key, the spend-a-key list; without, the group of the part closest to one. */
function openKeys({ keys, next }: HomeKeys) {
  if (keys > 0 || next === null) router.push('/keys');
  else router.push({ pathname: '/group', params: { id: next.groupId, part: next.partId } });
}

/** Today's goal in words. */
const goalLabel = ({ answered, goal }: Today, t: TFunction): string =>
  answered >= goal ? t('home.goalReached') : t('home.goal', { done: answered, goal });

/**
 * Home (design/DESIGN.md §14): a night screen (§2) with the brand, the constellation being worked on, the Aprender
 * card as the one primary action and the quiet Repaso row under it, with the streak and the profile beside the brand and
 * the daily goal in the card. Gems join it when they exist (no empty placeholders).
 */
export function HomeScreen() {
  return (
    <NightScreen seed="home">
      <HomeContent />
    </NightScreen>
  );
}

/** Home's content, inside the night screen so it reads the night palette. */
function HomeContent() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { db, startupMs } = useDatabase();
  const next = useNextSession(db);
  const summary = summarize(next, t);
  const today = useToday(db);
  const streak = today.status === 'ready' ? today.data.streak : null;
  const [keysLoaded, reloadKeys] = useHomeKeys(db);
  const keys = keysLoaded.status === 'ready' ? keysLoaded.data : null;
  const number = new Intl.NumberFormat(i18n.language);
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s6, paddingBottom: clearance }]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.brand}>
        <View style={styles.brandRow}>
          <ThemedText variant="display" accessibilityRole="header">
            {APP_NAME}
          </ThemedText>
          {/* The keys sit next to the streak while there is one to hold or earn (design/DESIGN.md §9). */}
          <View style={styles.chips}>
            {keys !== null && keys.chip && (
              <KeyChip
                count={number.format(keys.keys)}
                progress={keys.next === null ? null : keys.next.done / keys.next.needed}
                fresh={keys.fresh}
                accessibilityLabel={keyChipLabel(keys, t)}
                onPress={() => openKeys(keys)}
              />
            )}
            {streak !== null && (
              <StreakChip
                count={number.format(streak.days)}
                lit={streak.countsToday}
                accessibilityLabel={t(streak.countsToday ? 'home.streakCounted' : 'home.streakPending', {
                  count: streak.days,
                })}
                onPress={() => router.push('/stats')}
              />
            )}
            <IconButton
              icon="person"
              accessibilityLabel={t('home.profile')}
              onPress={() => router.push('/profile')}
            />
          </View>
        </View>
        <ThemedText variant="body" color="textMuted">
          {t('app.tagline')}
        </ThemedText>
      </View>

      <SkyCard />

      <View
        style={[
          styles.card,
          theme.elevation[1],
          { backgroundColor: theme.colors.surface, borderRadius: theme.radius.xl },
        ]}
      >
        <ThemedText variant="title">{t('home.learnTitle')}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {summary}
        </ThemedText>
        {today.status === 'ready' && (
          <GoalProgress progress={today.data.answered / today.data.goal} label={goalLabel(today.data, t)} />
        )}
        {keys?.noNewWords?.kind === 'finish' && (
          <ThemedText variant="caption" color="starText">
            {t('home.noNewFinish', {
              group: keys.noNewWords.next.groupTitle,
              part: keys.noNewWords.next.number,
              done: keys.noNewWords.next.done,
              needed: keys.noNewWords.next.needed,
            })}
          </ThemedText>
        )}
        {keys?.noNewWords?.kind === 'open' && (
          <ThemedText variant="caption" color="starText">
            {t('home.noNewOpen')}
          </ThemedText>
        )}
        <Button variant="primary" label={t('home.start')} onPress={() => router.push('/session')} />
        {keys?.noNewWords?.kind === 'open' && (
          <Button variant="secondary" label={t('home.openPart')} onPress={() => router.push('/keys')} />
        )}
      </View>

      {keys !== null && keys.notice && (
        <KeyNotice
          keys={keys.keys}
          onHide={() => {
            saveKeyNoticeHidden(db, keys.earned, new Date())
              .then(reloadKeys)
              .catch((error: unknown) => console.error('Hiding the key notice could not be saved.', error));
          }}
        />
      )}

      <RepasoRow />

      <PlacementOffer />

      {next.status === 'ready' && next.data.totalWords > 0 && (
        <ThemedText variant="caption" color="textMuted">
          {t('home.packSize', { count: next.data.totalWords })}
        </ThemedText>
      )}

      {__DEV__ && (
        <View style={styles.dev}>
          <Button variant="ghost" label={t('dev.open')} onPress={() => router.push('/dev/components')} />
          <ThemedText variant="caption" color="textMuted">
            {t('home.startedIn', { ms: startupMs })}
          </ThemedText>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter },
  brand: { gap: space.s1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s2 },
  // At large text the chips go under the name instead of off the screen.
  brandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s3,
  },
  card: { gap: space.s3, padding: space.s6 },
  dev: { alignItems: 'center', gap: space.s1 },
});
