import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FitText } from '@/ui/fit-text';
import { PressDown } from '@/ui/press-down';
import { profileBannerFade, screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import cabin from '../../../assets/profile/cabin.png';

import { Avatar } from './avatar';
import type { AvatarLook } from './avatar-drawing';

/** The banner's width over its height. */
const BANNER_RATIO = 2.5;
/** The avatar's share of the screen width. */
const AVATAR_SHARE = 0.36;

interface ProfileHeaderProps {
  look: AvatarLook;
  /** Empty before the learner wrote one. */
  name: string;
  /** "Aprendiendo inglés desde diciembre de 2026", or null before there is a language or an answer. */
  since: string | null;
  onEdit: () => void;
}

/**
 * The top of Perfil (design/DESIGN.md §14 Profile): the cabin banner with the avatar on it, then the name and a line
 * about the learner. The banner, the avatar and the name open the sheet that edits them.
 */
export function ProfileHeader({ look, name, since, onEdit }: ProfileHeaderProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();

  return (
    <View style={styles.header}>
      <PressDown
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={t('profile.edit')}
        surfaceStyle={() => styles.who}
      >
        <View style={{ width, height: width / BANNER_RATIO }}>
          <Image source={cabin} style={styles.cabin} />
          <View style={[styles.fade, styles.fadeTop]} />
          <View style={[styles.fade, styles.fadeBottom]} />
          <View style={styles.avatar}>
            <Avatar look={look} size={width * AVATAR_SHARE} ring />
          </View>
        </View>
        <FitText variant="display" accessibilityRole="header" style={styles.name}>
          {name === '' ? t('profile.noName') : name}
        </FitText>
      </PressDown>
      {since !== null && (
        <ThemedText variant="label" color="textMuted" style={styles.since}>
          {since}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: space.s1, paddingBottom: space.s4 },
  who: { alignItems: 'center', gap: space.s3 },
  // An image's own size wins over `absoluteFill` unless it is told to take the box.
  cabin: { position: 'absolute', width: '100%', height: '100%' },
  fade: { position: 'absolute', left: 0, right: 0, height: '30%' },
  fadeTop: { top: 0, experimental_backgroundImage: profileBannerFade.top },
  fadeBottom: { bottom: 0, experimental_backgroundImage: profileBannerFade.bottom },
  avatar: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  name: { textAlign: 'center', paddingHorizontal: screenGutter },
  since: { textAlign: 'center', paddingHorizontal: screenGutter },
});
