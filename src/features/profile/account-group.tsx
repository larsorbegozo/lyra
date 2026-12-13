import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useSignedInEmail } from '@/features/auth/use-signed-in-email';
import { Button } from '@/ui/button';
import { profileArt } from '@/ui/profile-art';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const openAccount = () => router.push('/account');

/**
 * "Tu cuenta" (design/DESIGN.md §14 Profile): signed in, a row with the address; signed out, an invitation to save the
 * progress. Both open Cuenta, which does the signing in and out.
 */
export function AccountGroup() {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const email = useSignedInEmail();
  return (
    <>
      {email !== null ? (
        <RowGroup title={t('profile.sectionAccount')}>
          <SettingRow art={profileArt.account} title={t('profile.account')} note={email} onPress={openAccount} chevron />
        </RowGroup>
      ) : (
        <View style={styles.invitation}>
          <ThemedText variant="heading" accessibilityRole="header" style={styles.title}>
            {t('profile.sectionAccount')}
          </ThemedText>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl }]}>
            <ThemedText variant="heading">{t('profile.accountCta')}</ThemedText>
            <ThemedText variant="body" color="textMuted">
              {t('profile.accountCtaNote')}
            </ThemedText>
            <Button variant="primary" label={t('profile.accountEnter')} onPress={openAccount} />
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  invitation: { gap: space.s2 },
  title: { marginHorizontal: space.s1 },
  card: { gap: space.s2, padding: space.s4, borderWidth: 1 },
});
