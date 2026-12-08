import { router, Stack } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { IN_PLACE } from '@/features/navigation/screen-motion';
import { ReminderOffer } from '@/features/reminders/reminder-offer';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { usePressGate } from '@/ui/press-gate';
import { duration } from '@/ui/theme';

import { hasCompleted, MissionsScreen } from './missions-screen';
import { SessionResults } from './session-results';
import { StreakScreen } from './streak-screen';
import type { StudyPhase } from './use-study-session';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

interface ResultsFlowProps {
  phase: Extract<StudyPhase, { kind: 'results' }>;
  /** "Sesión completa" or "Repaso completo". */
  title: string;
  /** The button that starts another session. */
  moreLabel: string;
  onClose: () => void;
  onMore: () => void;
  /** A guided session (onboarding's first) ends in this one button instead of "Listo" and another session. */
  onContinue?: () => void;
}

/**
 * A finished session's results (design/DESIGN.md §14, Session results): up to three screens in a row. The streak, on the
 * first finished session of a day; the missions, when the session completed some; then the summary. Which were seen
 * lives here, so another session starts with all three again, as this unmounts when it begins.
 */
export function ResultsFlow({ phase, title, moreLabel, onClose, onMore, onContinue }: ResultsFlowProps) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const [seen, setSeen] = useState({ streak: false, missions: false });
  // One tap per screen: a second, meant for a slow first one, must not land on the next screen's button (usePressGate).
  const gate = usePressGate();
  const { day, completed } = phase;

  if (day?.firstOfDay === true && !seen.streak) {
    return (
      <StreakScreen
        day={day}
        offer={<ReminderOffer db={db} />}
        onContinue={gate(() => setSeen((now) => ({ ...now, streak: true })))}
      />
    );
  }
  if (hasCompleted(completed) && !seen.missions) {
    return (
      <MissionsScreen completed={completed} onContinue={gate(() => setSeen((now) => ({ ...now, missions: true })))} />
    );
  }
  return (
    <Animated.View entering={enter} style={styles.results}>
      <Stack.Screen options={{ headerShown: false }} />
      <SessionResults
        title={title}
        note={phase.practiceOnly ? t('repaso.practiceNote') : null}
        answers={phase.answers}
        summary={phase.summary}
        // The reminder is offered on the streak screen when there was one.
        offer={day !== null && day.firstOfDay !== true && <ReminderOffer db={db} />}
        // Onboarding's first session cannot earn one (a word is learned on its second day), and has its own exit.
        onSpendKey={onContinue === undefined ? () => router.replace({ pathname: '/keys', params: IN_PLACE }) : undefined}
        actions={
          onContinue !== undefined ? (
            <Action>
              <Button large variant="primary" label={t('study.continue')} onPress={gate(onContinue)} />
            </Action>
          ) : (
            <>
              <Action>
                <Button large variant="secondary" label={moreLabel} onPress={gate(onMore)} />
              </Action>
              <Action>
                <Button large variant="primary" label={t('study.done')} onPress={gate(onClose)} />
              </Action>
            </>
          )
        }
      />
    </Animated.View>
  );
}

/** Each button takes an equal share of the row. */
function Action({ children }: { children: ReactNode }) {
  return <View style={styles.action}>{children}</View>;
}

const styles = StyleSheet.create({
  results: { flex: 1 },
  action: { flex: 1 },
});
