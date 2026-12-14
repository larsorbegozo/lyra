import { StyleSheet } from 'react-native';
import { Trans, useTranslation } from 'react-i18next';

import { openWebPage } from '@/ui/open-web-page';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { ThemedText } from '@/ui/themed-text';

import { legalUrl } from './terms';

/** The two legal pages, a row each, opened in the phone's in-app browser. */
export function LegalLinks() {
  const { t, i18n } = useTranslation();
  return (
    <RowGroup title={t('account.legalTitle')}>
      <SettingRow title={t('account.termsLink')} onPress={() => openWebPage(legalUrl('terms', i18n.language))} chevron />
      <SettingRow title={t('account.privacyLink')} onPress={() => openWebPage(legalUrl('privacy', i18n.language))} chevron />
    </RowGroup>
  );
}

/** The sentence agreed to, with each page as a link inside it (the sign-in form). */
export function TermsSentence({ age, onPress }: { age: number; onPress: () => void }) {
  const { i18n } = useTranslation();
  const link = (page: 'terms' | 'privacy') => (
    <ThemedText
      variant="caption"
      color="primaryText"
      accessibilityRole="link"
      onPress={() => openWebPage(legalUrl(page, i18n.language))}
      style={styles.link}
    />
  );
  return (
    // A tap beside the links ticks the box, as on any checkbox.
    <ThemedText variant="caption" onPress={onPress} style={styles.sentence}>
      <Trans i18nKey="account.acceptTermsLinked" values={{ age }} components={{ terms: link('terms'), privacy: link('privacy') }} />
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  sentence: { flex: 1 },
  link: { textDecorationLine: 'underline' },
});
