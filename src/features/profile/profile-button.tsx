import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { PressDown } from '@/ui/press-down';
import { useTheme } from '@/ui/theme';

import { Avatar } from './avatar';
import type { AvatarLook } from './avatar-drawing';

/** Inicio's way into Perfil (design/DESIGN.md §13): the learner's avatar in a touch area of the usual size. */
export function ProfileButton({ look }: { look: AvatarLook }) {
  const { t } = useTranslation();
  const { size } = useTheme();
  return (
    <PressDown
      onPress={() => router.push('/profile')}
      accessibilityRole="button"
      accessibilityLabel={t('home.profile')}
      surfaceStyle={() => ({
        width: size.touchMin,
        height: size.touchMin,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Avatar look={look} size={size.avatarSm} />
    </PressDown>
  );
}
