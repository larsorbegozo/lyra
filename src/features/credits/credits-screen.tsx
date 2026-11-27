import { router } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listPackCredits } from '@/data/word-repository';
import type { PackCredits } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { hasLanguageName } from '@/i18n/language-name';
import { Card } from '@/ui/card';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { FONT_CREDITS, isShareAlike } from './app-credits';
import { CreditEntry } from './credit-entry';

function PackCard({ pack }: { pack: PackCredits }) {
  const { t } = useTranslation();
  const { targetLanguage, sources } = pack;
  const title = hasLanguageName(targetLanguage)
    ? t('credits.pack', { language: t(`languages.${targetLanguage}`) })
    : t('credits.otherPack', { code: targetLanguage });
  const shared = sources.find((source) => source.kind === 'word-list' && isShareAlike(source.license));
  return (
    <Card title={title}>
      {sources.map((source, index) => (
        <CreditEntry
          key={index}
          title={t(`credits.kind.${source.kind}`)}
          attribution={source.attribution}
          license={source.license}
          sourceUrl={source.url}
        />
      ))}
      {shared !== undefined && (
        <ThemedText variant="caption" color="textMuted">
          {t('credits.shareAlike', { license: shared.license })}
        </ThemedText>
      )}
    </Card>
  );
}

/**
 * Credits (design/DESIGN.md §14): every source the app ships with its license and attribution. The packs' records come
 * from the installed packs themselves, so a new pack is credited without a change here. Works offline; only the links
 * need a connection.
 */
export function CreditsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(() => listPackCredits(db), [db]);
  const packs = useFocusLoad(load, 'The credits');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('credits.title')} closeLabel={t('credits.back')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        <ThemedText variant="body" color="textMuted">
          {t('credits.intro')}
        </ThemedText>
        {packs.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('credits.loading')}
          </ThemedText>
        )}
        {packs.status === 'failed' && <ThemedText variant="body">{t('credits.failed')}</ThemedText>}
        {packs.status === 'ready' && packs.data.map((pack) => <PackCard key={pack.packId} pack={pack} />)}
        <Card title={t('credits.app')}>
          {FONT_CREDITS.map((font) => (
            <CreditEntry
              key={font.name}
              title={t('credits.font', { name: font.name })}
              attribution={font.copyright}
              license={font.license}
              sourceUrl={font.url}
            />
          ))}
          <ThemedText variant="body">{t('credits.icons')}</ThemedText>
          <ThemedText variant="body">{t('credits.sounds')}</ThemedText>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
});
