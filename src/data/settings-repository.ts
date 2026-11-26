import { DEFAULT_SESSION_SIZE, SESSION_SIZES, START_LEVELS } from '@/core/session';
import type { SessionSize, StartLevel } from '@/core/session';

import type { SqlDatabase } from './sql-database';

// What the learner chose on this phone (`local_settings`). Local only: nothing here is synced or sent anywhere. A
// choice never made, or a stored value that makes no sense, reads as the default: a preference must never stop a
// study session.

const SESSION_SIZE_KEY = 'session_size';
const START_LEVEL_KEY = 'start_level';
/** Also written by migration 10, for phones that had answers before onboarding existed. */
const ONBOARDING_KEY = 'onboarding_completed_at';

async function read(db: SqlDatabase, key: string): Promise<string | undefined> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM local_settings WHERE key = ?', [key]);
  return row?.value;
}

async function write(db: SqlDatabase, key: string, value: string, now: Date): Promise<void> {
  await db.runAsync(
    `INSERT INTO local_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value, now.toISOString()],
  );
}

/** The session size the learner picked, or null before they picked one. */
export async function loadChosenSessionSize(db: SqlDatabase): Promise<SessionSize | null> {
  const stored = await read(db, SESSION_SIZE_KEY);
  return SESSION_SIZES.find((size) => String(size) === stored) ?? null;
}

/** Items in an Aprender session. */
export const loadSessionSize = async (db: SqlDatabase): Promise<SessionSize> =>
  (await loadChosenSessionSize(db)) ?? DEFAULT_SESSION_SIZE;

export const saveSessionSize = (db: SqlDatabase, size: SessionSize, now: Date): Promise<void> =>
  write(db, SESSION_SIZE_KEY, String(size), now);

/** What the learner said they know, or null before they were asked. */
export async function loadStartLevel(db: SqlDatabase): Promise<StartLevel | null> {
  const stored = await read(db, START_LEVEL_KEY);
  return START_LEVELS.find((level) => level === stored) ?? null;
}

export const saveStartLevel = (db: SqlDatabase, level: StartLevel, now: Date): Promise<void> =>
  write(db, START_LEVEL_KEY, level, now);

export const loadOnboardingDone = async (db: SqlDatabase): Promise<boolean> =>
  (await read(db, ONBOARDING_KEY)) !== undefined;

export const saveOnboardingDone = (db: SqlDatabase, now: Date): Promise<void> =>
  write(db, ONBOARDING_KEY, now.toISOString(), now);
