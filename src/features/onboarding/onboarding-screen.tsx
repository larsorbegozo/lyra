import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SupabaseClient } from '@supabase/supabase-js';

import { DEFAULT_SESSION_SIZE, FIRST_SESSION_SIZE } from '@/core/session';
import type { SessionSize, StartLevel } from '@/core/session';
import {
  loadChosenSessionSize,
  loadOnboardingDone,
  loadStartLevel,
  saveOnboardingDone,
  saveSessionSize,
  saveStartLevel,
} from '@/data/settings-repository';
import { listTargetLanguages } from '@/data/word-repository';
import { useAuthSession } from '@/features/auth/use-auth-session';
import { useSupabaseClient } from '@/features/auth/use-supabase-client';
import { StudySessionScreen } from '@/features/games/study-session-screen';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { ThemedText } from '@/ui/themed-text';

import { SaveProgress } from './save-progress';
import { StepFrame } from './step-frame';
import { LevelChoice, SizeChoice, Welcome } from './steps';

type Step = 'welcome' | 'level' | 'size' | 'session' | 'offer';
/** Where Android back and the chevron go. Null on the first step, and on the offer, which can only be left forwards. */
const PREVIOUS: Record<Step, Step | null> = {
  welcome: null,
  level: 'welcome',
  size: 'level',
  session: 'size',
  offer: null,
};

/** Onboarding is behind: Home takes its place. */
const leave = () => router.replace('/');

/** What was chosen before (the app may have been closed halfway), and what there is to learn. */
interface Start {
  step: Step;
  level: StartLevel;
  size: SessionSize;
  /** The only language there is to learn, or null when there is none or more than one. */
  language: string | null;
}

const FRESH: Start = { step: 'welcome', level: 'from-zero', size: DEFAULT_SESSION_SIZE, language: null };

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

  // Also called as the first session's results show: closing the app there must not start onboarding over.
  const finishOnboarding = useCallback(() => {
    saveOnboardingDone(db, new Date()).catch((error: unknown) =>
      console.error('The end of onboarding could not be saved.', error),
    );
  }, [db]);

  // A returning learner signs in on Cuenta, which opens over this screen: they are done, and leave once they are back.
  const onSignIn = useCallback(() => {
    signedIn.current = true;
    finishOnboarding();
  }, [finishOnboarding]);
  useFocusEffect(
    useCallback(() => {
      if (signedIn.current) leave();
    }, []),
  );

  // Android back goes one step back; on the first step it does what it always does, and on the offer it skips it.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        const previous = PREVIOUS[step];
        if (previous !== null) setStep(previous);
        if (step === 'offer') leave();
        return previous !== null || step === 'offer';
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
  const saveLevel = () => save(() => saveStartLevel(db, level, new Date()), () => setStep('size'));
  const saveSize = () => save(() => saveSessionSize(db, size, new Date()), () => setStep('session'));

  if (step === 'session') {
    return (
      <StudySessionScreen
        guided={{
          size: FIRST_SESSION_SIZE,
          onClose: () => setStep('size'),
          onResults: finishOnboarding,
          // A build without Supabase has no account to offer.
          onContinue: client === null ? leave : () => setStep('offer'),
        }}
      />
    );
  }
  if (step === 'offer' && client !== null) return <SaveProgress client={client} onLeave={leave} />;

  const previous = PREVIOUS[step];
  const shown = step === 'level' || step === 'size' ? step : 'welcome';
  const actions = {
    welcome: (
      <>
        <Button variant="primary" label={t('onboarding.start')} onPress={() => setStep('level')} />
        <Button variant="ghost" label={t('onboarding.haveAccount')} onPress={() => router.push('/account')} />
      </>
    ),
    level: <Button variant="primary" label={t('onboarding.next')} onPress={saveLevel} />,
    size: <Button variant="primary" label={t('onboarding.finish')} onPress={saveSize} />,
  }[shown];

  return (
    <>
      {client !== null && step === 'welcome' && <SignInWatcher client={client} onSignIn={onSignIn} />}
      <StepFrame key={step} onBack={previous === null ? undefined : () => setStep(previous)} actions={actions}>
        {step === 'welcome' && <Welcome />}
        {step === 'level' && <LevelChoice language={start.language} value={level} onChange={setLevel} />}
        {step === 'size' && <SizeChoice value={size} onChange={setSize} />}
        {failed && (
          <ThemedText variant="body" color="wrong" accessibilityLiveRegion="polite">
            {t('onboarding.saveFailed')}
          </ThemedText>
        )}
      </StepFrame>
    </>
  );
}

/** Where to start: someone who closed the app during the first session goes back to it. */
function resumeAt(done: boolean, level: StartLevel | null, size: SessionSize | null): Step {
  if (level === null) return 'welcome';
  return !done && size !== null ? 'session' : 'size';
}

/**
 * Onboarding, guest first (design/DESIGN.md §14): welcome, level, session size, a first session and the offer of an
 * account, offline up to that offer. Each choice is saved as its step is passed, so closing the app halfway resumes
 * with them.
 */
export function OnboardingScreen() {
  const { db } = useDatabase();
  const [start, setStart] = useState<Start | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadOnboardingDone(db), loadStartLevel(db), loadChosenSessionSize(db), listTargetLanguages(db)]).then(
      ([done, level, size, languages]) => {
        if (!active) return;
        setStart({
          step: resumeAt(done, level, size),
          level: level ?? FRESH.level,
          size: size ?? FRESH.size,
          language: languages.length === 1 ? languages[0] : null,
        });
      },
      (error: unknown) => {
        console.error('The earlier onboarding choices could not be read.', error);
        if (active) setStart(FRESH);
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
