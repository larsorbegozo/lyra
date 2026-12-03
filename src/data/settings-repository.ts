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
const THEME_KEY = 'theme';
const REMINDER_ENABLED_KEY = 'reminder_enabled';
const REMINDER_TIME_KEY = 'reminder_time';
const REMINDER_OFFER_KEY = 'reminder_offer_seen_at';
const OFF = 'off';
const START_LEVEL_KEY = 'start_level';
const PLACEMENT_OFFER_KEY = 'placement_offer_seen_at';
const STARTING_GROUPS_KEY = 'starting_group_ids';
const KEYS_SEEN_KEY = 'keys_seen_earned';
const KEY_NOTICE_KEY = 'key_notice_hidden_earned';
const PROFILE_NAME_KEY = 'profile_name';
const PROFILE_AVATAR_KEY = 'profile_avatar';
const PROFILE_PHOTO_KEY = 'profile_photo';
const QUESTS_SEEN_KEY = 'quests_seen';
const CONTRARRELOJ_FORMAT_KEY = 'contrarreloj_format';
const CONTRARRELOJ_CLOCK_KEY = 'contrarreloj_clock';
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

/** Light or dark whatever the phone says, or `system` to follow it. */
export const THEME_CHOICES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

export async function loadThemeChoice(db: SqlDatabase): Promise<ThemeChoice> {
  const stored = await read(db, THEME_KEY);
  return THEME_CHOICES.find((choice) => choice === stored) ?? 'system';
}

export const saveThemeChoice = (db: SqlDatabase, choice: ThemeChoice, now: Date): Promise<void> =>
  write(db, THEME_KEY, choice, now);

/** The daily reminder as the learner set it. A null time is the automatic one. */
export interface ReminderSettings {
  enabled: boolean;
  /** Minutes after local midnight. */
  time: number | null;
}

const clockTime = /^([01]\d|2[0-3]):([0-5]\d)$/;

export async function loadReminderSettings(db: SqlDatabase): Promise<ReminderSettings> {
  const [enabled, time] = await Promise.all([read(db, REMINDER_ENABLED_KEY), read(db, REMINDER_TIME_KEY)]);
  const chosen = clockTime.exec(time ?? '');
  return { enabled: enabled === 'on', time: chosen ? Number(chosen[1]) * 60 + Number(chosen[2]) : null };
}

export const saveReminderEnabled = (db: SqlDatabase, enabled: boolean, now: Date): Promise<void> =>
  write(db, REMINDER_ENABLED_KEY, enabled ? 'on' : OFF, now);

export function saveReminderTime(db: SqlDatabase, time: number | null, now: Date): Promise<void> {
  const two = (value: number) => String(value).padStart(2, '0');
  const stored = time === null ? 'auto' : `${two(Math.floor(time / 60))}:${two(time % 60)}`;
  return write(db, REMINDER_TIME_KEY, stored, now);
}

/** Whether the one-time offer of the reminder was already shown. */
export const loadReminderOfferSeen = async (db: SqlDatabase): Promise<boolean> =>
  (await read(db, REMINDER_OFFER_KEY)) !== undefined;

export const saveReminderOfferSeen = (db: SqlDatabase, now: Date): Promise<void> =>
  write(db, REMINDER_OFFER_KEY, now.toISOString(), now);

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

/**
 * The groups chosen to start with during onboarding, or null before choosing. Only a draft: the parts open when the first
 * session starts (`openStarterParts`), so going back in onboarding can still change them.
 */
export async function loadStartingGroupIds(db: SqlDatabase): Promise<string[] | null> {
  const stored = await read(db, STARTING_GROUPS_KEY);
  if (stored === undefined) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.every((id): id is string => typeof id === 'string') ? parsed : null;
  } catch {
    return null;
  }
}

export const saveStartingGroupIds = (db: SqlDatabase, groupIds: readonly string[], now: Date): Promise<void> =>
  write(db, STARTING_GROUPS_KEY, JSON.stringify(groupIds), now);

/** Whether Home's one-time offer of the placement test was already answered. */
export const loadPlacementOfferSeen = async (db: SqlDatabase): Promise<boolean> =>
  (await read(db, PLACEMENT_OFFER_KEY)) !== undefined;

export const savePlacementOfferSeen = (db: SqlDatabase, now: Date): Promise<void> =>
  write(db, PLACEMENT_OFFER_KEY, now.toISOString(), now);

/** The switches of the Ajustes screen (design/DESIGN.md §14). Each is on until the learner turns it off. */
export interface Preferences {
  listeningGames: boolean;
  haptics: boolean;
  sounds: boolean;
  newWordAudio: boolean;
}

const PREFERENCE_KEYS: Record<keyof Preferences, string> = {
  listeningGames: 'listening_games',
  haptics: 'haptics',
  sounds: 'sounds',
  newWordAudio: 'new_word_audio',
};

export async function loadPreferences(db: SqlDatabase): Promise<Preferences> {
  const isOn = async (name: keyof Preferences) => (await read(db, PREFERENCE_KEYS[name])) !== OFF;
  const [listeningGames, haptics, sounds, newWordAudio] = await Promise.all([
    isOn('listeningGames'),
    isOn('haptics'),
    isOn('sounds'),
    isOn('newWordAudio'),
  ]);
  return { listeningGames, haptics, sounds, newWordAudio };
}

export const savePreference = (db: SqlDatabase, name: keyof Preferences, on: boolean, now: Date): Promise<void> =>
  write(db, PREFERENCE_KEYS[name], on ? 'on' : OFF, now);

