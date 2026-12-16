import { createSessionStorage } from './session-storage';

const KEY = 'sb-project-auth-token';
const session = JSON.stringify({ refresh_token: 'secret', user: { name: 'Ñandú 🌟'.repeat(400) } });

function setup(old: string | null = null) {
  const stored = new Map<string, string>();
  let failOn: string | null = null;
  const secure = {
    getItemAsync: async (key: string) => stored.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => {
      if (key === failOn) throw new Error('killed');
      if (new TextEncoder().encode(value).length > 2048) throw new Error('value too large');
      stored.set(key, value);
    },
    deleteItemAsync: async (key: string) => void stored.delete(key),
  };
  const plain = new Map(old === null ? [] : [[KEY, old]]);
  const legacy = {
    getItem: (key: string) => plain.get(key) ?? null,
    removeItem: (key: string) => void plain.delete(key),
  };
  return {
    stored,
    plain,
    open: () => createSessionStorage(secure, legacy),
    failWritingTo: (key: string | null) => (failOn = key),
  };
}

describe('session storage', () => {
  it('has nothing before anything is stored', async () => {
    expect(await setup().open().getItem(KEY)).toBeNull();
  });

  it('keeps a session larger than one value allows across a restart', async () => {
    const test = setup();
    await test.open().setItem(KEY, session);
    expect(await test.open().getItem(KEY)).toBe(session);
  });

  it('leaves no parts of the previous session behind', async () => {
    const test = setup();
    const storage = test.open();
    await storage.setItem(KEY, session);
    await storage.setItem(KEY, 'short');
    expect([...test.stored.keys()].sort()).toEqual([KEY, `${KEY}.1.0`]);
    expect(await test.open().getItem(KEY)).toBe('short');
  });

  it('still reads the previous session when a write is cut short', async () => {
    const test = setup();
    await test.open().setItem(KEY, session);
    test.failWritingTo(KEY);
    await expect(test.open().setItem(KEY, 'next')).rejects.toThrow('killed');
    expect(await test.open().getItem(KEY)).toBe(session);
  });

  it('removes everything on sign-out', async () => {
    const test = setup();
    const storage = test.open();
    await storage.setItem(KEY, session);
    await storage.removeItem(KEY);
    expect(test.stored.size).toBe(0);
    expect(await storage.getItem(KEY)).toBeNull();
  });

  it('moves a session from the old store and deletes it there', async () => {
    const test = setup(session);
    expect(await test.open().getItem(KEY)).toBe(session);
    expect(test.plain.size).toBe(0);
    expect(await test.open().getItem(KEY)).toBe(session);
  });

  it('keeps the learner signed in when the move fails, and tries again later', async () => {
    const test = setup(session);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    test.failWritingTo(KEY);
    const storage = test.open();
    expect(await storage.getItem(KEY)).toBe(session);
    expect(test.plain.get(KEY)).toBe(session);
    test.failWritingTo(null);
    expect(await storage.getItem(KEY)).toBe(session);
    expect(test.plain.size).toBe(0);
  });
});
