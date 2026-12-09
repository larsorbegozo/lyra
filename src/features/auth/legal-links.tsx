import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';
import { openWebPage } from '@/ui/open-web-page';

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
