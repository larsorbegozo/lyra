import { base64ToBytes, bytesToBase64 } from './base64';
import type { DeckImageStore } from './deck-images';

type Result<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>;

/** The part of the Supabase client that card pictures use. The real client fits; tests pass a fake. */
export interface DeckImagesClient {
  storage: {
    from(bucket: 'deck-images'): {
      upload(path: string, body: Uint8Array, options: { contentType: string }): PromiseLike<{ error: { message: string } | null }>;
      createSignedUrl(path: string, expiresIn: number): Result<{ signedUrl: string }>;
      list(path: string, options: { limit: number; offset: number }): Result<{ name: string; created_at: string | null }[]>;
      remove(paths: string[]): PromiseLike<{ error: { message: string } | null }>;
    };
  };
}

const LINK_SECONDS = 60;
const PAGE = 1000;
const EXTENSION = '.jpg';

/** An account's card pictures, at `<account id>/<picture id>.jpg`. The bucket's policies keep every other account out. */
export function deckImagesOnSupabase(
  client: DeckImagesClient,
  userId: string,
  fetchBytes: typeof fetch = fetch,
): DeckImageStore {
  const bucket = () => client.storage.from('deck-images');
  const pathOf = (id: string) => `${userId}/${id}${EXTENSION}`;
  return {
    async upload(id, jpeg) {
      const { error } = await bucket().upload(pathOf(id), base64ToBytes(jpeg), { contentType: 'image/jpeg' });
      // A picture never changes, so one that is already there is this one, sent before a crash could record it.
      if (error && !/already exists/i.test(error.message)) throw new Error(`The server did not accept a picture: ${error.message}`);
    },
    async download(id) {
      const { data, error } = await bucket().createSignedUrl(pathOf(id), LINK_SECONDS);
      if (error || data === null) {
        if (/not found/i.test(error?.message ?? '')) return null;
        throw new Error(`A picture could not be asked for: ${error?.message ?? 'no link'}`);
      }
      const response = await fetchBytes(data.signedUrl);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`A picture could not be downloaded (status ${response.status}).`);
      return bytesToBase64(new Uint8Array(await response.arrayBuffer()));
    },
    async list() {
      const pictures: { id: string; createdAt: string }[] = [];
      for (let offset = 0; ; offset += PAGE) {
        const { data, error } = await bucket().list(userId, { limit: PAGE, offset });
        if (error || data === null) throw new Error(`The pictures could not be listed: ${error?.message ?? 'no list'}`);
        for (const { name, created_at: createdAt } of data) {
          if (name.endsWith(EXTENSION) && createdAt !== null) pictures.push({ id: name.slice(0, -EXTENSION.length), createdAt });
        }
        if (data.length < PAGE) return pictures;
      }
    },
    async remove(ids) {
      for (let at = 0; at < ids.length; at += PAGE) {
        const { error } = await bucket().remove(ids.slice(at, at + PAGE).map(pathOf));
        if (error) throw new Error(`Pictures could not be removed from the server: ${error.message}`);
      }
    },
  };
}

/** Removes every picture of an account that is being deleted: they are files its deletion cannot remove by itself. */
export async function removeDeckImages(client: DeckImagesClient, userId: string): Promise<void> {
  const store = deckImagesOnSupabase(client, userId);
  const pictures = await store.list();
  await store.remove(pictures.map(({ id }) => id));
}
