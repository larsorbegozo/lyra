import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';
import { FIRST_LESSON_PART, firstTaughtWord } from '@/features/games/test-first-lesson';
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
    useIsFocused: () => true,
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

const pack = BUNDLED_PACKS[0]!;
const titleOf = (id: string) => pack.groups.find((group) => group.id === id)!.title;
// The path teaches the first part of the pack's first group; that is the group the learner has opened here.
const starter = FIRST_LESSON_PART.groupId;
const unopened = pack.groups.find((group) => group.id !== starter)!;

/** A database with the pack installed, and the first new word answered once (so it is Aprendiendo). */
async function database(install: boolean): Promise<{ db: SqlDatabase; learned: string }> {
  const db = createTestDatabase();
  await migrate(db);
  if (!install) return { db, learned: '' };
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  const runner = await openSessionRunner({ db, now: () => new Date() });
  // One new word is asked in three rounds; the last one gives it its card.
  let state = await runner.begin({ kind: 'aprender', size: 3 });
  const learned = state.queue[0]!.wordId;
  while (state.queue.length > 0) {
    state = await runner.submit(state, {
      wordId: learned,
      exerciseType: 'choose-meaning',
      recallKind: 'recognition',
      correct: true,
      hintsUsed: 0,
      responseTimeMs: 800,
    });
  }
  return { db, learned };
}

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<WordsScreen />);
}

const tile = (title: string) => screen.findByRole('button', { name: new RegExp(`^${title}\\.`) });
const openSearch = () => fireEvent.press(screen.getByRole('button', { name: 'Abrir búsqueda' }));
const search = (text: string) => fireEvent.changeText(screen.getByLabelText('Buscar palabra'), text);

describe('WordsScreen', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it('opens on a row per topic with its words and how much is learned', async () => {
    const { db } = await database(true);
    await show(db);
    const open = await tile(titleOf(starter!));
    // A word taught once already counts: the row says how many the learner has started, not mastered.
    expect(open.props.accessibilityLabel).toMatch(/^.+\. \d+ palabras\. 1\s*% aprendido$/);
    expect(await tile(unopened.title)).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(`^${pack.groups.reduce((sum, group) => sum + group.parts.reduce((words, part) => words + part.wordIds.length, 0), 0)} palabras$`))).toBeOnTheScreen();
    await fireEvent.press(open);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/group',
      params: expect.objectContaining({ id: expect.stringContaining(`/${starter}`) }),
    });
  });

  it('filters by state from the filter button, and a word that was answered is no longer new', async () => {
    const { db, learned } = await database(true);
    const word = await firstTaughtWord(db);
    await show(db);
    await tile(titleOf(starter!));
    expect(screen.queryByRole('radio', { name: 'Aprendiendo' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Filtrar por estado' })).toBeNull();
    await openSearch();
    await fireEvent.press(screen.getByRole('button', { name: 'Filtrar por estado' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Aprendiendo' }));
    expect(learned).toBe(word.id);
    expect(screen.getByText(shownTerm(word))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Filtrar por estado. Activo: Aprendiendo' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: 'Dominadas' }));
    expect(await screen.findByText('Ninguna palabra coincide.')).toBeOnTheScreen();
  });

  it('searches the word and its translation, and clears the filters from the empty message', async () => {
    const { db } = await database(true);
    await show(db);
    await tile(titleOf(starter!));
    await openSearch();
    expect(screen.getByText('Explora todas las palabras')).toBeOnTheScreen();
    await search('zzzz');
    expect(screen.queryByText('Explora todas las palabras')).toBeNull();
    expect(await screen.findByText('Ninguna palabra coincide.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.queryByText('Ninguna palabra coincide.')).toBeNull();
    expect(screen.getByLabelText('Buscar palabra').props.value).toBe('');

    await search('zzzz');
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar búsqueda' }));
    expect(screen.queryByLabelText('Buscar palabra')).toBeNull();
    expect(screen.queryByText('Ninguna palabra coincide.')).toBeNull();
  });

  it('never lists a word of a closed part, and says there are matches there', async () => {
    const { db } = await database(true);
    const id = unopened.parts[0]!.wordIds[0]!;
    const hidden = pack.words.find((word) => word.id === id)!;
    await show(db);
    await tile(titleOf(starter!));
    await openSearch();
    await search(hidden.term);
    expect(await screen.findByText('También hay coincidencias en partes cerradas.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: new RegExp(`, ${unopened.title}$`) })).toBeNull();
  });

  it('opens the detail of a word that is searched and pressed', async () => {
    const { db } = await database(true);
    const word = await firstTaughtWord(db);
    await show(db);
    await tile(titleOf(starter!));
    await openSearch();
    await search(word.term);
    const [row] = await screen.findAllByRole('button', { name: new RegExp(`^${shownTerm(word)},`) });
    await fireEvent.press(row!);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/words/[id]', params: { id: word.id } });
  });

  it('says there are no words yet when nothing is installed', async () => {
    const { db } = await database(false);
    await show(db);
    expect(await screen.findByText('Aún no hay palabras.')).toBeOnTheScreen();
  });
});
