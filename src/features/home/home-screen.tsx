import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { saveKeyNoticeHidden } from '@/data/settings-repository';
import { SkyCard, useSkyCard } from '@/features/constellation/sky-card';
import { ContrarrelojTile, useRunRecord } from '@/features/contrarreloj/home-tile';
import { LanguageSwitch, useCurrentLanguage } from '@/features/languages/language-switch';
import { PlacementOffer, usePlacementOffer } from '@/features/placement/placement-offer';
import { warmQuestHistory } from '@/features/quests/warm-quests';
import { ProfileButton } from '@/features/profile/profile-button';
import { useAvatarDrawing, useProfile } from '@/features/profile/use-profile';
import { useDatabase } from '@/features/startup/database-provider';
import { useRevealApp } from '@/features/startup/splash';
import { AmbientScope } from '@/ui/ambient-scope';
import { APP_NAME } from '@/ui/brand';
import { Button } from '@/ui/button';
import { GoalProgress } from '@/ui/goal-progress';
import { KeyChip } from '@/ui/key-chip';
import { StreakChip } from '@/ui/streak-chip';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { AprenderCard } from './aprender-card';
import { homeDay } from './home-day';
import { HomeFrame } from './home-frame';
import { useHomeKeys } from './home-keys';
import type { HomeKeys } from './home-keys';
import { KeyNotice } from './key-notice';
import { NoNewWords } from './no-new-words';
import { RepasoTile, useRepasoWords } from './repaso-tile';
import { useNextSession } from './use-next-session';
import { useToday } from './use-today';
import type { Today } from './use-today';

/** The key chip in words: the keys held, or how close the next one is. */
function keyChipLabel({ keys, next, fresh }: HomeKeys, t: TFunction): string {
  if (keys > 0) return t(fresh ? 'home.keysNew' : 'keys.chipLabel', { count: keys });
  if (next === null) return t('keys.chipLabel', { count: 0 });
  return t('home.nextKey', { group: next.groupTitle, part: next.number, done: next.done, needed: next.needed });
}

/**
 * Today's goal in words. Under the calm card, which already says the goal is met, the line gives the count instead.
 */
function goalLabel({ answered, goal }: Today, saidByCard: boolean, t: TFunction): string {
  if (answered < goal) return t('home.goalShort', { done: answered, goal });
  return saidByCard ? t('home.goalShort', { done: goal, goal }) : t('home.goalReached');
}

/**
 * Home (design/DESIGN.md §14): the brand, the constellation being worked on, the Aprender card as the one lit thing,
 * today's goal under it and the Repaso and Contrarreloj tiles, with the streak and the profile beside the brand, the
 * top of it on a night horizon (`HomeFrame`). Gems join it when they exist (no empty placeholders).
 */
export function HomeScreen() {
  // The constellation and the Aprender card's pulse share one watchdog (design/DESIGN.md §14).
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
  const [keysLoaded, reloadKeys] = useHomeKeys(db);
  const keys = keysLoaded.status === 'ready' ? keysLoaded.data : null;
  const skyCard = useSkyCard(db);
  const language = useCurrentLanguage(db);
  const profile = useProfile(db);
  const avatar = useAvatarDrawing(profile);
  const repaso = useRepasoWords(db);
  const run = useRunRecord(db);
  const offer = usePlacementOffer(db);
  // The first session's results need every card worked out; this does it while Home is open, a little at a time.
  useEffect(() => warmQuestHistory(db), [db]);
  // The splash of a cold start stays until every piece of Home has its answer, so none is seen popping in. Whatever
  // else Home comes to load belongs in this list.
  useRevealApp([next, today, keysLoaded, skyCard, language, profile, repaso, run, offer].every((piece) => piece.status !== 'loading'));
  const number = new Intl.NumberFormat(i18n.language);

  const sky = (
    <>
      <View style={styles.brand}>
        <View style={styles.headerRow}>
          <LanguageSwitch loaded={language} />
          {/* The keys sit next to the streak while there is one to hold or earn (design/DESIGN.md §9). */}
          <View style={styles.chips}>
            {keys !== null && keys.chip && (
              <KeyChip
                quiet
                count={number.format(keys.keys)}
                progress={keys.next === null ? null : keys.next.done / keys.next.needed}
                fresh={keys.fresh}
                accessibilityLabel={keyChipLabel(keys, t)}
                onPress={() => router.push('/keys')}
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
            <ProfileButton drawing={avatar} />
          </View>
        </View>
        <ThemedText variant="display" accessibilityRole="header">
          {APP_NAME}
        </ThemedText>
        <ThemedText variant="body" color="textMuted">
          {t('app.tagline')}
        </ThemedText>
      </View>
      <SkyCard loaded={skyCard} />
    </>
  );

  return (
    <HomeFrame sky={sky}>
      <Stack.Screen options={{ headerShown: false }} />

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
        <RepasoTile lit={day.kind === 'clear'} loaded={repaso} />
        <ContrarrelojTile invite={day.kind === 'reached'} loaded={run} />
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

      <PlacementOffer loaded={offer} />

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
  dev: { alignItems: 'center', gap: space.s1 },
});
