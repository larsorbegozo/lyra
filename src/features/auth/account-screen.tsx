import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { recordTermsAcceptance } from '@/data/terms-acceptance';
import { IN_PLACE } from '@/features/navigation/screen-motion';
import { AccountHeader } from '@/features/profile/account-header';
import { openRestoreWhenWorthShowing } from '@/features/sync/restore-gate';
import { leaveAccount } from '@/features/sync/leave-account';
import type { SignOutResult } from '@/features/sync/leave-account';
import { requestSync } from '@/features/sync/syncer';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { Checkbox } from '@/ui/checkbox';
import { CodeField } from '@/ui/code-field';
import { MascotSlot } from '@/ui/mascot-slot';
import { authArt } from '@/ui/auth-art';
import { accountArt } from '@/ui/profile-art';
import { ProfilePage } from '@/ui/profile-page';
import { TextField } from '@/ui/text-field';
import { screenGutter, size, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CODE_LENGTH, looksLikeEmail, sendCode, verifyCode } from './auth-api';
import type { AuthClient } from './auth-api';
import { LegalLinks, TermsSentence } from './legal-links';
import { MINIMUM_AGE, TERMS_VERSION } from './terms';
import { useAuthRequest, useFailureText } from './use-auth-request';
import { SignInScene } from './sign-in-scene';
import { useAuthSession } from './use-auth-session';
import { useSupabaseClient } from './use-supabase-client';
import { useResendCooldown } from './use-resend-cooldown';

/** Where the learner is in signing in: typing an address, or typing the code sent to it. */
type Step = { name: 'email' } | { name: 'code'; email: string };

/** Called once a code signed someone in after they ticked the terms box. */
type OnTermsAccepted = (userId: string) => void;

/** The signed-out flow: an address and the terms, then the code emailed to the address. */
interface SignInProps {
  auth: AuthClient;
  onAccepted: OnTermsAccepted;
  /** What the address step says on top: a returning learner and the end of onboarding are greeted differently. */
  title?: string;
}

function SignIn({ auth, onAccepted, title }: SignInProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>({ name: 'email' });
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  // No code is asked for without it, so by the code step it is always ticked.
  const [accepted, setAccepted] = useState(false);
  const [termsMissing, setTermsMissing] = useState(false);
  const { failure, setFailure, busy, run } = useAuthRequest();
  const failureText = useFailureText();
  const cooldown = useResendCooldown();

  const send = (address: string) =>
    run(
      () => sendCode(auth, address),
      () => {
        setStep({ name: 'code', email: address });
        setCode('');
        cooldown.start();
      },
    );

  const submitEmail = () => {
    const address = email.trim();
    const validAddress = looksLikeEmail(address);
    if (!validAddress) setFailure('invalid-email');
    setTermsMissing(!accepted);
    // Nothing reaches the server before the box is ticked: sending a code already stores a new address there.
    if (validAddress && accepted) void send(address);
  };

  // A successful code needs no `onDone`: the session arrives through `onAuthStateChange` and the screen changes.
  const submitCode = (address: string, digits: string) => {
    if (digits.length < CODE_LENGTH) setFailure('short-code');
    else {
      // A code that did not work is cleared, so the next one can be typed straight away.
      const check = async () => {
        const result = await verifyCode(auth, address, digits);
        if (result.failure === null) onAccepted(result.userId);
        else setCode('');
        return result.failure;
      };
      void run(check, () => undefined);
    }
  };

  // The last digit sends the code at once; the button stays for whoever wants to press it.
  const typeCode = (address: string, digits: string) => {
    setCode(digits);
    setFailure(null);
    if (digits.length === CODE_LENGTH) submitCode(address, digits);
  };

  const error = failure === null ? undefined : failureText(failure);

  if (step.name === 'email') {
    return (
      <View style={styles.form}>
        <View style={styles.lyra}>
          <MascotSlot size="home" pose="curious" />
        </View>
        <View style={styles.heading}>
          <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
            {title ?? t('account.emailTitle')}
          </ThemedText>
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {t('account.emailIntro', { length: CODE_LENGTH })}
          </ThemedText>
        </View>
        <TextField
          label={t('account.emailLabel')}
          icon={authArt.mail}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setFailure(null);
          }}
          error={error}
          inputMode="email"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={submitEmail}
        />
        <Checkbox
          label={t('account.acceptTerms', { age: MINIMUM_AGE })}
          checked={accepted}
          onChange={(checked) => {
            setAccepted(checked);
            setTermsMissing(false);
          }}
          error={termsMissing ? t('account.errors.termsMissing') : undefined}
        >
          <TermsSentence
            age={MINIMUM_AGE}
            onPress={() => {
              setAccepted(!accepted);
              setTermsMissing(false);
            }}
          />
        </Checkbox>
        <Button variant="primary" label={busy ? t('account.sending') : t('account.sendCode')} onPress={submitEmail} />
      </View>
    );
  }

  const address = step.email;
  return (
    <View style={[styles.form, styles.codeStep]}>
      <View style={styles.heading}>
        <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
          {t('account.codeTitle')}
        </ThemedText>
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('account.codeIntro', { email: address, length: CODE_LENGTH })}
        </ThemedText>
      </View>
      <CodeField
        label={t('account.codeLabel')}
        value={code}
        onChangeText={(digits) => typeCode(address, digits)}
        length={CODE_LENGTH}
        error={error}
        autoFocus
      />
      <Button
        variant="primary"
        label={busy ? t('account.verifying') : t('account.verify')}
        onPress={() => submitCode(address, code)}
      />
      <Button
        variant="ghost"
        label={
          cooldown.secondsLeft > 0 ? t('account.resendIn', { count: cooldown.secondsLeft }) : t('account.resend')
        }
        // Not disabled: it explains itself with the seconds left, and a tap in the meantime does nothing.
        onPress={() => cooldown.secondsLeft === 0 && void send(address)}
      />
      <Button
        variant="ghost"
        label={t('account.otherEmail')}
        onPress={() => {
          setStep({ name: 'email' });
          setFailure(null);
        }}
      />
    </View>
  );
}

