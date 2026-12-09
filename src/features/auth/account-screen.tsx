import { router } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { recordTermsAcceptance } from '@/data/terms-acceptance';
import { IN_PLACE } from '@/features/navigation/screen-motion';
import { openRestoreWhenWorthShowing } from '@/features/sync/restore-gate';
import { requestSync } from '@/features/sync/syncer';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/checkbox';
import { CodeField } from '@/ui/code-field';
import { ScreenHeader } from '@/ui/screen-header';
import { TextField } from '@/ui/text-field';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CODE_LENGTH, looksLikeEmail, sendCode, signOut, verifyCode } from './auth-api';
import type { AuthClient, AuthFailure } from './auth-api';
import { LegalLinks } from './legal-links';
import { MINIMUM_AGE, TERMS_VERSION } from './terms';
import { FAILURE_KEYS, useAuthRequest } from './use-auth-request';
import { useAuthSession } from './use-auth-session';
import { useSupabaseClient } from './use-supabase-client';
import { useResendCooldown } from './use-resend-cooldown';

/** Where the learner is in signing in: typing an address, or typing the code sent to it. */
type Step = { name: 'email' } | { name: 'code'; email: string };

function Card({ children }: { children: ReactNode }) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={[styles.card, elevation[1], { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      {children}
    </View>
  );
}

/** Called once a code signed someone in after they ticked the terms box. */
type OnTermsAccepted = (userId: string) => void;

/** The signed-out flow: an address and the terms, then the code emailed to the address. */
function SignIn({ auth, onAccepted }: { auth: AuthClient; onAccepted: OnTermsAccepted }) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>({ name: 'email' });
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  // No code is asked for without it, so by the code step it is always ticked.
  const [accepted, setAccepted] = useState(false);
  const [termsMissing, setTermsMissing] = useState(false);
  const { failure, setFailure, busy, run } = useAuthRequest();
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

  const error = failure === null ? undefined : t(FAILURE_KEYS[failure], { length: CODE_LENGTH });

  if (step.name === 'email') {
    return (
      <Card>
        <ThemedText variant="title" accessibilityRole="header">
          {t('account.emailTitle')}
        </ThemedText>
        <ThemedText variant="body" color="textMuted">
          {t('account.emailIntro', { length: CODE_LENGTH })}
        </ThemedText>
        <TextField
          label={t('account.emailLabel')}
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
        />
        <LegalLinks />
        <Button variant="primary" label={busy ? t('account.sending') : t('account.sendCode')} onPress={submitEmail} />
      </Card>
    );
  }

  const address = step.email;
  return (
    <Card>
      <ThemedText variant="title" accessibilityRole="header">
        {t('account.codeTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('account.codeIntro', { email: address, length: CODE_LENGTH })}
      </ThemedText>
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
    </Card>
  );
}

function SignedIn({ auth, email }: { auth: AuthClient; email: string }) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  return (
    <Card>
      <ThemedText variant="title" accessibilityRole="header">
        {t('account.signedInTitle')}
      </ThemedText>
      <ThemedText variant="body">{t('account.signedInAs', { email })}</ThemedText>
      <ThemedText variant="caption" color="textMuted">
        {t('account.syncSoon')}
      </ThemedText>
      {failure !== null && (
        <ThemedText variant="caption" color="wrong" accessibilityLiveRegion="polite">
          {t(FAILURE_KEYS[failure])}
        </ThemedText>
      )}
      <Button variant="secondary" label={t('account.signOut')} onPress={() => void signOut(auth).then(setFailure)} />
      <ThemedText variant="caption" color="textMuted">
        {t('account.signOutNote')}
      </ThemedText>
      <LegalLinks />
      <Button variant="ghost" label={t('account.delete')} onPress={() => router.push('/delete-account')} />
    </Card>
  );
}

/** What the account screen shows for a given Supabase Auth client. Separate from the screen so tests can pass a fake. */
export function AccountView({ auth, onAccepted }: { auth: AuthClient; onAccepted: OnTermsAccepted }) {
  const { t } = useTranslation();
  const session = useAuthSession(auth);
  if (session.status === 'loading') {
    return (
      <ThemedText variant="body" color="textMuted">
        {t('account.loading')}
      </ThemedText>
    );
  }
  return session.status === 'signedIn' ? <SignedIn auth={auth} email={session.email} /> : <SignIn auth={auth} onAccepted={onAccepted} />;
}

/**
 * The account card wired to this phone: signing in always goes through the terms checkbox, and the acceptance is saved.
 * Every place that offers an account renders this, never `AccountView` on its own.
 */
export function AccountPanel() {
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
    <AccountView auth={client.auth} onAccepted={saveAcceptance} />
  );
}

/**
 * Account (design/DESIGN.md §14): "Guardar mi progreso". Signing in is optional, never needed to study, and uses an
 * emailed code instead of a password. Reached from the Cuenta button on Home.
 */
export function AccountScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + space.s6 }]}
      >
        <ScreenHeader title={t('account.title')} closeLabel={t('account.close')} onClose={() => router.back()} />
        <View style={styles.body}>
          <AccountPanel />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6 },
  body: { paddingHorizontal: screenGutter },
  card: { gap: space.s4, padding: space.s6 },
});
