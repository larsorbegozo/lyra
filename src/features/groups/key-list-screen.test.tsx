import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadKeyState, openStarterParts } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { localDateOf } from '@/core/time/local-date';
import { renderThemed } from '@/ui/render-themed';

import { KeyListScreen } from './key-list-screen';

jest.mock('@/features/startup/database-provider', () => ({
  useDatabase: jest.fn(),
}));
jest.mock('@/features/sync/syncer', () => ({
  ...jest.requireActual<typeof import('@/features/sync/syncer')>('@/features/sync/syncer'),
  requestSync: jest.fn(),
}));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

const pack = BUNDLED_PACKS[0]!;
const packId = `${pack.targetLanguage}:${pack.learnerLanguage}`;
const [suggested, secondSuggested] = pack.starterGroupIds.map((id) => pack.groups.find((group) => group.id === id)!);
const others = pack.groups.filter((group) => !pack.starterGroupIds.includes(group.id));
const firstPart = suggested!.parts[0]!;
const needed = Math.ceil(firstPart.wordIds.length * 0.8);

async function database() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  return db;
}

/** Chooses the pack's suggested groups with the free picks, as onboarding does, before any answer. */
const chooseSuggested = (db: SqlDatabase) =>
  openStarterParts(
    db,
    {
      packId,
      packVersion: pack.version,
      groupIds: pack.starterGroupIds.map((id) => `${packId}/${id}`),
    },
    new Date('2025-12-31T10:00:00.000Z'),
  );

/** Answers these words right on two different days: learned. */
async function learn(db: SqlDatabase, wordIds: readonly string[]) {
  for (const wordId of wordIds) {
    for (const day of ['2026-01-01', '2026-01-02']) {
      await db.runAsync(
        `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
           answered_at, local_date, device_id, target_language, learner_language, pack_version)
         VALUES (?, ?, 'word-match', 'good', 1, 0, 900, ?, ?, 'd', ?, ?, ?)`,
        [
          `${wordId}-${day}`,
          wordId,
          `${day}T10:00:00.000Z`,
          day,
          pack.targetLanguage,
          pack.learnerLanguage,
          pack.version,
        ],
      );
    }
  }
}

/** Answers these words right today, once: not learned, and not until another day. */
async function answerToday(db: SqlDatabase, wordIds: readonly string[]) {
  for (const wordId of wordIds) {
    await db.runAsync(
      `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
         answered_at, local_date, device_id, target_language, learner_language, pack_version)
       VALUES (?, ?, 'word-match', 'good', 1, 0, 900, ?, ?, 'd', ?, ?, ?)`,
      [`today-${wordId}`, wordId, new Date().toISOString(), localDateOf(new Date()), pack.targetLanguage, pack.learnerLanguage, pack.version],
    );
  }
}

const card = (name: RegExp) => screen.getByRole('radio', { name });
const sources = (db: SqlDatabase) =>
  db.getAllAsync<{ part_id: string; source: string }>(
    'SELECT part_id, source FROM part_unlocks ORDER BY unlocked_at',
    [],
  );

