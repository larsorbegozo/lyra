import { base64ToBytes, bytesToBase64 } from './base64';
import type { ProfilePhotos } from './profile-sync';

/** The part of the Supabase client that the photo uses. The real client fits; tests pass a fake. */
export interface PhotosClient {
  storage: {
    from(bucket: 'avatars'): {
      upload(
        path: string,
        body: Uint8Array,
        options: { contentType: string; upsert: boolean },
      ): PromiseLike<{ error: { message: string } | null }>;
      createSignedUrl(
        path: string,
        expiresIn: number,
      ): PromiseLike<{ data: { signedUrl: string } | null; error: { message: string } | null }>;
      remove(paths: string[]): PromiseLike<{ error: { message: string } | null }>;
    };
  };
}

/** The one object an account may hold (the bucket's policies allow nothing else). */
const photoPath = (userId: string): string => `${userId}/avatar.jpg`;
/** A signed link only has to last for the one download that follows. */
const LINK_SECONDS = 60;

/** The account's photo, up and down. Row Level Security on the bucket keeps every other account's out. */
export function profilePhotosOnSupabase(
  client: PhotosClient,
  userId: string,
  fetchBytes: typeof fetch = fetch,
): ProfilePhotos {
  const bucket = () => client.storage.from('avatars');
  return {
    async upload(photo) {
      const { error } = await bucket().upload(photoPath(userId), base64ToBytes(photo), {
        contentType: 'image/jpeg',
        upsert: true,
      });
      if (error) throw new Error(`The server did not accept the photo: ${error.message}`);
    },
    async download() {
      const { data, error } = await bucket().createSignedUrl(photoPath(userId), LINK_SECONDS);
      if (error || data === null) {
        // An account that never saved a photo has none to give: not a failure.
        if (/not found/i.test(error?.message ?? '')) return null;
        throw new Error(`The photo could not be asked for: ${error?.message ?? 'no link'}`);
      }
      const response = await fetchBytes(data.signedUrl);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`The photo could not be downloaded (status ${response.status}).`);
      return bytesToBase64(new Uint8Array(await response.arrayBuffer()));
    },
  };
}

/** Removes the account's photo from the server, for an account that is being deleted. Nothing to remove is not a failure. */
export async function removeProfilePhoto(client: PhotosClient, userId: string): Promise<void> {
  const { error } = await client.storage.from('avatars').remove([photoPath(userId)]);
  if (error) throw new Error(`The photo could not be removed from the server: ${error.message}`);
}
