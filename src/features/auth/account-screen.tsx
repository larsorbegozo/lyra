import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getSupabase } from '@/data/supabase';
import { Button } from '@/ui/button';
import { CodeField } from '@/ui/code-field';
import { ScreenHeader } from '@/ui/screen-header';
import { TextField } from '@/ui/text-field';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CODE_LENGTH, looksLikeEmail, sendCode, signOut, verifyCode } from './auth-api';
import type { AuthClient, AuthFailure } from './auth-api';
import { useAuthSession } from './use-auth-session';
import { useResendCooldown } from './use-resend-cooldown';

/** What the screen can tell the learner: a failure from Supabase, or a code that is not complete yet. */
type Failure = AuthFailure | 'short-code';

const FAILURE_KEYS = {
  'short-code': 'account.errors.shortCode',
  'invalid-email': 'account.errors.invalidEmail',
  'wrong-code': 'account.errors.wrongCode',
  'rate-limited': 'account.errors.rateLimited',
  network: 'account.errors.network',
  server: 'account.errors.server',
  unknown: 'account.errors.unknown',
} as const satisfies Record<Failure, string>;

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

/** The signed-out flow: an address, then the code emailed to it. */
function SignIn({ auth }: { auth: AuthClient }) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>({ name: 'email' });
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const cooldown = useResendCooldown();

  /** Runs one request: ignores a second tap while it is out, and keeps the failure to show under the field. */
  async function run(request: () => Promise<AuthFailure | null>, onDone: () => void) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    const result = await request();
    setBusy(false);
    if (result === null) onDone();
    else setFailure(result);
  }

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
    if (!looksLikeEmail(address)) setFailure('invalid-email');
    else void send(address);
  };

  // A successful code needs no `onDone`: the session arrives through `onAuthStateChange` and the screen changes.
  const submitCode = (address: string, digits: string) => {
    if (digits.length < CODE_LENGTH) setFailure('short-code');
    else {
      // A code that did not work is cleared, so the next one can be typed straight away.
      const check = async () => {
        const result = await verifyCode(auth, address, digits);
        if (result !== null) setCode('');
        return result;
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
    </Card>
  );
}

/** What the account screen shows for a given Supabase Auth client. Separate from the screen so tests can pass a fake. */
export function AccountView({ auth }: { auth: AuthClient }) {
  const { t } = useTranslation();
  const session = useAuthSession(auth);
  if (session.status === 'loading') {
    return (
      <ThemedText variant="body" color="textMuted">
        {t('account.loading')}
      </ThemedText>
    );
  }
  return session.status === 'signedIn' ? <SignedIn auth={auth} email={session.email} /> : <SignIn auth={auth} />;
}

/** The auth client, or null when the app was built without its Supabase settings (study still works without it). */
function useAuthClient(): AuthClient | null {
  return useMemo(() => {
    try {
      return getSupabase().auth;
    } catch (error) {
      console.error('Sign-in is unavailable.', error);
      return null;
    }
  }, []);
}

/**
 * Account (design/DESIGN.md §14): "Guardar mi progreso". Signing in is optional, never needed to study, and uses an
 * emailed code instead of a password. Reached from the Cuenta button on Home.
 */
export function AccountScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const auth = useAuthClient();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + space.s6 }]}
      >
        <ScreenHeader title={t('account.title')} closeLabel={t('account.close')} onClose={() => router.back()} />
        <View style={styles.body}>
          {auth === null ? (
            <ThemedText variant="body" color="textMuted">
              {t('account.unavailable')}
            </ThemedText>
          ) : (
            <AccountView auth={auth} />
          )}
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
