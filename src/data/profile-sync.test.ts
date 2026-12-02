import { parseServerProfile, syncProfile } from './profile-sync';
import type { ProfilePhotos, ProfileRecord } from './profile-sync';
import { loadProfile, loadProfileRecord, saveProfile } from './settings-repository';
import { migrate } from './migrate';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

const EARLY = '2026-02-01T09:00:00.000Z';
const LATE = '2026-02-02T09:00:00.000Z';

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

const serverRow = (name: string, avatar: string, updatedAt: string) => ({
  display_name: name,
  avatar,
  updated_at: updatedAt,
});

/** A server holding `row` (or nothing) and `storedPhoto` (or none), recording what the phone sends. */
function server(row: unknown | null, storedPhoto: string | null = null) {
  const sent: ProfileRecord[] = [];
  const uploaded: string[] = [];
  const photos: ProfilePhotos = {
    upload: async (photo) => void uploaded.push(photo),
    download: async () => storedPhoto,
  };
  return { fetch: async () => row, send: async (profile: ProfileRecord) => void sent.push(profile), sent, uploaded, photos };
}

describe('syncProfile', () => {
  it('does nothing when neither side chose a profile', async () => {
    const db = await database();
    const remote = server(null);
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(remote.sent).toEqual([]);
    expect(await loadProfileRecord(db)).toBeNull();
  });

  it('sends the phone\'s profile to an account that has none', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'constellation-2' }, new Date(EARLY));
    const remote = server(null);
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(remote.sent).toEqual([{ name: 'Lars', avatar: 'constellation-2', chosenAt: EARLY }]);
  });

  it('gives a new phone the account\'s profile, with the time it was chosen there', async () => {
    const db = await database();
    const remote = server(serverRow('Ana', 'constellation-5', EARLY));
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'constellation-5', photo: null });
    expect((await loadProfileRecord(db))?.updatedAt).toBe(EARLY);
    expect(remote.sent).toEqual([]);
  });

  it('takes the server\'s profile when it was chosen later, and does not send it back', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'auto' }, new Date(EARLY));
    const remote = server(serverRow('Ana', 'constellation-1', LATE));
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'constellation-1', photo: null });
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(remote.sent).toEqual([]);
  });

  it('sends the phone\'s profile when it was chosen later', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'auto' }, new Date(LATE));
    const remote = server(serverRow('Ana', 'constellation-1', EARLY));
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'auto', photo: null });
    expect(remote.sent).toEqual([{ name: 'Lars', avatar: 'auto', chosenAt: LATE }]);
  });

  it('changes nothing when both were chosen at the same moment', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'auto' }, new Date(EARLY));
    const remote = server(serverRow('Ana', 'constellation-1', EARLY));
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'auto', photo: null });
    expect(remote.sent).toEqual([]);
  });

  it('compares moments, not how the server writes them', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'auto' }, new Date(LATE));
    // The server answers "+00:00" and no milliseconds, the phone writes "Z" and milliseconds.
    const remote = server(serverRow('Ana', 'auto', '2026-02-02T09:00:00+00:00'));
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(remote.sent).toEqual([]);
  });

  it('keeps the profile and tries again when the server could not be reached', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'auto' }, new Date(EARLY));
    const failing = async () => {
      throw new Error('offline');
    };
    await expect(syncProfile(db, failing, async () => undefined, server(null).photos)).rejects.toThrow('offline');
    await expect(syncProfile(db, async () => null, failing, server(null).photos)).rejects.toThrow('offline');
    expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'auto', photo: null });
  });
});

describe('syncProfile with a photo', () => {
  it('sends the photo before the row when the avatar is the photo', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'photo', photo: 'AAAA' }, new Date(EARLY));
    const order: string[] = [];
    const remote = server(null);
    await syncProfile(
      db,
      remote.fetch,
      async (profile) => void order.push(`row:${profile.avatar}`),
      { upload: async () => void order.push('photo'), download: async () => null },
    );
    expect(order).toEqual(['photo', 'row:photo']);
  });

  it('does not send the photo while another avatar is chosen', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'auto', photo: 'AAAA' }, new Date(EARLY));
    const remote = server(null);
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(remote.uploaded).toEqual([]);
    expect(remote.sent).toHaveLength(1);
  });

  it('keeps nothing half-sent when the photo cannot be uploaded', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'photo', photo: 'AAAA' }, new Date(EARLY));
    const remote = server(null);
    await expect(
      syncProfile(db, remote.fetch, remote.send, {
        upload: async () => {
          throw new Error('offline');
        },
        download: async () => null,
      }),
    ).rejects.toThrow('offline');
    expect(remote.sent).toEqual([]);
  });

  it('gives a new phone the account\'s photo along with the profile', async () => {
    const db = await database();
    const remote = server(serverRow('Ana', 'photo', EARLY), 'BBBB');
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'photo', photo: 'BBBB' });
  });

  it('keeps the phone\'s own photo when the account has none stored', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Lars', avatar: 'photo', photo: 'AAAA' }, new Date(EARLY));
    const remote = server(serverRow('Ana', 'photo', LATE), null);
    await syncProfile(db, remote.fetch, remote.send, remote.photos);
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'photo', photo: 'AAAA' });
  });

  it('does not fetch a photo for an avatar that is not one', async () => {
    const db = await database();
    const download = jest.fn(async () => 'BBBB');
    const remote = server(serverRow('Ana', 'constellation-2', EARLY));
    await syncProfile(db, remote.fetch, remote.send, { upload: remote.photos.upload, download });
    expect(download).not.toHaveBeenCalled();
    expect((await loadProfile(db)).photo).toBeNull();
  });
});

describe('parseServerProfile', () => {
  it('reads a name, an avatar and the time', () => {
    expect(parseServerProfile(serverRow('Ana', 'constellation-3', EARLY))).toEqual({
      name: 'Ana',
      avatar: 'constellation-3',
      chosenAt: EARLY,
    });
  });

  it('accepts an empty name', () => {
    expect(parseServerProfile(serverRow('', 'auto', EARLY)).name).toBe('');
  });

  it('reads an avatar this version does not know as the automatic one', () => {
    expect(parseServerProfile(serverRow('Ana', 'constellation-40', EARLY)).avatar).toBe('auto');
  });

  it('cuts a name that is too long', () => {
    expect(parseServerProfile(serverRow('x'.repeat(40), 'auto', EARLY)).name).toHaveLength(20);
  });

  it.each([
    ['not an object', 'nope'],
    ['a name that is not text', { display_name: 5, avatar: 'auto', updated_at: EARLY }],
    ['a time that is not a date', serverRow('Ana', 'auto', 'yesterday')],
    ['no time', { display_name: 'Ana', avatar: 'auto' }],
  ])('refuses %s', (_, row) => {
    expect(() => parseServerProfile(row)).toThrow();
  });
});
