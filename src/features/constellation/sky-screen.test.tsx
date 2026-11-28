import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { openStarterParts } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { SkyScreen } from './sky-screen';

jest.mock('@/features/startup/database-provider', () => ({
  useDatabase: jest.fn(),
}));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

const pack = BUNDLED_PACKS[0]!;
const packId = `${pack.targetLanguage}:${pack.learnerLanguage}`;
const started = pack.groups.find((group) => group.id === pack.starterGroupIds[0])!;
const untouched = pack.groups.find((group) => !pack.starterGroupIds.includes(group.id))!;

async function database() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  return db;
}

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

const star = (title: string, stage: string) => screen.getByRole('button', { name: `${title}. ${stage}` });

describe('SkyScreen', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it('is titled with the language and has a star for every group', async () => {
    await database();
    await renderThemed(<SkyScreen />);
    expect(await screen.findByText('Inglés')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^(?!Volver|Elegir qué abrir)/ })).toHaveLength(pack.groups.length);
  });

  it('opens the groups the learner starts with and leaves the others closed', async () => {
    await database();
    await renderThemed(<SkyScreen />);
    await screen.findByText('Inglés');
    expect(screen.getAllByRole('button', { name: /Abierto$/ })).toHaveLength(pack.starterGroupIds.length);
    expect(screen.getAllByRole('button', { name: /Sin abrir$/ })).toHaveLength(
      pack.groups.length - pack.starterGroupIds.length,
    );
  });

  it('grows a star with the words learned', async () => {
    const db = await database();
    const words = started.parts.flatMap((part) => part.wordIds);
    await learn(db, words.slice(0, Math.ceil(words.length / 2)));
    await renderThemed(<SkyScreen />);
    await screen.findByText('Inglés');
    expect(screen.getAllByRole('button', { name: /Más de la mitad aprendida$/ })).toHaveLength(1);
  });

  it('marks a group with every word learned, even one that was never opened', async () => {
    const db = await database();
    await learn(
      db,
      untouched.parts.flatMap((part) => part.wordIds),
    );
    await renderThemed(<SkyScreen />);
    await screen.findByText('Inglés');
    expect(screen.getAllByRole('button', { name: /Toda aprendida$/ })).toHaveLength(1);
  });

  it('opens the group of a star that is pressed', async () => {
    await database();
    await renderThemed(<SkyScreen />);
    await screen.findByText('Inglés');
    await fireEvent.press(screen.getAllByRole('button', { name: /Sin abrir$/ })[0]!);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/group',
      params: { id: expect.stringContaining('/') },
    });
  });

  it('shows no key while the learner holds none, and the count when they hold one', async () => {
    const db = await database();
    await renderThemed(<SkyScreen />);
    await screen.findByText('Inglés');
    expect(screen.queryByLabelText(/llaves?\. /)).toBeNull();
    // Finishing a part (80% of its words learned) earns a key.
    await learn(db, started.parts[0]!.wordIds);
    await renderThemed(<SkyScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: '1 llave. Elegir qué abrir' }));
    expect(router.push).toHaveBeenCalledWith('/keys');
  });

  it('offers the free picks of a learner who never chose where to start, and none once they have', async () => {
    const db = await database();
    await renderThemed(<SkyScreen />);
    expect(await screen.findByText('Puedes abrir 3 partes sin gastar llaves.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir qué abrir' }));
    expect(router.push).toHaveBeenCalledWith('/keys');

    const starterIds = pack.starterGroupIds.map((id) => `${packId}/${id}`);
    await openStarterParts(db, { packId, packVersion: pack.version, groupIds: starterIds }, new Date('2026-01-01'));
    await renderThemed(<SkyScreen />);
    await screen.findByText('Inglés');
    expect(screen.queryByText(/sin gastar llaves/)).toBeNull();
  });

  it('keeps a long group name whole for a screen reader', async () => {
    const db = await database();
    const long = 'Un grupo con un nombre larguísimo que no cabe en dos líneas';
    await db.runAsync('UPDATE word_groups SET title = ? WHERE id = ?', [long, `${packId}/${untouched.id}`]);
    await renderThemed(<SkyScreen />);
    expect(await screen.findByRole('button', { name: `${long}. Sin abrir` })).toBeOnTheScreen();
    expect(star(long, 'Sin abrir')).toBeOnTheScreen();
  });

  it('says so when no group is installed', async () => {
    const db = createTestDatabase();
    await migrate(db);
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<SkyScreen />);
    expect(await screen.findByText('Aún no hay grupos de palabras en tu cielo.')).toBeOnTheScreen();
  });
});