describe('KeyListScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('recommends going on in the group whose part was finished, and opens it with the key', async () => {
    const db = await database();
    await chooseSuggested(db);
    await learn(db, firstPart.wordIds.slice(0, needed));
    await renderThemed(<KeyListScreen />);

    const recommended = await screen.findByRole('radio', {
      name: `Recomendado. ${suggested!.title}. Parte 2 · 1 llave`,
    });
    expect(recommended).toBeChecked();
    expect(screen.getByLabelText('1 llave')).toBeOnTheScreen();
    expect(screen.getByText('Una llave abre la parte siguiente de cualquier grupo.')).toBeOnTheScreen();
    // No word counts anywhere.
    // The parts to open show no word counts; only the parts on their way do.
    for (const radio of screen.getAllByRole('radio')) expect(within(radio).queryByText(/\d+ palabras?/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir con 1 llave' }));
    const opened = `${packId}/${suggested!.parts[1]!.id}`;
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/group',
      params: { id: `${packId}/${suggested!.id}`, part: opened, unlocked: '1', inPlace: '1' },
    });
    expect((await sources(db)).at(-1)).toEqual({
      part_id: opened,
      source: 'key',
    });
  });

  it('never blocks another choice: the key opens the group chosen instead', async () => {
    const db = await database();
    await chooseSuggested(db);
    await learn(db, firstPart.wordIds.slice(0, needed));
    await renderThemed(<KeyListScreen />);

    const other = others[0]!;
    await fireEvent.press(
      await screen.findByRole('radio', {
        name: new RegExp(`^${other.title}\\. Parte 1 · 1 llave`),
      }),
    );
    expect(card(new RegExp(`^${other.title}\\.`))).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir con 1 llave' }));
    expect((await sources(db)).at(-1)).toEqual({
      part_id: `${packId}/${other.parts[0]!.id}`,
      source: 'key',
    });
  });

  it('keeps the key for later', async () => {
    const db = await database();
    await chooseSuggested(db);
    await learn(db, firstPart.wordIds.slice(0, needed));
    await renderThemed(<KeyListScreen />);

    await fireEvent.press(
      await screen.findByRole('button', {
        name: 'Guardar la llave para más tarde',
      }),
    );
    expect(router.back).toHaveBeenCalled();
    expect((await loadKeyState(db, packId)).keys).toBe(1);
  });

  it('spends the free picks of a learner who studied before choosing, and keeps what they studied open', async () => {
    const db = await database();
    // Finished onboarding before the chooser existed: nothing stored, the suggested parts open, one word answered.
    await learn(db, firstPart.wordIds.slice(0, 1));
    await renderThemed(<KeyListScreen />);

    expect(await screen.findByText('Puedes abrir 3 partes sin gastar llaves.')).toBeOnTheScreen();
    // The suggested groups are open already, so they are not offered.
    expect(
      screen.queryByRole('radio', {
        name: new RegExp(`^(Recomendado\\. )?${secondSuggested!.title}\\.`),
      }),
    ).toBeNull();
    const other = others[0]!;
    expect(card(new RegExp(`^Recomendado\\. ${other.title}\\. Parte 1 · gratis`))).toBeChecked();

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir gratis' }));
    const opened = `${packId}/${other.parts[0]!.id}`;
    expect(await sources(db)).toEqual([{ part_id: opened, source: 'starter' }]);
    const open = (await loadKeyState(db, packId)).openPartIds;
    for (const group of [suggested!, secondSuggested!]) expect(open.has(`${packId}/${group.parts[0]!.id}`)).toBe(true);
    expect(open.has(opened)).toBe(true);
  });

  it('shows 0 keys and the closest part first, large, with the others as tiles', async () => {
    const db = await database();
    await chooseSuggested(db);
    // Two words of the second group's part learned: it is closer to its key than the first group's.
    await learn(db, secondSuggested!.parts[0]!.wordIds.slice(0, 2));
    await renderThemed(<KeyListScreen />);
    expect(await screen.findByText('0 llaves')).toBeOnTheScreen();
    expect(screen.getByText('Termina una parte para ganar una')).toBeOnTheScreen();
    expect(screen.getByText('La más cerca')).toBeOnTheScreen();
    expect(screen.queryByRole('radio')).toBeNull();
    const parts = screen.getAllByRole('button', { name: /^Ver / });
    expect(parts.length).toBeGreaterThanOrEqual(2);
    expect(parts[0]).toHaveAccessibleName(new RegExp(`^Ver ${secondSuggested!.title}, parte 1\\.`));
    await fireEvent.press(parts[0]!);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/group',
      params: { id: `${packId}/${secondSuggested!.id}`, part: expect.any(String) },
    });
  });

  it('says what was answered right today counts from another day, and what to do', async () => {
    const db = await database();
    await chooseSuggested(db);
    // The part closest to a key (the fewest words needed; the pack's order breaks a tie), every word it needs answered
    // right today only: all of it waits for tomorrow.
    const starters = pack.starterGroupIds.map((id) => pack.groups.find((group) => group.id === id)!.parts[0]!);
    const wordsNeeded = (part: (typeof starters)[number]) => Math.ceil(part.wordIds.length * 0.8);
    const nearest = starters.reduce((best, part) => (wordsNeeded(part) < wordsNeeded(best) ? part : best));
    await answerToday(db, nearest.wordIds.slice(0, wordsNeeded(nearest)));
    await renderThemed(<KeyListScreen />);
    expect(
      await screen.findByText(
        `Para obtener la llave, responde correctamente mañana ${wordsNeeded(nearest)} de las palabras que acertaste hoy.`,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(`${wordsNeeded(nearest)} mañana`)).toBeOnTheScreen();
  });

  it('asks only for the words still missing when more than that were answered right today', async () => {
    const db = await database();
    await chooseSuggested(db);
    const part = pack.groups.find((group) => group.id === pack.starterGroupIds[0])!.parts[0]!;
    const missing = 2;
    const wordsNeeded = Math.ceil(part.wordIds.length * 0.8);
    // All but two of the needed words learned, and six more answered right today: two are missing, however many wait.
    await learn(db, part.wordIds.slice(0, wordsNeeded - missing));
    await answerToday(db, part.wordIds.slice(wordsNeeded - missing, wordsNeeded - missing + 6));
    await renderThemed(<KeyListScreen />);
    expect(
      await screen.findByText(`Para obtener la llave, responde correctamente mañana ${missing} de las palabras que acertaste hoy.`),
    ).toBeOnTheScreen();
  });

  it('explains how a key is earned in a sheet from below', async () => {
    const db = await database();
    await chooseSuggested(db);
    await renderThemed(<KeyListScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: '¿Cómo se gana una llave?' }));
    expect(screen.getByText('Cada parte que terminas te da una llave.')).toBeOnTheScreen();
    expect(screen.getByText(/dos días distintos/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Entendido' }));
    await waitFor(() => expect(screen.queryByText('Cada parte que terminas te da una llave.')).toBeNull());
  });

  it('spends one key however many times it is pressed, or whichever part is chosen meanwhile', async () => {
    const db = await database();
    await chooseSuggested(db);
    await learn(db, firstPart.wordIds.slice(0, needed));
    await renderThemed(<KeyListScreen />);

    const button = await screen.findByRole('button', { name: 'Abrir con 1 llave' });
    await Promise.all([fireEvent.press(button), fireEvent.press(button), fireEvent.press(button)]);
    await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1));
    // One key, one part: the rest of the presses opened nothing and spent nothing.
    expect((await sources(db)).filter((row) => row.source === 'key')).toHaveLength(1);
    expect((await loadKeyState(db, packId)).keys).toBe(0);
  });
});
