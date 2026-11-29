import { router, Stack } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { SkyCard } from '@/features/constellation/sky-card';
import { loadKeyList } from '@/features/groups/key-list';
import { PlacementOffer } from '@/features/placement/placement-offer';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';
import { Button } from '@/ui/button';
import { GoalProgress } from '@/ui/goal-progress';
import { KeyChip } from '@/ui/key-chip';
import { NightScreen } from '@/ui/night-screen';
import { StreakChip } from '@/ui/streak-chip';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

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

/** Today's goal in words. */
const goalLabel = ({ answered, goal }: Today, t: TFunction): string =>
  answered >= goal ? t('home.goalReached') : t('home.goal', { done: answered, goal });

/**
 * Home (design/DESIGN.md §14): a night screen (§2) with the brand, the constellation being worked on, the Aprender
 * card as the one primary action and the quiet Repaso row under it, with the streak beside the brand and the daily goal in the card. Gems join it when
 * they exist (no empty placeholders).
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
  const loadKeys = useCallback(async () => (await loadKeyList(db)).keys, [db]);
  const keysLoaded = useFocusLoad(loadKeys, 'The key count');
  const keys = keysLoaded.status === 'ready' ? keysLoaded.data : 0;
  const number = new Intl.NumberFormat(i18n.language);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + space.s6 },
      ]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.brand}>
        <View style={styles.brandRow}>
          <ThemedText variant="display" accessibilityRole="header">
            {APP_NAME}
          </ThemedText>
          {/* The keys sit next to the streak while the learner holds one (design/DESIGN.md §9). */}
          <View style={styles.chips}>
            {keys > 0 && (
              <KeyChip
                count={number.format(keys)}
                accessibilityLabel={t('sky.keysButton', { count: keys })}
                onPress={() => router.push('/keys')}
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
        <Button variant="primary" label={t('home.start')} onPress={() => router.push('/session')} />
      </View>

      <RepasoRow />

      <PlacementOffer />

      <View style={styles.links}>
        <Button variant="secondary" label={t('home.words')} onPress={() => router.push('/words')} />
        <Button variant="secondary" label={t('home.stats')} onPress={() => router.push('/stats')} />
        <Button variant="secondary" label={t('home.account')} onPress={() => router.push('/account')} />
      </View>

      {next.status === 'ready' && next.data.totalWords > 0 && (
        <ThemedText variant="caption" color="textMuted">
          {t('home.packSize', { count: next.data.totalWords })}
        </ThemedText>
      )}

      <Button variant="ghost" label={t('home.settings')} onPress={() => router.push('/settings')} />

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
  links: { gap: space.s3 },
  dev: { alignItems: 'center', gap: space.s1 },
});
