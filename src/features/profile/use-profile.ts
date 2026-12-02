import { useCallback } from 'react';

import { loadProfile } from '@/data/settings-repository';
import type { Profile } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { useSignedInEmail } from '@/features/auth/use-signed-in-email';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { avatarDrawing } from './avatar-drawing';
import type { StarDrawing } from './letter-glyphs';

/** What the learner chose for their profile, read again each time the screen comes into focus. */
export function useProfile(db: SqlDatabase): Loaded<Profile> {
  const load = useCallback(() => loadProfile(db), [db]);
  return useFocusLoad(load, 'The profile');
}

/** The avatar to draw for a loaded profile: the automatic one needs the signed-in address, read on the phone only. */
export function useAvatarDrawing(profile: Loaded<Profile>): StarDrawing {
  const email = useSignedInEmail();
  const { name, avatar } = profile.status === 'ready' ? profile.data : { name: '', avatar: 'auto' as const };
  return avatarDrawing(avatar, name, email);
}