/** Signs out, taking the account's progress off the phone; `discardUnsaved` does it even if not all of it was saved. */
type OnSignOut = (userId: string, discardUnsaved: boolean) => Promise<SignOutResult>;

function SignedIn({ userId, onSignOut }: { userId: string; onSignOut: OnSignOut }) {
  const { t } = useTranslation();
  const failureText = useFailureText();
  const [result, setResult] = useState<SignOutResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const leave = async (discardUnsaved: boolean) => {
    if (busy) return;
    setBusy(true);
    setResult(null);
    setConfirming(false);
    const outcome = await onSignOut(userId, discardUnsaved).catch((error: unknown): SignOutResult => {
      console.error('Signing out did not finish.', error);
      return 'unknown';
    });
    setResult(outcome);
    setBusy(false);
  };
  return (
    <View style={styles.signedInPage}>
      <Card>
        <View style={styles.signedIn}>
          <Image source={accountArt.check.source} style={accountArt.check} />
          <View style={styles.signedInText}>
            <ThemedText variant="heading" accessibilityRole="header">
              {t('account.signedInTitle')}
            </ThemedText>
            <ThemedText variant="body" color="textMuted">
              {t('account.syncSoon')}
            </ThemedText>
          </View>
        </View>
      </Card>
      <LegalLinks />
      <View style={styles.signOut}>
        {result !== null && result !== 'signed-out' && (
          <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite" style={styles.centered}>
            {result === 'not-saved' ? t('account.signOutNotSaved') : failureText(result)}
          </ThemedText>
        )}
        <Button variant="secondary" label={t(busy ? 'account.signingOut' : 'account.signOut')} onPress={() => void leave(false)} />
        <ThemedText variant="caption" color="textMuted" style={styles.centered}>
          {t('account.signOutNote')}
        </ThemedText>
        {result === 'not-saved' && (
          <Button
            variant="ghost"
            label={t(confirming ? 'account.signOutLoseConfirm' : 'account.signOutLose')}
            onPress={() => (confirming ? void leave(true) : setConfirming(true))}
          />
        )}
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/delete-account')} style={styles.delete}>
        <ThemedText variant="bodyStrong" color="wrong" style={styles.centered}>
          {t('account.delete')}
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** What the account screen shows for a given Supabase Auth client. Separate from the screen so tests can pass a fake. */
export function AccountView({ auth, onAccepted, onSignOut, title }: SignInProps & { onSignOut: OnSignOut }) {
  const { t } = useTranslation();
  const session = useAuthSession(auth);
  if (session.status === 'loading') {
    return (
      <ThemedText variant="body" color="textMuted">
        {t('account.loading')}
      </ThemedText>
    );
  }
  return session.status === 'signedIn' ? <SignedIn userId={session.userId} onSignOut={onSignOut} /> : <SignIn auth={auth} onAccepted={onAccepted} title={title} />;
}

/**
 * The account card wired to this phone: signing in always goes through the terms checkbox, and the acceptance is saved.
 * Every place that offers an account renders this, never `AccountView` on its own.
 */
export function AccountPanel({ title }: { title?: string }) {
  const { t } = useTranslation();
  const client = useSupabaseClient();
  const { db } = useDatabase();
  // Not awaited by the form: signing in has already happened. The sync pass then sends it ahead of any answers.
  const saveAcceptance = (userId: string) => {
    recordTermsAcceptance(db, userId, TERMS_VERSION, new Date())
      .then(requestSync)
      .catch((error: unknown) => console.warn('The terms acceptance could not be saved.', error));
    // The first sync of this sign-in: its own screen unless it is over in a blink (design/DESIGN.md §14).
    void openRestoreWhenWorthShowing(() => router.push({ pathname: '/restoring', params: IN_PLACE }));
  };
  return client === null ? (
    <ThemedText variant="body" color="textMuted">
      {t('account.unavailable')}
    </ThemedText>
  ) : (
    <AccountView
      auth={client.auth}
      onAccepted={saveAcceptance}
      onSignOut={(userId, discardUnsaved) => leaveAccount(client, db, userId, { discardUnsaved })}
      title={title}
    />
  );
}

/**
 * Account (design/DESIGN.md §14). Signing in is optional, never needed to study, and uses an emailed code instead of a
 * password. Signed out it has the sign-in look; signed in, Perfil's. Reached from Perfil and from the welcome.
 */
export function AccountScreen() {
  const { t } = useTranslation();
  const client = useSupabaseClient();
  const session = useAuthSession(client?.auth ?? null);
  const { from } = useLocalSearchParams<{ from?: 'welcome' }>();
  const close = () => router.back();
  if (client === null || session.status === 'signedIn') {
    return (
      <ProfilePage title={t('account.title')} closeLabel={t('account.close')} onClose={close} contentStyle={styles.body} clouds={session.status !== 'signedIn'}>
        {session.status === 'signedIn' && <AccountHeader email={session.email} />}
        <AccountPanel />
      </ProfilePage>
    );
  }
  return (
    <SignInScene close={{ label: t('account.close'), onPress: close }}>
      <AccountPanel title={t('account.welcomeBackTitle')} />
      {/* One code both creates an account and signs in: "Regístrate" goes back to the welcome under this screen. */}
      {from === 'welcome' && (
        <Pressable accessibilityRole="link" onPress={close} style={styles.register}>
          <ThemedText variant="body" style={styles.centered}>
            {t('account.noAccount')}{' '}
            <ThemedText variant="body" color="primaryText">
              {t('account.register')}
            </ThemedText>
          </ThemedText>
        </Pressable>
      )}
    </SignInScene>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.s6, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  signedIn: { flexDirection: 'row', gap: space.s3 },
  signedInText: { flex: 1, gap: space.s2 },
  signedInPage: { gap: space.s6 },
  signOut: { gap: space.s2 },
  delete: { minHeight: size.touchMin, justifyContent: 'center' },
  form: { gap: space.s6 },
  heading: { gap: space.s2 },
  lyra: { alignItems: 'center' },
  // Without her, the title starts below the close button.
  codeStep: { paddingTop: size.touchMin + space.s8 },
  register: { minHeight: size.touchMin, justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
