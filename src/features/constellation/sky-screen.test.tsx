import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { listWords } from '@/data/word-repository';
import { openSessionRunner } from '@/features/games/session-runner';
import { FIRST_LESSON_CHAPTER, FIRST_LESSON_INDEX, firstTaughtWord } from '@/features/games/test-first-lesson';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { SkyCard } from './sky-card';
import { SkyScreen } from './sky-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

const taught = FIRST_LESSON_CHAPTER;
const chapters = BUNDLED_PACKS[0]!.chapters.length;

async function database(learn: number) {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  if (learn > 0) {
    const runner = await openSessionRunner({ db, now: () => new Date() });
    let state = await runner.begin(learn);
    for (const item of [...state.queue]) {
      state = await runner.submit(state, {
        wordId: item.wordId,
        exerciseType: 'choose-meaning',
        recallKind: 'recognition',
        correct: true,
        hintsUsed: 0,
        responseTimeMs: 800,
      });
    }
  }
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  return db;
}

describe('SkyScreen', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it('opens on the chapter being worked on, says how many stars are lit and lists its words', async () => {
    const db = await database(3);
    const first = await firstTaughtWord(db);
    await renderThemed(<SkyScreen />);
    expect(await screen.findByText(`Capítulo ${FIRST_LESSON_INDEX + 1} de ${chapters}`)).toBeOnTheScreen();
    expect(screen.getByText(taught.title)).toBeOnTheScreen();
    expect(
      screen.getByRole('image', {
        name: `Constelación de ${taught.title}: 3 de ${taught.wordIds.length} estrellas encendidas`,
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText(first.term)).toBeOnTheScreen();
  });

  it('names the sky with the chapter title when only one star is lit', async () => {
    await database(1);
    await renderThemed(<SkyScreen />);
    expect(
      await screen.findByRole('image', {
        name: `Constelación de ${taught.title}: 1 de ${taught.wordIds.length} estrellas encendida`,
      }),
    ).toBeOnTheScreen();
  });

  it('moves between chapters with the arrows and stops at both ends', async () => {
    await database(0);
    await renderThemed(<SkyScreen />);
    await screen.findByText(`Capítulo 1 de ${chapters}`);
    await fireEvent.press(screen.getByRole('button', { name: 'Capítulo anterior' }));
    expect(screen.getByText(`Capítulo 1 de ${chapters}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Capítulo siguiente' }));
    expect(screen.getByText(`Capítulo 2 de ${chapters}`)).toBeOnTheScreen();
    for (let i = 0; i < chapters + 2; i += 1)
      await fireEvent.press(screen.getByRole('button', { name: 'Capítulo siguiente' }));
    expect(screen.getByText(`Capítulo ${chapters} de ${chapters}`)).toBeOnTheScreen();
  });

  it('leads to the group of the chapter shown', async () => {
    await database(0);
    await renderThemed(<SkyScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: /^Ver el grupo / }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/group', params: { id: expect.stringContaining('/') } });
  });

  it('opens the word of a row that is pressed', async () => {
    const db = await database(0);
    const [first] = await listWords(db, 1);
    await renderThemed(<SkyScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`^${first.term},`) }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/words/[id]', params: { id: first.id } });
  });
});

describe('SkyCard', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it('shows the current chapter on Home and opens the sky when pressed', async () => {
    await database(2);
    await renderThemed(<SkyCard />);
    const card = await screen.findByRole('button', { name: /Toca para abrir tu constelación/ });
    // The caption repeats what the button's label already says, so a screen reader skips it.
    expect(
      screen.getByText(`${taught.title} · 2 de ${taught.wordIds.length}`, { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await fireEvent.press(card);
    expect(router.push).toHaveBeenCalledWith('/sky');
  });

  it('shows nothing when no words are installed', async () => {
    const db = createTestDatabase();
    await migrate(db);
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<SkyCard />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
