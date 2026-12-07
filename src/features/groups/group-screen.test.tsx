import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { createScheduler } from '@/core/learning';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadKeyState, openStarterParts } from '@/data/part-unlock-repository';
import { saveCard } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { getWords } from '@/data/word-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { giveFeedback } from '@/ui/feedback';
import { renderThemed } from '@/ui/render-themed';

import { GroupScreen } from './group-screen';
import { openChosenPart } from './open-chosen-part';
import { shownTerm } from '@/features/vocabulary/word-text';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('@/ui/feedback', () => ({
  ...jest.requireActual<typeof import('@/ui/feedback')>('@/ui/feedback'),
  giveFeedback: jest.fn(),
}));
jest.mock('@/features/sync/syncer', () => ({
  ...jest.requireActual<typeof import('@/features/sync/syncer')>('@/features/sync/syncer'),
  requestSync: jest.fn(),
}));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

const pack = BUNDLED_PACKS[0]!;
const packId = `${pack.targetLanguage}:${pack.learnerLanguage}`;
const suggested = pack.groups.find((group) => group.id === pack.starterGroupIds[0])!;
const other = pack.groups.find((group) => !pack.starterGroupIds.includes(group.id))!;
const [first, second] = suggested.parts;
const needed = Math.ceil(first!.wordIds.length * 0.8);

async function database(groupId = suggested.id) {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: `${packId}/${groupId}` });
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
        [`${wordId}-${day}`, wordId, `${day}T10:00:00.000Z`, day, pack.targetLanguage, pack.learnerLanguage, pack.version],
      );
    }
  }
}

const termsOf = async (db: SqlDatabase, ids: readonly string[]) => [...(await getWords(db, ids)).values()].map(shownTerm);
const row = (term: string) => screen.queryByRole('button', { name: new RegExp(`^${term},`) });
const closedPart = (number: number) => screen.getByRole('image', { name: new RegExp(`parte ${number}: cerrada$`) });
const chip = (name: string) => screen.getByRole('radio', { name });
const next = () => fireEvent.press(screen.getByRole('radio', { name: /^Parte 2,/ }));
const shown = (number: number) =>
  expect(screen.getByRole('radio', { name: new RegExp(`^Parte ${number},`) }).props.accessibilityState.checked).toBe(true);
// The opening covers the group's screen.
const hidden = { includeHiddenElements: true };
const unlockShown = () => screen.queryByTestId('part-unlock', hidden);
const goOn = async () => fireEvent.press(await screen.findByRole('button', { name: 'Siguiente' }));
const loaded = () => screen.findByRole('header', { name: suggested.title });

/** A finger sliding the stars sideways by `x` and lifting. */
const slide = (x: number) =>
  act(async () => {
    fireGestureHandler(getByGestureTestId('group-parts'), [
      { state: State.BEGAN },
      { state: State.ACTIVE, translationX: x },
      { state: State.END, translationX: x, velocityX: 0 },
    ]);
  });

