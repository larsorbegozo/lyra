import { router, Stack, useIsFocused, useScrollToTop } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveKeyNoticeHidden } from '@/data/settings-repository';
import { SkyCard } from '@/features/constellation/sky-card';
import { ContrarrelojTile } from '@/features/contrarreloj/home-tile';
import { PlacementOffer } from '@/features/placement/placement-offer';
import { useDatabase } from '@/features/startup/database-provider';
import { AmbientScope } from '@/ui/ambient-scope';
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

import { AprenderCard } from './aprender-card';
import { homeDay } from './home-day';
import { Horizon } from './horizon';
import { useHomeKeys } from './home-keys';
import type { HomeKeys } from './home-keys';
import { KeyNotice } from './key-notice';
import { NoNewWords } from './no-new-words';
import { RepasoTile } from './repaso-tile';
import { useNextSession } from './use-next-session';
import { useToday } from './use-today';
import type { Today } from './use-today';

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

/**
 * Today's goal in words. Under the calm card, which already says the goal is met, the line gives the count instead.
 */
function goalLabel({ answered, goal }: Today, saidByCard: boolean, t: TFunction): string {
  if (answered < goal) return t('home.goalShort', { done: answered, goal });
  return saidByCard ? t('home.goalShort', { done: goal, goal }) : t('home.goalReached');
}

/**
 * Home (design/DESIGN.md §14): a night screen (§2), or in light mode paper under a night horizon, with the brand, the constellation being worked on, the Aprender
 * card as the one lit thing, today's goal under it and the Repaso and Contrarreloj tiles, with the streak and the
 * profile beside the brand. Gems join it when they exist (no empty placeholders).
 */
export function HomeScreen() {
  const { scheme, colors } = useTheme();
  // The constellation and the Aprender card's pulse share one watchdog (design/DESIGN.md §14).
  const content = (
    <AmbientScope>
      <HomeContent />
    </AmbientScope>
  );
  if (scheme === 'dark') return <NightScreen seed="home">{content}</NightScreen>;
  return <View style={[styles.paper, { backgroundColor: colors.background }]}>{content}</View>;
}

/**
 * In light mode, the status bar over Home's horizon: light while the night is under it, dark once it has scrolled away.
 * State changes only when the scroll crosses that line.
 */
function useHorizonStatusBar(barHeight: number) {
  // A screen covered by another stays mounted, so the status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  const depth = useRef(0);
  const [onPaper, setOnPaper] = useState(false);
  return {
    statusBar: focused && <StatusBar style={onPaper ? 'dark' : 'light'} />,
    onDepth: (value: number) => {
      depth.current = value;
    },
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
      setOnPaper(depth.current > 0 && nativeEvent.contentOffset.y + barHeight / 2 > depth.current),
  };
}

/** The brand and the constellation: on the horizon in light mode, straight on the night screen in dark. */
function Sky({ children, ...horizon }: ComponentProps<typeof Horizon>) {
  const { scheme } = useTheme();
  if (scheme === 'dark') return <View style={styles.sky}>{children}</View>;
  return <Horizon {...horizon}>{children}</Horizon>;
}

/** Home's content, inside the night screen in dark mode so it reads the night palette. */
function HomeContent() {
  const { scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const horizonBar = useHorizonStatusBar(insets.top);
  const { t, i18n } = useTranslation();
  const { db, startupMs } = useDatabase();
  const next = useNextSession(db);
  const today = useToday(db);
  const day = homeDay(next, today);
  const streak = today.status === 'ready' ? today.data.streak : null;
  const [keysLoaded, reloadKeys] = useHomeKeys(db);
  const keys = keysLoaded.status === 'ready' ? keysLoaded.data : null;
  const number = new Intl.NumberFormat(i18n.language);
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  const above = insets.top + space.s6;

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={[styles.content, { paddingTop: above, paddingBottom: clearance }]}
      onScroll={scheme === 'light' ? horizonBar.onScroll : undefined}
      scrollEventThrottle={16}
    >
      <Stack.Screen options={{ headerShown: false }} />
      {scheme === 'light' && horizonBar.statusBar}
      <Sky above={above} onDepth={horizonBar.onDepth}>
        <View style={styles.brand}>
        <View style={styles.brandRow}>
          <ThemedText variant="display" accessibilityRole="header">
            {APP_NAME}
          </ThemedText>
          {/* The keys sit next to the streak while there is one to hold or earn (design/DESIGN.md §9). */}
          <View style={styles.chips}>
            {keys !== null && keys.chip && (
              <KeyChip
                quiet
                count={number.format(keys.keys)}
                progress={keys.next === null ? null : keys.next.done / keys.next.needed}
                fresh={keys.fresh}
                accessibilityLabel={keyChipLabel(keys, t)}
                onPress={() => openKeys(keys)}
              />
            )}
            {streak !== null && (
              <StreakChip
                quiet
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
      </Sky>

      <View style={styles.learn}>
        <AprenderCard day={day} />
        {keys?.noNewWords != null && <NoNewWords reason={keys.noNewWords} />}
      </View>

      {today.status === 'ready' && (
        <GoalProgress
          inline
          progress={today.data.answered / today.data.goal}
          label={goalLabel(today.data, day.kind === 'reached', t)}
        />
      )}

      <View style={styles.tiles}>
        <RepasoTile lit={day.kind === 'clear'} />
        <ContrarrelojTile invite={day.kind === 'reached'} />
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
  paper: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter },
  sky: { gap: space.s6 },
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
  learn: { gap: space.s3 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  dev: { alignItems: 'center', gap: space.s1 },
});
