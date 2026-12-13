import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FitText } from '@/ui/fit-text';
import { PressDown } from '@/ui/press-down';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import cabin from '../../../assets/profile/cabin.png';
import close from '../../../assets/profile/close.png';

import { Avatar } from './avatar';
import type { AvatarLook } from './avatar-drawing';

/** The banner's width over its height. */
const BANNER_RATIO = 2.5;
/** The avatar's share of the screen width. */
const AVATAR_SHARE = 0.36;
/** The close art at 1x. */
const CLOSE = 36;

/** "Mi perfil" and the pixel X, fixed over Perfil while it scrolls (design/DESIGN.md §14 Profile). */
export function ProfileTopBar({ top, onClose }: { top: number; onClose: () => void }) {
  const { t } = useTranslation();
  const { size } = useTheme();
  return (
    <View style={[styles.bar, { paddingTop: top + space.s2 }]}>
      {/* As wide as the X, so the title stays centered. */}
      <View style={{ width: size.touchMin }} />
      <ThemedText variant="title" accessibilityRole="header" style={styles.title}>
        {t('profile.myTitle')}
      </ThemedText>
      <PressDown
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('profile.back')}
        surfaceStyle={() => [styles.close, { width: size.touchMin, height: size.touchMin }]}
      >
        <Image source={close} style={styles.closeArt} />
      </PressDown>
    </View>
  );
}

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
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  title: { flex: 1, textAlign: 'center' },
  close: { alignItems: 'center', justifyContent: 'center' },
  closeArt: { width: CLOSE, height: CLOSE },
  header: { alignItems: 'center', gap: space.s1, paddingBottom: space.s4 },
  who: { alignItems: 'center', gap: space.s3 },
  // An image's own size wins over `absoluteFill` unless it is told to take the box.
  cabin: { position: 'absolute', width: '100%', height: '100%' },
  avatar: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  name: { textAlign: 'center', paddingHorizontal: screenGutter },
  since: { textAlign: 'center', paddingHorizontal: screenGutter },
});
