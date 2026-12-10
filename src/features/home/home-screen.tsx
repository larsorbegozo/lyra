import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { ContrarrelojTile, useRunRecord } from '@/features/contrarreloj/home-tile';
import { LanguageSwitch, useCurrentLanguage } from '@/features/languages/language-switch';
import { PlacementOffer, usePlacementOffer } from '@/features/placement/placement-offer';
import { warmQuestHistory } from '@/features/quests/warm-quests';
import { ProfileButton } from '@/features/profile/profile-button';
import { useAvatarLook, useProfile } from '@/features/profile/use-profile';
import { useDatabase } from '@/features/startup/database-provider';
import { useRevealApp } from '@/features/startup/splash';
import { AmbientScope } from '@/ui/ambient-scope';
import { APP_NAME } from '@/ui/brand';
import { GoalProgress } from '@/ui/goal-progress';
import { StreakChip } from '@/ui/streak-chip';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { AprenderCard } from './aprender-card';
import { homeDay } from './home-day';
import { HomeFrame } from './home-frame';
import { HomeGreeting } from './home-greeting';
import { useHomePath } from './home-path';
import { PathNext } from './path-next';
import { RepasoTile, useRepasoWords } from './repaso-tile';
import { useNextSession } from './use-next-session';
import { useToday } from './use-today';
import type { Today } from './use-today';

/**
 * Today's goal in words. Under the calm card, which already says the goal is met, the line gives the count instead.
 */
function goalLabel({ answered, goal }: Today, saidByCard: boolean, t: TFunction): string {
  if (answered < goal) return t('home.goalShort', { done: answered, goal });
  return saidByCard ? t('home.goalShort', { done: goal, goal }) : t('home.goalReached');
}

/**
 * Home (design/DESIGN.md §14): the brand, Lyra with a line about the day, the Aprender card as the one lit thing,
 * today's goal under it and the Repaso and Contrarreloj tiles, with the streak and the profile beside the brand, the
 * top of it on a night horizon (`HomeFrame`). Gems join it when they exist (no empty placeholders).
 */
export function HomeScreen() {
  // The Aprender card's pulse is ambient: a watchdog stops it if frames suffer (design/DESIGN.md §14).
  return (
    <AmbientScope>
      <HomeContent />
    </AmbientScope>
  );
}

function HomeContent() {
  const { t, i18n } = useTranslation();
  const { db, startupMs } = useDatabase();
  const next = useNextSession(db);
  const today = useToday(db);
  const day = homeDay(next, today);
  const streak = today.status === 'ready' ? today.data.streak : null;
  const pathLoaded = useHomePath(db);
  const path = pathLoaded.status === 'ready' ? pathLoaded.data : null;
  const language = useCurrentLanguage(db);
  const profile = useProfile(db);
  const avatar = useAvatarLook(profile);
  const repaso = useRepasoWords(db);
  const run = useRunRecord(db);
  const offer = usePlacementOffer(db);
  // The first session's results need every card worked out; this does it while Home is open, a little at a time.
  useEffect(() => warmQuestHistory(db), [db]);
  // The splash of a cold start stays until every piece of Home has its answer, so none is seen popping in. Whatever
  // else Home comes to load belongs in this list.
  useRevealApp([next, today, pathLoaded, language, profile, repaso, run, offer].every((piece) => piece.status !== 'loading'));
  const number = new Intl.NumberFormat(i18n.language);

  const night = (
    <>
      <View style={styles.brand}>
        <View style={styles.headerRow}>
          <LanguageSwitch loaded={language} />
          <View style={styles.chips}>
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
            <ProfileButton look={avatar} />
          </View>
        </View>
        <ThemedText variant="display" accessibilityRole="header">
          {APP_NAME}
        </ThemedText>
        <ThemedText variant="body" color="textMuted">
          {t('app.tagline')}
        </ThemedText>
      </View>
      <HomeGreeting day={day} progress={today.status === 'ready' ? today.data : null} />
    </>
  );

  return (
    <HomeFrame night={night}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.learn}>
        <AprenderCard day={day} />
        {path !== null && <PathNext path={path} />}
      </View>

      {today.status === 'ready' && (
        <GoalProgress
          inline
          progress={today.data.answered / today.data.goal}
          label={goalLabel(today.data, day.kind === 'reached', t)}
        />
      )}

      <View style={styles.tiles}>
        <RepasoTile lit={day.kind === 'clear'} loaded={repaso} />
        <ContrarrelojTile invite={day.kind === 'reached'} loaded={run} />
      </View>

      <PlacementOffer loaded={offer} />

      {next.status === 'ready' && next.data.totalWords > 0 && (
        <ThemedText variant="caption" color="textMuted">
          {t('home.packSize', { count: next.data.totalWords })}
        </ThemedText>
      )}

      {__DEV__ && (
        <ThemedText variant="caption" color="textMuted" style={styles.dev}>
          {t('home.startedIn', { ms: startupMs })}
        </ThemedText>
      )}
    </HomeFrame>
  );
}

const styles = StyleSheet.create({
  brand: { gap: space.s1 },
  // The language switch on the left, the chips on the right; at large text the chips wrap under it.
  headerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s2, marginStart: 'auto' },
  learn: { gap: space.s3 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  dev: { textAlign: 'center' },
});