/**
 * How many keys had ever been earned when the learner last opened the spend-a-key list (`seen`) and last hid the key
 * notice (`hidden`), so Home can tell a key not yet looked at (design/DESIGN.md §9, Making keys visible). 0 until then.
 */
export interface KeyMarks {
  seen: number;
  hidden: number;
}

const count = (stored: string | undefined): number => {
  const value = Number(stored);
  return Number.isInteger(value) && value >= 0 ? value : 0;
};

export async function loadKeyMarks(db: SqlDatabase): Promise<KeyMarks> {
  const [seen, hidden] = await Promise.all([read(db, KEYS_SEEN_KEY), read(db, KEY_NOTICE_KEY)]);
  return { seen: count(seen), hidden: count(hidden) };
}

export const saveKeysSeen = (db: SqlDatabase, earned: number, now: Date): Promise<void> =>
  write(db, KEYS_SEEN_KEY, String(earned), now);

export const saveKeyNoticeHidden = (db: SqlDatabase, earned: number, now: Date): Promise<void> =>
  write(db, KEY_NOTICE_KEY, String(earned), now);

/**
 * The learner's avatar: their initial drawn in stars (`auto`), their own photo (`photo`, which reads as `auto` while the
 * phone has none), or one of the eight constellations.
 */
export const AVATAR_KEYS = [
  'auto',
  'photo',
  'constellation-1',
  'constellation-2',
  'constellation-3',
  'constellation-4',
  'constellation-5',
  'constellation-6',
  'constellation-7',
  'constellation-8',
] as const;
export type AvatarKey = (typeof AVATAR_KEYS)[number];

/** The longest name, in characters. */
export const PROFILE_NAME_MAX = 20;

export interface Profile {
  /** Trimmed, at most `PROFILE_NAME_MAX` characters; empty before the learner wrote one. */
  name: string;
  avatar: AvatarKey;
  /** The learner's own photo as a square JPEG in base64, or null when they have none. */
  photo: string | null;
}

/** A name the learner wrote, as it is kept: trimmed and cut at the longest. Spreads code points, so no emoji is split. */
export const cleanProfileName = (name: string): string => [...name.trim()].slice(0, PROFILE_NAME_MAX).join('');

/** What the learner chose for their profile. A key this version does not know reads as the automatic avatar. */
export async function loadProfile(db: SqlDatabase): Promise<Profile> {
  const [name, avatar, photo] = await Promise.all([
    read(db, PROFILE_NAME_KEY),
    read(db, PROFILE_AVATAR_KEY),
    read(db, PROFILE_PHOTO_KEY),
  ]);
  return {
    name: cleanProfileName(name ?? ''),
    avatar: AVATAR_KEYS.find((key) => key === avatar) ?? 'auto',
    photo: photo === undefined || photo === '' ? null : photo,
  };
}

/** The profile as this phone holds it, and when it was last chosen; null before the learner chose anything here. */
export async function loadProfileRecord(db: SqlDatabase): Promise<{ profile: Profile; updatedAt: string } | null> {
  const rows = await db.getAllAsync<{ updated_at: string }>(
    'SELECT updated_at FROM local_settings WHERE key IN (?, ?, ?)',
    [PROFILE_NAME_KEY, PROFILE_AVATAR_KEY, PROFILE_PHOTO_KEY],
  );
  if (rows.length === 0) return null;
  return { profile: await loadProfile(db), updatedAt: rows.map((row) => row.updated_at).sort().at(-1) ?? '' };
}

/**
 * Keeps the choice. `now` is when it was made: a profile that came from the server is saved with the time it was chosen
 * there. Without `photo` the photo stays as it is; with it (a string, or null to remove it) the photo is replaced.
 */
export async function saveProfile(
  db: SqlDatabase,
  profile: Omit<Profile, 'photo'> & { photo?: string | null },
  now: Date,
): Promise<void> {
  await write(db, PROFILE_NAME_KEY, cleanProfileName(profile.name), now);
  await write(db, PROFILE_AVATAR_KEY, profile.avatar, now);
  if (profile.photo !== undefined) await write(db, PROFILE_PHOTO_KEY, profile.photo ?? '', now);
}

/** The Contrarreloj choices played last, as the feature wrote them; undefined before the first run. */
export async function loadRunChoice(db: SqlDatabase): Promise<{ format?: string; clock?: string }> {
  const [format, clock] = await Promise.all([read(db, CONTRARRELOJ_FORMAT_KEY), read(db, CONTRARRELOJ_CLOCK_KEY)]);
  return { format, clock };
}

export async function saveRunChoice(
  db: SqlDatabase,
  { format, clock }: { format: string; clock: string },
  now: Date,
): Promise<void> {
  await write(db, CONTRARRELOJ_FORMAT_KEY, format, now);
  await write(db, CONTRARRELOJ_CLOCK_KEY, clock, now);
}

/**
 * How far each quest was when Misiones last showed it, by a key its screen builds. It only decides what animates there,
 * and nothing is derived from it, so a missing or unreadable value reads as nothing seen.
 */
export async function loadQuestsSeen(db: SqlDatabase): Promise<Record<string, number>> {
  const stored = await read(db, QUESTS_SEEN_KEY);
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(stored ?? 'null');
  } catch {
    return {};
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  return Object.fromEntries(
    Object.entries(parsed).filter((entry): entry is [string, number] => Number.isFinite(entry[1])),
  );
}

export const saveQuestsSeen = (db: SqlDatabase, seen: Record<string, number>, now: Date): Promise<void> =>
  write(db, QUESTS_SEEN_KEY, JSON.stringify(seen), now);
