import { Canvas, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FitText } from '@/ui/fit-text';
import { IconButton } from '@/ui/icon-button';
import { PressDown } from '@/ui/press-down';
import { StarField } from '@/ui/star-field';
import { horizon, radius, screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { Avatar } from './avatar';
import type { AvatarLook } from './avatar-drawing';

/** The band's night: Home's horizon from its first stop to the violet of its second, the same in both themes. */
const NIGHT = [horizon.light.colors[0], horizon.light.colors[1]];
const STARS = 24;

interface ProfileHeaderProps {
  look: AvatarLook;
  /** Empty before the learner wrote one. */
  name: string;
  /** "Aprendiendo inglés desde diciembre de 2026", or null before there is a language or an answer. */
  since: string | null;
  /** How far the band reaches above its content: the status bar. */
  top: number;
  onClose: () => void;
  onEdit: () => void;
}

/**
 * The top of Perfil (design/DESIGN.md §14 Profile): a night band with the avatar, the name and a line about the learner.
 * The avatar and the name open the sheet that edits them. It is a night screen's sky, so it takes the dark palette and a
 * light status bar in both themes.
 */
export function ProfileHeader(props: ProfileHeaderProps) {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="dark">
      {focused && <StatusBar style="light" />}
      <Band {...props} />
    </ThemeProvider>
  );
}

function Band({ look, name, since, top, onClose, onEdit }: ProfileHeaderProps) {
  const { t } = useTranslation();
  const { size } = useTheme();
  const [{ width, height }, setBox] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => setBox(event.nativeEvent.layout);

  return (
    <View onLayout={onLayout} style={[styles.band, { paddingTop: top }]}>
      <View style={styles.sky} pointerEvents="none">
        {width > 0 && (
          <Canvas style={StyleSheet.absoluteFill}>
            <Rect x={0} y={0} width={width} height={height}>
              <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={NIGHT} />
            </Rect>
          </Canvas>
        )}
        <StarField seed="profile" count={STARS} />
      </View>
      <View style={styles.close}>
        <IconButton icon="close" accessibilityLabel={t('profile.back')} onPress={onClose} />
      </View>
      <PressDown
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={t('profile.edit')}
        style={styles.who}
        surfaceStyle={() => [styles.whoSurface, { minHeight: size.touchMin }]}
      >
        <Avatar look={look} size={size.avatarLg} ring />
        <FitText variant="title" accessibilityRole="header">
          {name === '' ? t('profile.noName') : name}
        </FitText>
      </PressDown>
      {since !== null && (
        <ThemedText variant="caption" color="textMuted" style={styles.since}>
          {since}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    paddingHorizontal: screenGutter,
    // Room for the stat tiles that sit over the band's lower edge.
    paddingBottom: space.s8,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
    alignItems: 'center',
    // The night is there from the first frame; the gradient is drawn over it once the band has been measured.
    backgroundColor: NIGHT[0],
  },
  sky: StyleSheet.absoluteFill,
  close: { alignSelf: 'flex-end', paddingTop: space.s4 },
  who: { alignSelf: 'center' },
  whoSurface: { alignItems: 'center', gap: space.s3, padding: space.s2 },
  since: { textAlign: 'center' },
});
