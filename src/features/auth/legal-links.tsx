import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';

import { PRIVACY_URL, TERMS_URL } from './terms';

function open(url: string) {
  WebBrowser.openBrowserAsync(url).catch((error: unknown) => console.warn(`Could not open ${url}.`, error));
}

/** The two legal pages, each its own full-size button, opened in the phone's in-app browser. */
export function LegalLinks() {
  const { t } = useTranslation();
  return (
    // One block, so the pair reads together instead of taking the card's spacing between them.
    <View>
      <Button variant="ghost" label={t('account.termsLink')} onPress={() => open(TERMS_URL)} />
      <Button variant="ghost" label={t('account.privacyLink')} onPress={() => open(PRIVACY_URL)} />
    </View>
  );
}
