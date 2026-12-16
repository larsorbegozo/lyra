/** The part of expo-secure-store used here. */
export interface SecureItems {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}

/** Where the session was kept before: expo-sqlite's localStorage, in plain text. */
export type LegacyItems = Pick<Storage, 'getItem' | 'removeItem'>;

// Some platforms refuse values over about 2048 bytes, and a session is larger. A character is at most 4 bytes.
const CHARACTERS_PER_PART = 500;

/** `<generation>:<parts>`: which set of parts holds the value. */
function parseIndex(index: string | null) {
  const match = /^([01]):(\d+)$/.exec(index ?? '');
  return match ? { generation: Number(match[1]), parts: Number(match[2]) } : null;
}

const partKeys = (key: string, generation: number, parts: number) =>
  Array.from({ length: parts }, (_, part) => `${key}.${generation}.${part}`);

/**
 * Storage for Supabase Auth, encrypted by the system (Keystore on Android, Keychain on iOS). A value is split into parts
 * and the index naming them is written last, so an app killed halfway through a write still reads the previous value
 * whole. A session saved by an older version of the app is moved over the first time it is read.
 */
export function createSessionStorage(secure: SecureItems, legacy: LegacyItems) {
  // Supabase reads the session before every request; decrypting it each time would be wasted work.
  const known = new Map<string, string | null>();
  let tail: Promise<unknown> = Promise.resolve();
  function inTurn<T>(task: () => Promise<T>): Promise<T> {
    const run = tail.then(task);
    tail = run.catch(() => undefined);
    return run;
  }

  const deleteParts = (keys: string[]) => Promise.all(keys.map((part) => secure.deleteItemAsync(part)));

  async function read(key: string): Promise<string | null> {
    const index = parseIndex(await secure.getItemAsync(key));
    if (index === null) return null;
    const parts = await Promise.all(partKeys(key, index.generation, index.parts).map((part) => secure.getItemAsync(part)));
    return parts.includes(null) ? null : parts.join('');
  }

  async function write(key: string, value: string): Promise<void> {
    const previous = parseIndex(await secure.getItemAsync(key));
    const generation = previous?.generation === 0 ? 1 : 0;
    const characters = Array.from(value);
    const keys = partKeys(key, generation, Math.ceil(characters.length / CHARACTERS_PER_PART));
    await Promise.all(
      keys.map((part, i) =>
        secure.setItemAsync(part, characters.slice(i * CHARACTERS_PER_PART, (i + 1) * CHARACTERS_PER_PART).join('')),
      ),
    );
    await secure.setItemAsync(key, `${generation}:${keys.length}`);
    known.set(key, value);
    legacy.removeItem(key);
    if (previous) {
      // The new value is already saved: leftovers of the old one are not a failed save.
      await deleteParts(partKeys(key, previous.generation, previous.parts)).catch((error: unknown) =>
        console.warn('Parts of the previous session could not be deleted.', error),
      );
    }
  }

  return {
    getItem: (key: string): Promise<string | null> =>
      inTurn(async () => {
        const cached = known.get(key);
        if (cached !== undefined) return cached;
        const stored = await read(key);
        if (stored !== null) {
          legacy.removeItem(key);
          known.set(key, stored);
          return stored;
        }
        const old = legacy.getItem(key);
        if (old === null) {
          known.set(key, null);
          return null;
        }
        try {
          await write(key, old);
        } catch (error) {
          // The learner stays signed in, and the move is tried again on the next read.
          console.warn('The session could not be moved to secure storage.', error);
        }
        return old;
      }),
    setItem: (key: string, value: string): Promise<void> => inTurn(() => write(key, value)),
    removeItem: (key: string): Promise<void> =>
      inTurn(async () => {
        known.delete(key);
        legacy.removeItem(key);
        const index = parseIndex(await secure.getItemAsync(key));
        if (index) await deleteParts(partKeys(key, index.generation, index.parts));
        await secure.deleteItemAsync(key);
      }),
  };
}
