import { DEFAULT_SESSION_SIZE, SESSION_SIZES, START_LEVELS } from '@/core/session';
import type { SessionSize, StartLevel } from '@/core/session';
import { DAILY_GOALS, DEFAULT_DAILY_GOAL } from '@/core/stats';
import type { DailyGoal } from '@/core/stats';

import type { SqlDatabase } from './sql-database';

// What the learner chose on this phone (`local_settings`). Local only: nothing here is synced or sent anywhere. A
// choice never made, or a stored value that makes no sense, reads as the default: a preference must never stop a
// study session.

const SESSION_SIZE_KEY = 'session_size';
const DAILY_GOAL_KEY = 'daily_goal';
const START_LEVEL_KEY = 'start_level';
const PLACEMENT_OFFER_KEY = 'placement_offer_seen_at';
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

/** Study answers the learner wants to give each day. */
export async function loadDailyGoal(db: SqlDatabase): Promise<DailyGoal> {
  const stored = await read(db, DAILY_GOAL_KEY);
  return DAILY_GOALS.find((goal) => String(goal) === stored) ?? DEFAULT_DAILY_GOAL;
}

export const saveDailyGoal = (db: SqlDatabase, goal: DailyGoal, now: Date): Promise<void> =>
  write(db, DAILY_GOAL_KEY, String(goal), now);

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

/** Whether Home's one-time offer of the placement test was already answered. */
export const loadPlacementOfferSeen = async (db: SqlDatabase): Promise<boolean> =>
  (await read(db, PLACEMENT_OFFER_KEY)) !== undefined;

export const savePlacementOfferSeen = (db: SqlDatabase, now: Date): Promise<void> =>
  write(db, PLACEMENT_OFFER_KEY, now.toISOString(), now);

/** The switches of the Ajustes screen (design/DESIGN.md §14). Each is on until the learner turns it off. */
export interface Preferences {
  listeningGames: boolean;
  haptics: boolean;
  newWordAudio: boolean;
}

const PREFERENCE_KEYS: Record<keyof Preferences, string> = {
  listeningGames: 'listening_games',
  haptics: 'haptics',
  newWordAudio: 'new_word_audio',
};
const OFF = 'off';

export async function loadPreferences(db: SqlDatabase): Promise<Preferences> {
  const isOn = async (name: keyof Preferences) => (await read(db, PREFERENCE_KEYS[name])) !== OFF;
  const [listeningGames, haptics, newWordAudio] = await Promise.all([
    isOn('listeningGames'),
    isOn('haptics'),
    isOn('newWordAudio'),
  ]);
  return { listeningGames, haptics, newWordAudio };
}

export const savePreference = (db: SqlDatabase, name: keyof Preferences, on: boolean, now: Date): Promise<void> =>
  write(db, PREFERENCE_KEYS[name], on ? 'on' : OFF, now);