describe('GroupScreen', () => {
  beforeEach(() => {
    jest.mocked(router.push).mockClear();
    jest.mocked(giveFeedback).mockClear();
  });

  it('shows the part being studied: its stars, the way to its key and its words', async () => {
    const db = await database();
    await learn(db, first!.wordIds.slice(0, 2));
    await renderThemed(<GroupScreen />);
    expect(await loaded()).toBeOnTheScreen();
    shown(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver la constelación en grande' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/group-sky',
      params: { id: `${packId}/${suggested.id}`, part: `${packId}/${first!.id}` },
    });
    expect(screen.getByText(`Faltan ${needed - 2} palabras para la llave`)).toBeOnTheScreen();
    expect(screen.getByRole('progressbar', { name: `Hacia la llave: 2 de ${needed}` })).toBeOnTheScreen();
    for (const term of await termsOf(db, first!.wordIds)) expect(row(term)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /llave/ })).toBeNull();
  });

  it('names nothing of a closed part', async () => {
    const db = await database();
    await renderThemed(<GroupScreen />);
    await loaded();
    await next();
    expect(closedPart(2)).toBeOnTheScreen();
    expect(screen.getByText('Las palabras aparecen al abrir la parte.')).toBeOnTheScreen();
    expect(screen.getByText('Termina una parte abierta para ganar una llave.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ver la constelación en grande' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Repasar este grupo' })).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
    for (const term of await termsOf(db, second!.wordIds)) {
      expect(row(term)).toBeNull();
      expect(screen.queryByText(term)).toBeNull();
    }
  });

  it('opens the next part with the key a finished part earned, and keeps the first one open', async () => {
    const db = await database();
    await learn(db, first!.wordIds.slice(0, needed));
    await renderThemed(<GroupScreen />);
    expect(await screen.findByText('Parte terminada.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /llave/ })).toBeNull();
    await fireEvent.press(chip('Parte 2, se puede abrir'));
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir parte 2 · 1 llave' }));
    await goOn();
    expect(await screen.findByRole('radio', { name: 'Parte 2, abierta' })).toBeOnTheScreen();
    shown(2);
    const [term] = await termsOf(db, second!.wordIds);
    expect(row(term!)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /llave/ })).toBeNull();
    expect([...(await loadKeyState(db, packId)).openPartIds]).toEqual(
      expect.arrayContaining([`${packId}/${first!.id}`, `${packId}/${second!.id}`]),
    );
    expect(await db.getAllAsync('SELECT source FROM part_unlocks', [])).toEqual([{ source: 'key' }]);
  });

  it('plays the opening of the part a key opened once, and stays until Siguiente', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    const db = await database();
    await learn(db, first!.wordIds.slice(0, needed));
    await renderThemed(<GroupScreen />);
    await fireEvent.press(await screen.findByRole('radio', { name: 'Parte 2, se puede abrir' }));
    expect(unlockShown()).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir parte 2 · 1 llave' }));
    expect(await screen.findByTestId('part-unlock', hidden)).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('¡Parte 2 abierta!');
    // A tap skips the movement but keeps the screen.
    await fireEvent.press(screen.getByTestId('part-unlock-skip', hidden));
    expect(unlockShown()).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() => expect(unlockShown()).toBeNull());
    expect(giveFeedback).toHaveBeenCalledTimes(1);
    expect(giveFeedback).toHaveBeenCalledWith('milestone');
    // Another part and back: it is open, and plays nothing.
    await fireEvent.press(chip('Parte 1, abierta'));
    await fireEvent.press(chip('Parte 2, abierta'));
    expect(unlockShown()).toBeNull();
    announce.mockRestore();
  });

  it('plays the opening of the part the keys screen opened', async () => {
    const db = await database();
    await learn(db, first!.wordIds.slice(0, needed));
    const partId = `${packId}/${second!.id}`;
    await openChosenPart(db, { packId, packVersion: pack.version, partId, source: 'key' }, new Date());
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: `${packId}/${suggested.id}`, part: partId, unlocked: '1' });
    await renderThemed(<GroupScreen />);
    expect(await screen.findByText(`${second!.wordIds.length} palabras nuevas`)).toBeOnTheScreen();
    await goOn();
    shown(2);
  });

  it('keeps every part of a group not started closed, and offers it the key another group earned', async () => {
    await database(other.id);
    await renderThemed(<GroupScreen />);
    await screen.findByRole('header', { name: other.title });
    expect(closedPart(1)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /llave/ })).toBeNull();
  });

  it('offers a group not started a free pick while one is left, else a key earned elsewhere', async () => {
    const db = await database(other.id);
    await learn(db, first!.wordIds.slice(0, needed));
    await renderThemed(<GroupScreen />);
    expect(await screen.findByRole('button', { name: 'Abrir parte 1 · gratis' })).toBeOnTheScreen();

    const starterIds = pack.starterGroupIds.map((groupId) => `${packId}/${groupId}`);
    await openStarterParts(db, { packId, packVersion: pack.version, groupIds: starterIds }, new Date('2025-12-31'));
    await renderThemed(<GroupScreen />);
    expect(await screen.findByRole('button', { name: 'Abrir parte 1 · 1 llave' })).toBeOnTheScreen();
  });

  it('shows the part named by the key list first', async () => {
    await database();
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: `${packId}/${suggested.id}`, part: `${packId}/${second!.id}` });
    await renderThemed(<GroupScreen />);
    await loaded();
    shown(2);
  });

  it('changes part by sliding the header, and stays put at the ends and on a short slide', async () => {
    await database();
    await renderThemed(<GroupScreen />);
    await loaded();
    await slide(300);
    shown(1);
    await slide(-300);
    shown(2);
    await slide(-20);
    shown(2);
    await slide(300);
    shown(1);
  });

  it('opens a word whose row is pressed', async () => {
    const db = await database();
    await renderThemed(<GroupScreen />);
    await loaded();
    const [term] = await termsOf(db, first!.wordIds.slice(0, 1));
    await fireEvent.press(row(term!)!);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/words/[id]', params: { id: first!.wordIds[0] } });
  });

  it('says when the group is not in any installed pack', async () => {
    await database('gone');
    await renderThemed(<GroupScreen />);
    expect(await screen.findByText('Este grupo ya no está en tu paquete.')).toBeOnTheScreen();
  });
  it('offers a Repaso of the group once one of its words is taught, and not before', async () => {
    const db = await database();
    await openStarterParts(db, { packId, packVersion: pack.version, groupIds: [`${packId}/${suggested.id}`] }, new Date());
    await renderThemed(<GroupScreen />);
    expect(await loaded()).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Repasar este grupo' })).toBeNull();

    const scheduler = await createScheduler();
    const at = new Date('2026-01-02T10:00:00.000Z');
    await saveCard(db, scheduler.review(scheduler.newCard(first!.wordIds[0]!, at), 'good', at));
    await screen.unmount();
    await renderThemed(<GroupScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Repasar este grupo' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/repaso', params: { group: `${packId}/${suggested.id}` } });
  });
});
