import { bytesToBase64 } from './base64';
import { profilePhotosOnSupabase, removeProfilePhoto } from './supabase-profile-photos';
import type { PhotosClient } from './supabase-profile-photos';

interface Fake {
  client: PhotosClient;
  uploads: { path: string; body: Uint8Array; options: { contentType: string; upsert: boolean } }[];
  removed: string[][];
}

function fake(result: {
  uploadError?: string;
  link?: string | null;
  linkError?: string;
  removeError?: string;
}): Fake {
  const uploads: Fake['uploads'] = [];
  const removed: string[][] = [];
  const client: PhotosClient = {
    storage: {
      from: () => ({
        upload: async (path, body, options) => {
          uploads.push({ path, body, options });
          return { error: result.uploadError === undefined ? null : { message: result.uploadError } };
        },
        createSignedUrl: async () =>
          result.linkError !== undefined
            ? { data: null, error: { message: result.linkError } }
            : { data: { signedUrl: result.link ?? 'https://files.example/photo' }, error: null },
        remove: async (paths) => {
          removed.push(paths);
          return { error: result.removeError === undefined ? null : { message: result.removeError } };
        },
      }),
    },
  };
  return { client, uploads, removed };
}

const response = (status: number, bytes: Uint8Array = new Uint8Array()) =>
  ({ status, ok: status >= 200 && status < 300, arrayBuffer: async () => bytes.buffer }) as unknown as Response;

describe('uploading the photo', () => {
  it('replaces the account\'s one file, as a JPEG', async () => {
    const { client, uploads } = fake({});
    await profilePhotosOnSupabase(client, 'user-1').upload('TGlyYQ==');
    expect(uploads).toHaveLength(1);
    expect(uploads[0]?.path).toBe('user-1/avatar.jpg');
    expect(uploads[0]?.options).toEqual({ contentType: 'image/jpeg', upsert: true });
    expect(uploads[0]?.body).toEqual(Uint8Array.from([76, 105, 114, 97]));
  });

  it('throws what the server said when it refuses', async () => {
    const { client } = fake({ uploadError: 'too big' });
    await expect(profilePhotosOnSupabase(client, 'u').upload('TGlyYQ==')).rejects.toThrow(
      'The server did not accept the photo: too big',
    );
  });
});

describe('downloading the photo', () => {
  it('reads the file behind a signed link as base64', async () => {
    const bytes = Uint8Array.from([76, 105, 114, 97]);
    const requested: string[] = [];
    const photos = profilePhotosOnSupabase(fake({ link: 'https://files.example/p?token=1' }).client, 'u', async (url) => {
      requested.push(String(url));
      return response(200, bytes);
    });
    expect(await photos.download()).toBe(bytesToBase64(bytes));
    expect(requested).toEqual(['https://files.example/p?token=1']);
  });

  it('is null for an account that never saved a photo', async () => {
    const missing = profilePhotosOnSupabase(fake({ linkError: 'Object not found' }).client, 'u');
    expect(await missing.download()).toBeNull();
    const gone = profilePhotosOnSupabase(fake({}).client, 'u', async () => response(404));
    expect(await gone.download()).toBeNull();
  });

  it('throws when the link or the file cannot be had', async () => {
    await expect(profilePhotosOnSupabase(fake({ linkError: 'boom' }).client, 'u').download()).rejects.toThrow(
      'The photo could not be asked for: boom',
    );
    await expect(
      profilePhotosOnSupabase(fake({}).client, 'u', async () => response(500)).download(),
    ).rejects.toThrow('status 500');
  });
});

describe('removing the photo', () => {
  it('removes the account\'s one file', async () => {
    const { client, removed } = fake({});
    await removeProfilePhoto(client, 'user-1');
    expect(removed).toEqual([['user-1/avatar.jpg']]);
  });

  it('throws when it cannot be removed', async () => {
    await expect(removeProfilePhoto(fake({ removeError: 'denied' }).client, 'u')).rejects.toThrow('denied');
  });
});
