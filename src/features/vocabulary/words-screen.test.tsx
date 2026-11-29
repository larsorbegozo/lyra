import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { listWords } from '@/data/word-repository';
import { openSessionRunner } from '@/features/games/session-runner';
import { firstTaughtWord } from '@/features/games/test-first-lesson';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { WordsScreen } from './words-screen';
import { shownTerm } from '@/features/vocabulary/word-text';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Stack: { Screen: () => null },
    useScrollToTop: jest.fn(),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

const packSize = BUNDLED_PACKS[0]!.words.length;

/** A database with the pack installed, and the first new word answered once (so it is Aprendiendo). */
async function database(install: boolean): Promise<{ db: SqlDatabase; learned: string }> {
  const db = createTestDatabase();
  await migrate(db);
  if (!install) return { db, learned: '' };
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  const runner = await openSessionRunner({ db, now: () => new Date() });
  const state = await runner.begin({ kind: 'aprender', size: 1 });
  const [item] = state.queue;
  await runner.submit(state, {
    wordId: item.wordId,
    exerciseType: 'choose-meaning',
    recallKind: 'recognition',
    correct: true,
    hintsUsed: 0,
    responseTimeMs: 800,
  });
  return { db, learned: item.wordId };
}

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<WordsScreen />);
}

describe('WordsScreen', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it('lists the words with their state and how many there are', async () => {
    const { db } = await database(true);
    await show(db);
    expect(await screen.findByText(`${packSize} palabras`)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Palabras' })).toBeOnTheScreen();
    expect(screen.getAllByText('Nueva').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Aprendiendo').length).toBeGreaterThan(0);
  });

  it('filters by state, and a word that was answered is no longer new', async () => {
    const { db, learned } = await database(true);
    const word = await firstTaughtWord(db);
    await show(db);
    await screen.findByText(`${packSize} palabras`);
    await fireEvent.press(screen.getByRole('radio', { name: 'Aprendiendo' }));
    expect(learned).toBe(word.id);
    expect(screen.getByText(shownTerm(word))).toBeOnTheScreen();
    expect(screen.queryAllByText('Nueva')).toHaveLength(0);
    await fireEvent.press(screen.getByRole('radio', { name: 'Dominadas' }));
    expect(await screen.findByText('Ninguna palabra coincide.')).toBeOnTheScreen();
  });

  it('searches the word and its translation, and clears the filters from the empty message', async () => {
    const { db } = await database(true);
    await show(db);
    await screen.findByText(`${packSize} palabras`);
    await fireEvent.changeText(screen.getByLabelText('Buscar palabra'), 'zzzz');
    expect(await screen.findByText('Ninguna palabra coincide.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.queryByText('Ninguna palabra coincide.')).toBeNull();
    expect(screen.getByLabelText('Buscar palabra').props.value).toBe('');
  });

  it('opens the detail of the word that is pressed', async () => {
    const { db } = await database(true);
    const [word] = await listWords(db, 1);
    await show(db);
    await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`^${shownTerm(word)},`) }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/words/[id]', params: { id: word.id } });
  });

  it('says there are no words yet when nothing is installed', async () => {
    const { db } = await database(false);
    await show(db);
    expect(await screen.findByText('Aún no hay palabras.')).toBeOnTheScreen();
  });
});
