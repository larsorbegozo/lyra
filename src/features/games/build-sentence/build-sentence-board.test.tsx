import { fireEvent, screen } from '@testing-library/react-native';

import type { StoredWord } from '@/data/word-repository';
import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { BuildSentenceBoard } from './build-sentence-board';
import { planBuildRound } from './round';

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ replace: jest.fn(), play: jest.fn() }),
  useAudioPlayerStatus: () => ({ playing: false }),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

const word: StoredWord = {
  ...testWord('more', 'more', ['más']),
  example: 'I need more sleep.',
  exampleTranslation: 'Necesito dormir más.',
  exampleOrder: 'one',
};

async function open() {
  const onAnswer = jest.fn();
  const onComplete = jest.fn();
  await renderThemed(
    <BuildSentenceBoard
      round={planBuildRound(word, () => 0.3)}
      onAnswer={onAnswer}
      onComplete={onComplete}
      onCannotListen={jest.fn()}
      autoplayAudio
    />,
  );
  return { onAnswer, onComplete };
}

const add = (text: string) => fireEvent.press(screen.getByRole('button', { name: `Añadir: ${text}` }));
const buildInOrder = async (texts: readonly string[]) => {
  for (const text of texts) await add(text);
};

describe('BuildSentenceBoard', () => {
  it('shows the translation as the clue and every tile in the bank, with the closing punctuation fixed', async () => {
    await open();
    expect(screen.getByText('Ordena la frase.')).toBeOnTheScreen();
    expect(screen.getByText('Necesito dormir más.')).toBeOnTheScreen();
    for (const text of ['I', 'need', 'more', 'sleep']) {
      expect(screen.getByRole('button', { name: `Añadir: ${text}` })).toBeOnTheScreen();
    }
    expect(screen.getByText('.')).toBeOnTheScreen();
  });

  it('moves a tile to the line and back', async () => {
    await open();
    await add('need');
    expect(screen.queryByRole('button', { name: 'Añadir: need' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar: need, posición 1 de 4' }));
    expect(screen.getByRole('button', { name: 'Añadir: need' })).toBeOnTheScreen();
  });

  it('asks for every tile before checking, and rates nothing', async () => {
    const { onAnswer } = await open();
    await add('I');
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByText('Coloca todas las palabras')).toBeOnTheScreen();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('reports a right line once and ends the round on Continuar', async () => {
    const { onAnswer, onComplete } = await open();
    await buildInOrder(['I', 'need', 'more', 'sleep']);
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'more', correct: true, hintsUsed: 0 }));
    expect(screen.getByRole('header', { name: '¡Muy bien!' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reports a wrong line, marks the tiles in the wrong place and shows the right sentence', async () => {
    const { onAnswer } = await open();
    await buildInOrder(['need', 'I', 'more', 'sleep']);
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'more', correct: false }));
    expect(screen.getByRole('button', { name: 'need, incorrecta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'I, incorrecta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'more, correcta' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Casi…' })).toBeOnTheScreen();
    expect(screen.getByText('El orden correcto')).toBeOnTheScreen();
  });

  it('places the next right tile with the hint, locks it, and counts one hint', async () => {
    const { onAnswer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Pista' }));
    expect(screen.getByRole('button', { name: 'I, colocada con la pista' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Pista' })).toBeNull();
    await buildInOrder(['need', 'more', 'sleep']);
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ correct: true, hintsUsed: 1 }));
  });
});
