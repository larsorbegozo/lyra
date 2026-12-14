import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useDatabase } from '@/features/startup/database-provider';
import { DriftingClouds, Twinkle } from '@/ui/ambient-art';
import { FitText } from '@/ui/fit-text';
import { accountArt } from '@/ui/profile-art';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useLoop } from '@/ui/use-loop';

import { Avatar } from './avatar';
import { useAvatarLook, useProfile } from './use-profile';

const AVATAR = 106;
const HEADER_HEIGHT = 112;
const CLOUDS = [
  { size: 0.34, at: -0.09, top: 20 },
  { size: 0.31, at: 0.726, top: 71 },
];

/** The top of Cuenta (design/DESIGN.md §14): the learner's avatar between two clouds, then their name and address. */
export function AccountHeader({ email }: { email: string }) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const { width } = useWindowDimensions();
  const profile = useProfile(db);
  const look = useAvatarLook(profile);
  const name = profile.status === 'ready' ? profile.data.name : '';
  const sparkle = useLoop(3000);

  return (
    <View style={styles.header}>
      {/* As wide as the screen, past the page's gutter, so the clouds come in from its edges. */}
      <View style={[styles.sky, { width }]}>
        <DriftingClouds source={accountArt.cloud} width={width} clouds={CLOUDS} ms={30000} />
        <Twinkle time={sparkle} cycles={1} low={0.16} style={[styles.sparkles, { left: width / 2 + 56 }]}>
          <Image source={accountArt.sparkles.source} style={accountArt.sparkles} />
        </Twinkle>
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
