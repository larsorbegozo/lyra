import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';
import { openWebPage } from '@/ui/open-web-page';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { licensePage } from './app-credits';

interface CreditEntryProps {
  /** What was taken from this source, or the name of the asset. */
  title: string;
  /** The attribution the license asks for, shown word for word. */
  attribution?: string;
  license: string;
  sourceUrl?: string;
}

/** One credited source: what it is, who to credit, its license and links to both. */
export function CreditEntry({ title, attribution, license, sourceUrl }: CreditEntryProps) {
  const { t } = useTranslation();
  const licenseUrl = licensePage(license);
  return (
    <View style={styles.entry}>
      <ThemedText variant="bodyStrong">{title}</ThemedText>
      {attribution !== undefined && <ThemedText variant="body">{attribution}</ThemedText>}
      <ThemedText variant="caption" color="textMuted">
        {t('credits.license', { license })}
      </ThemedText>
      <View style={styles.links}>
        {sourceUrl !== undefined && (
          <Button
            variant="ghost"
            label={t('credits.source')}
            accessibilityHint={title}
            onPress={() => openWebPage(sourceUrl)}
          />
        )}
        {licenseUrl !== undefined && (
          <Button
            variant="ghost"
            label={t('credits.readLicense')}
            accessibilityHint={title}
            onPress={() => openWebPage(licenseUrl)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entry: { gap: space.s1 },
  // A ghost button pads its label; pull the row back so the labels line up with the text above.
  links: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.s6 },
});
