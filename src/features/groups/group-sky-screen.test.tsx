import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { getWords } from '@/data/word-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { shownTerm } from '@/features/vocabulary/word-text';
import { renderThemed } from '@/ui/render-themed';

import { GroupSkyScreen, skyColumns } from './group-sky-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('@/features/audio/use-word-clips', () => ({ useWordClips: () => ({ clipFor: () => null }) }));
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
const group = pack.groups.find((candidate) => candidate.id === pack.starterGroupIds[0])!;
const part = group.parts[0]!;

it('names every word of the part, and a pressed star leads to its detail', async () => {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: `${packId}/${group.id}`, part: `${packId}/${part.id}` });
  const words = await getWords(db, part.wordIds);
  const first = words.get(part.wordIds[0]!)!;

  await renderThemed(<GroupSkyScreen />);
  expect(await screen.findByRole('header', { name: group.title })).toBeOnTheScreen();
  expect(screen.getByText('Parte 1')).toBeOnTheScreen();
  // The rows are placed once the width is known.
  await fireEvent(screen.getByTestId('sky-rows'), 'layout', { nativeEvent: { layout: { width: 360, height: 400 } } });
  for (const word of words.values()) {
    expect(screen.getByRole('button', { name: `${shownTerm(word)}, Nueva` })).toBeOnTheScreen();
  }
  await fireEvent.press(screen.getByRole('button', { name: `${shownTerm(first)}, Nueva` }));
  await fireEvent.press(screen.getByRole('button', { name: `${shownTerm(first)}, ${first.translations[0]}` }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/words/[id]', params: { id: first.id } });
});

it('uses fewer columns for long words and large text, so no word is split', () => {
  expect(skyColumns(['to go', 'water'], 1)).toBe(4);
  expect(skyColumns(['to understand'], 1)).toBe(4);
  expect(skyColumns(['information'], 1)).toBe(3);
  expect(skyColumns(['water'], 1.4)).toBe(3);
  expect(skyColumns(['water'], 2.5)).toBe(2);
});
