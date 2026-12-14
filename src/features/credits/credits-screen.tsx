import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { listPackCredits } from '@/data/word-repository';
import type { PackCredits } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { hasLanguageName } from '@/i18n/language-name';
import { creditsArt } from '@/ui/profile-art';
import { ProfilePage } from '@/ui/profile-page';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { FONT_CREDITS, isShareAlike } from './app-credits';
import { CreditEntry } from './credit-entry';
import { CreditSection } from './credit-section';

/** The section that stands for the app itself; a pack's is its id. */
const APP = 'app';

/** A closing line of a section, under its own hairline. */
function Note({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.note, { borderTopColor: colors.border }]}>
      <ThemedText variant="label" color="textMuted">
        {children}
      </ThemedText>
    </View>
  );
}

function PackSection({ pack, open, onToggle }: { pack: PackCredits; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  const { targetLanguage, sources } = pack;
  const title = hasLanguageName(targetLanguage)
    ? t('credits.pack', { language: t(`languages.${targetLanguage}`) })
    : t('credits.otherPack', { code: targetLanguage });
  const shared = sources.find((source) => source.kind === 'word-list' && isShareAlike(source.license));
  return (
    <CreditSection art={creditsArt.book} title={title} open={open} onToggle={onToggle}>
      {sources.map((source, index) => (
        <CreditEntry
          key={index}
          title={t(`credits.kind.${source.kind}`)}
          attribution={source.attribution}
          license={source.license}
          sourceUrl={source.url}
        />
      ))}
      {shared !== undefined && <Note>{t('credits.shareAlike', { license: shared.license })}</Note>}
    </CreditSection>
  );
}

/**
 * Credits (design/DESIGN.md §14): every source the app ships with its license and attribution, one section open at a
 * time. The packs' records come from the installed packs themselves, so a new pack is credited without a change here.
 * Works offline; only the links need a connection.
 */
export function CreditsScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(() => listPackCredits(db), [db]);
  const packs = useFocusLoad(load, 'The credits');
  // Undefined until the learner chooses: the first pack is open.
  const [chosen, setChosen] = useState<string | null>();
  const open = chosen === undefined && packs.status === 'ready' ? packs.data[0]?.packId : chosen;
  const toggle = (id: string) => () => setChosen(open === id ? null : id);

  return (
    <ProfilePage title={t('credits.title')} closeLabel={t('credits.back')} onClose={() => router.back()} contentStyle={styles.content}>
      <View style={styles.hero}>
        <Image source={creditsArt.lantern} style={styles.lantern} />
        <View style={styles.heroText}>
          <ThemedText variant="title" accessibilityRole="header">
            {t('credits.heading')}
          </ThemedText>
          <ThemedText variant="label" color="textMuted">
            {t('credits.intro')}
          </ThemedText>
        </View>
      </View>
      {packs.status === 'loading' && (
        <ThemedText variant="body" color="textMuted">
          {t('credits.loading')}
        </ThemedText>
      )}
      {packs.status === 'failed' && <ThemedText variant="body">{t('credits.failed')}</ThemedText>}
      {packs.status === 'ready' &&
        packs.data.map((pack) => <PackSection key={pack.packId} pack={pack} open={open === pack.packId} onToggle={toggle(pack.packId)} />)}
      <CreditSection art={creditsArt.settings} title={t('credits.app')} open={open === APP} onToggle={toggle(APP)}>
        {FONT_CREDITS.map((font) => (
          <CreditEntry
            key={font.name}
            title={t('credits.font', { name: font.name })}
            attribution={font.copyright}
            license={font.license}
            sourceUrl={font.url}
          />
        ))}
        <Note>{`${t('credits.icons')}\n${t('credits.sounds')}`}</Note>
      </CreditSection>
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.s4, paddingBottom: space.s2 },
  lantern: { width: 49, height: 61 },
  heroText: { flex: 1, gap: space.s1 },
  note: { paddingTop: space.s4, borderTopWidth: StyleSheet.hairlineWidth },
});
