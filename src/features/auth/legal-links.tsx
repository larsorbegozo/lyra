import { StyleSheet, View } from 'react-native';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';
import { openWebPage } from '@/ui/open-web-page';
import { ThemedText } from '@/ui/themed-text';

import { legalUrl } from './terms';

/** The two legal pages, each its own full-size button, opened in the phone's in-app browser. */
export function LegalLinks() {
  const { t, i18n } = useTranslation();
  return (
    // One block, so the pair reads together instead of taking the card's spacing between them.
    <View>
      <Button variant="ghost" label={t('account.termsLink')} onPress={() => openWebPage(legalUrl('terms', i18n.language))} />
      <Button variant="ghost" label={t('account.privacyLink')} onPress={() => openWebPage(legalUrl('privacy', i18n.language))} />
    </View>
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
