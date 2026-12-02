import { AVATAR_KEYS, cleanProfileName, loadProfileRecord, saveProfile } from './settings-repository';
import type { Profile } from './settings-repository';
import { serverRow } from './server-row';
import type { SqlDatabase } from './sql-database';

/**
 * The learner's profile as the server's row holds it, and when they chose it. The later choice wins between this phone
 * and the server. The photo is not in the row: it travels through a `ProfilePhotos`.
 */
export interface ProfileRecord extends Omit<Profile, 'photo'> {
  /** `toISOString` of the moment the learner made the choice, by the phone's clock. */
  chosenAt: string;
}

/** Reads the account's profile from the server as a row not yet checked, or null when the account has none. */
export type FetchProfile = () => Promise<unknown | null>;

/** Hands a profile to the server and resolves once the server has it. Rejects when it could not. */
export type SendProfile = (profile: ProfileRecord) => Promise<void>;

/** The account's photo, as a square JPEG in base64. Both reject when the server could not be reached. */
export interface ProfilePhotos {
  upload: (photo: string) => Promise<void>;
  /** Null when the account has no photo stored. */
  download: () => Promise<string | null>;
}

/** Checks a profile from the server before it is trusted. An avatar this version does not know reads as `auto`. */
export function parseServerProfile(row: unknown): ProfileRecord {
  const { field, timestamp } = serverRow(row, 'a profile');
  const name = field('display_name');
  if (typeof name !== 'string') throw new Error('Profile field "display_name" is not text.');
  const avatar = field('avatar');
  return {
    name: cleanProfileName(name),
    avatar: AVATAR_KEYS.find((key) => key === avatar) ?? 'auto',
    chosenAt: timestamp('updated_at'),
  };
}

/**
 * Makes this phone and the account hold the same profile: whichever was chosen later wins. A phone that never chose one
 * takes the account's, an account with none takes the phone's, and equal times change nothing. A profile whose avatar is
 * the photo moves the photo with it, before the row on the way up and before anything is saved on the way down, so a
 * failure leaves the phone as it was. What is taken from the server is saved with the time it was chosen there, so it
 * is not sent back as if it were new.
 */
export async function syncProfile(
  db: SqlDatabase,
  fetch: FetchProfile,
  send: SendProfile,
  photos: ProfilePhotos,
): Promise<void> {
  const [row, local] = await Promise.all([fetch(), loadProfileRecord(db)]);
  const server = row === null ? null : parseServerProfile(row);
  if (server === null && local === null) return;
  if (server !== null && (local === null || Date.parse(server.chosenAt) > Date.parse(local.updatedAt))) {
    const photo = server.avatar === 'photo' ? await photos.download() : null;
    await saveProfile(
      db,
      { name: server.name, avatar: server.avatar, ...(photo === null ? {} : { photo }) },
      new Date(server.chosenAt),
    );
  } else if (local !== null && (server === null || Date.parse(local.updatedAt) > Date.parse(server.chosenAt))) {
    const { photo, ...profile } = local.profile;
    if (profile.avatar === 'photo' && photo !== null) await photos.upload(photo);
    await send({ ...profile, chosenAt: local.updatedAt });
  }
}
