import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useDatabase } from '@/features/startup/database-provider';
import { FitText } from '@/ui/fit-text';
import { accountArt } from '@/ui/profile-art';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { Avatar } from './avatar';
import { useAvatarLook, useProfile } from './use-profile';

const AVATAR = 106;
const HEADER_HEIGHT = 112;
/** The clouds' width over their height. */
const CLOUD_RATIO = 82 / 24;

/** The top of Cuenta (design/DESIGN.md §14): the learner's avatar between two clouds, then their name and address. */
export function AccountHeader({ email }: { email: string }) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { width } = useWindowDimensions();
  const profile = useProfile(db);
  const look = useAvatarLook(profile);
  const name = profile.status === 'ready' ? profile.data.name : '';
  const cloud = (share: number) => ({ position: 'absolute' as const, width: width * share, height: (width * share) / CLOUD_RATIO });

  return (
    <View style={styles.header}>
      {/* As wide as the screen, past the page's gutter, so the clouds come in from its edges. */}
      <View style={[styles.sky, { width }]}>
        <Image source={accountArt.cloud} style={[cloud(0.34), { left: -width * 0.09, top: 20 }]} />
        <Image source={accountArt.cloud} style={[cloud(0.31), { right: -width * 0.036, top: 71 }]} />
        <Image source={accountArt.sparkles.source} style={[accountArt.sparkles, styles.sparkles, { left: width / 2 + 56 }]} />
        <Avatar look={look} size={AVATAR} ring />
      </View>
      <FitText variant="display" accessibilityRole="header" style={styles.line}>
        {name === '' ? t('profile.noName') : name}
      </FitText>
      <ThemedText variant="bodyStrong" color="textMuted" style={styles.line}>
        {email}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: space.s1, marginHorizontal: -screenGutter },
  sky: { height: HEADER_HEIGHT, alignItems: 'center', overflow: 'hidden' },
  sparkles: { position: 'absolute', top: 3 },
  line: { textAlign: 'center', paddingHorizontal: screenGutter },
});
