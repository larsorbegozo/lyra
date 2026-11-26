import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SupabaseClient } from '@supabase/supabase-js';

import { DEFAULT_SESSION_SIZE, estimateSessionMinutes, SESSION_SIZES } from '@/core/session';
import type { SessionSize, StartLevel } from '@/core/session';
import {
  loadSessionSize,
  loadStartLevel,
  saveOnboardingDone,
  saveSessionSize,
  saveStartLevel,
} from '@/data/settings-repository';
import { listTargetLanguages } from '@/data/word-repository';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';
import { Button } from '@/ui/button';
import { ChoiceList } from '@/ui/choice-list';
import { MascotSlot } from '@/ui/mascot-slot';
import { NightSky } from '@/ui/night-sky';
import { SegmentedControl } from '@/ui/segmented-control';
import { size as sizes, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { hasLanguageName } from './language-name';
import { StepFrame } from './step-frame';

type Step = 'welcome' | 'level' | 'size';
const PREVIOUS: Record<Step, Step | null> = { welcome: null, level: 'welcome', size: 'level' };

/** What was chosen before (the app may have been closed halfway), and what there is to learn. */
interface Start {
  step: Step;
  level: StartLevel;
  size: SessionSize;
  /** The only language there is to learn, or null when there is none or more than one. */
  language: string | null;
}

/** Calls `onSignIn` when someone signs in while this is mounted (not when they already were). */
function SignInWatcher({ client, onSignIn }: { client: SupabaseClient; onSignIn: () => void }) {
  const { status } = useAuthSession(client.auth);
  const wasSignedOut = useRef(false);
  useEffect(() => {
    if (status === 'signedOut') wasSignedOut.current = true;
    if (status === 'signedIn' && wasSignedOut.current) onSignIn();
  }, [status, onSignIn]);
  return null;
}

function Steps({ start }: { start: Start }) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const client = useSupabaseClient();
  const [step, setStep] = useState(start.step);
  const [level, setLevel] = useState(start.level);
  const [size, setSize] = useState(start.size);
  const [failed, setFailed] = useState(false);
  const signedIn = useRef(false);

  // A returning learner signs in on Cuenta, which opens over this screen: they are done, and leave once they are back.
  const onSignIn = useCallback(() => {
    signedIn.current = true;
    saveOnboardingDone(db, new Date()).catch((error: unknown) =>
      console.error('The end of onboarding could not be saved.', error),
    );
  }, [db]);

  // Android back goes one step back; on the first step it does what it always does.
  useFocusEffect(
    useCallback(() => {
      if (signedIn.current) router.replace('/');
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        const previous = PREVIOUS[step];
        if (previous !== null) setStep(previous);
        return previous !== null;
      });
      return () => back.remove();
    }, [step]),
  );

  const save = (write: () => Promise<void>, then: () => void) => {
    setFailed(false);
    write().then(then, (error: unknown) => {
      console.error('An onboarding choice could not be saved.', error);
      setFailed(true);
    });
  };

  const error = failed && (
    <ThemedText variant="body" color="wrong" accessibilityLiveRegion="polite">
      {t('onboarding.saveFailed')}
    </ThemedText>
  );
  const back = () => setStep(PREVIOUS[step] ?? step);
  const watcher = client !== null && <SignInWatcher client={client} onSignIn={onSignIn} />;

  if (step === 'welcome') {
    return (
      <StepFrame
        key={step}
        actions={
          <>
            <Button variant="primary" label={t('onboarding.start')} onPress={() => setStep('level')} />
            <Button variant="ghost" label={t('onboarding.haveAccount')} onPress={() => router.push('/account')} />
          </>
        }
      >
        {watcher}
        <NightSky style={styles.sky}>
          <MascotSlot size="lg" />
        </NightSky>
        <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
          {APP_NAME}
        </ThemedText>
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('onboarding.tagline')}
        </ThemedText>
      </StepFrame>
    );
  }

  if (step === 'level') {
    const next = () => save(() => saveStartLevel(db, level, new Date()), () => setStep('size'));
    return (
      <StepFrame
        key={step}
        onBack={back}
        actions={<Button variant="primary" label={t('onboarding.next')} onPress={next} />}
      >
        {watcher}
        <ThemedText variant="title" accessibilityRole="header">
          {t('onboarding.levelTitle')}
        </ThemedText>
        {start.language !== null && hasLanguageName(start.language) && (
          <ThemedText variant="body" color="textMuted">
            {t('onboarding.learning', { language: t(`languages.${start.language}`) })}
          </ThemedText>
        )}
        <ChoiceList
          options={[
            { value: 'from-zero', label: t('onboarding.fromZero') },
            { value: 'know-some', label: t('onboarding.knowSome') },
          ]}
          value={level}
          onChange={setLevel}
          accessibilityLabel={t('onboarding.levelTitle')}
        />
        {error}
      </StepFrame>
    );
  }

  const finish = () =>
    save(
      async () => {
        await saveSessionSize(db, size, new Date());
        await saveOnboardingDone(db, new Date());
      },
      () => router.replace('/'),
    );
  return (
    <StepFrame key={step} onBack={back} actions={<Button variant="primary" label={t('onboarding.finish')} onPress={finish} />}>
      {watcher}
      <ThemedText variant="title" accessibilityRole="header">
        {t('onboarding.sizeTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('onboarding.sizeIntro')}
      </ThemedText>
      <SegmentedControl
        options={SESSION_SIZES.map((value) => ({ value, label: String(value) }))}
        value={size}
        onChange={setSize}
        accessibilityLabel={t('onboarding.sizeTitle')}
      />
      <ThemedText variant="body" accessibilityLiveRegion="polite" style={styles.centered}>
        {t('onboarding.minutes', { count: estimateSessionMinutes(size) })}
      </ThemedText>
      {error}
    </StepFrame>
  );
}

/**
 * Onboarding, guest first (design/DESIGN.md §14): welcome, level and session size, all offline. Each choice is saved as
 * its step is passed, so closing the app halfway resumes with them.
 */
export function OnboardingScreen() {
  const { db } = useDatabase();
  const [start, setStart] = useState<Start | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadStartLevel(db), loadSessionSize(db), listTargetLanguages(db)]).then(
      ([level, size, languages]) => {
        if (!active) return;
        setStart({
          step: level === null ? 'welcome' : 'size',
          level: level ?? 'from-zero',
          size,
          language: languages.length === 1 ? languages[0] : null,
        });
      },
      (error: unknown) => {
        console.error('The earlier onboarding choices could not be read.', error);
        if (active) setStart({ step: 'welcome', level: 'from-zero', size: DEFAULT_SESSION_SIZE, language: null });
      },
    );
    return () => {
      active = false;
    };
  }, [db]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      {start !== null && <Steps start={start} />}
    </>
  );
}

const styles = StyleSheet.create({
  // Takes the room the text leaves, and never less than the mascot with some sky around it.
  sky: { flexGrow: 1, minHeight: sizes.mascotLg + space.s10 },
  centered: { textAlign: 'center' },
});
