import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { openWebPage } from '@/ui/open-web-page';
import { PressDown } from '@/ui/press-down';
import { creditsArt } from '@/ui/profile-art';
import { space, useTheme } from '@/ui/theme';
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

/** A small button that leaves for a web page, on a full-size touch target. */
function LinkButton({ label, hint, url }: { label: string; hint: string; url: string }) {
  const { colors, radius, size } = useTheme();
  return (
    <PressDown
      onPress={() => openWebPage(url)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      surfaceStyle={() => [styles.target, { minHeight: size.touchMin }]}
    >
      <View style={[styles.link, { backgroundColor: colors.primarySoft, borderColor: colors.border, borderRadius: radius.md }]}>
        <ThemedText variant="label" color="primaryText">
          {label}
        </ThemedText>
        <Image source={creditsArt.external} style={styles.external} />
      </View>
    </PressDown>
  );
}

/** One credited source: what it is, who to credit, its license and links to both. */
export function CreditEntry({ title, attribution, license, sourceUrl }: CreditEntryProps) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const links = [
    { label: t('credits.source'), url: sourceUrl },
    { label: t('credits.readLicense'), url: licensePage(license) },
  ];
  return (
    <View style={[styles.entry, { borderTopColor: colors.border }]}>
      <ThemedText variant="bodyStrong">{title}</ThemedText>
      {attribution !== undefined && (
        <ThemedText variant="label" color="textMuted">
          {attribution}
        </ThemedText>
      )}
      <View style={[styles.badge, { backgroundColor: colors.surfaceSunken, borderRadius: radius.sm }]}>
        <ThemedText variant="caption" color="textMuted" accessibilityLabel={t('credits.license', { license })}>
          {license}
        </ThemedText>
      </View>
      <View style={styles.links}>
        {links.map(({ label, url }) => url !== undefined && <LinkButton key={label} label={label} hint={title} url={url} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entry: { gap: space.s2, paddingTop: space.s4, paddingBottom: space.s2, borderTopWidth: StyleSheet.hairlineWidth },
  badge: { alignSelf: 'flex-start', paddingHorizontal: space.s2, paddingVertical: space.s1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.s2 },
  target: { justifyContent: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s3, paddingVertical: space.s2, borderWidth: 1 },
  external: { width: 14, height: 14 },
});
