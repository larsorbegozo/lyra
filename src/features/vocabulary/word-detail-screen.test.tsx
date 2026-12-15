import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';
import { firstTaughtWord } from '@/features/games/test-first-lesson';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { WordDetailScreen } from './word-detail-screen';
import { shownTerm } from '@/features/vocabulary/word-text';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ replace: jest.fn(), play: jest.fn() }),
  useAudioPlayerStatus: () => ({ playing: false }),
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

async function open(answerFirst: 'none' | 'right' | 'wrong', wordId?: string) {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  const word = await firstTaughtWord(db);
  if (answerFirst !== 'none') {
    const runner = await openSessionRunner({ db, now: () => new Date() });
    // One new word is asked in three rounds; the last one gives it its card.
    let state = await runner.begin({ kind: 'aprender', size: 3 });
    while (state.queue.length > 0) {
      state = await runner.submit(state, {
        wordId: word.id,
        exerciseType: 'choose-meaning',
        recallKind: 'recognition',
        correct: answerFirst === 'right',
        hintsUsed: 0,
        responseTimeMs: 800,
      });
    }
  }
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<WordDetailScreen wordId={wordId ?? word.id} />);
  return word;
}

describe('WordDetailScreen', () => {
  it('shows a word never studied: its translation, no next review and an empty history', async () => {
    const word = await open('none');
    expect(await screen.findByText(shownTerm(word))).toBeOnTheScreen();
    expect(screen.getByText('Nueva')).toBeOnTheScreen();
    expect(screen.getByText('Aún no la has estudiado.')).toBeOnTheScreen();
    expect(screen.getByText('Sin respuestas todavía.')).toBeOnTheScreen();
  });

  it('shows the state, the next review and the history of a word answered', async () => {
    await open('right');
    expect(await screen.findByText('Aprendiendo')).toBeOnTheScreen();
    expect(screen.getByText(/^Próximo repaso: |^Toca repasarla ahora\.$/)).toBeOnTheScreen();
    expect(screen.getAllByText('Elige el significado')).toHaveLength(3); // one per round
    expect(screen.getAllByText('Acierto')).toHaveLength(3);
  });

  it('marks a mistake with a word, not only a color', async () => {
    await open('wrong');
    expect((await screen.findAllByText('Fallo')).length).toBeGreaterThan(0);
  });

  it('offers the word, its example and the example said slowly', async () => {
    const word = await open('none');
    expect(await screen.findByRole('button', { name: `Escuchar «${shownTerm(word)}»` })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Escuchar' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Lento' })).toBeOnTheScreen();
  });

  it('says so when the word is not in the pack any more', async () => {
    await open('none', 'gone');
    expect(await screen.findByText('Esta palabra ya no está en tu paquete.')).toBeOnTheScreen();
  });

  it('goes back to the list', async () => {
    await open('none');
    await fireEvent.press(await screen.findByRole('button', { name: 'Volver a la lista' }));
    expect(router.back).toHaveBeenCalled();
  });
});
