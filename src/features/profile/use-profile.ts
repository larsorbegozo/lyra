import { useCallback } from 'react';

import { loadProfile } from '@/data/settings-repository';
import type { Profile } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { useSignedInEmail } from '@/features/auth/use-signed-in-email';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { avatarLook } from './avatar-drawing';
import type { AvatarLook } from './avatar-drawing';

/** What the learner chose for their profile, read again each time the screen comes into focus. */
export function useProfile(db: SqlDatabase): Loaded<Profile> {
  const load = useCallback(() => loadProfile(db), [db]);
  return useFocusLoad(load, 'The profile');
}

/** The avatar to show for a loaded profile: the automatic one needs the signed-in address, read on the phone only. */
export function useAvatarLook(profile: Loaded<Profile>): AvatarLook {
  const email = useSignedInEmail();
  const { name, avatar, photo } = profile.status === 'ready' ? profile.data : { name: '', avatar: 'auto' as const, photo: null };
  return avatarLook(avatar, name, email, photo);
}
