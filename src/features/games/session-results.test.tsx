import { screen } from '@testing-library/react-native';

import type { SessionGains } from '@/core/constellation';
import { renderThemed } from '@/ui/render-themed';

import { SessionResults } from './session-results';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const render = (props: Partial<Parameters<typeof SessionResults>[0]> & { summary: SessionGains | null }) =>
  renderThemed(<SessionResults title="Sesión completa" note={null} answers={{ total: 6, correct: 5 }} actions={null} {...props} />);

describe('SessionResults', () => {
  it('shows the new words big, once, and the words that moved up as a card', async () => {
    await render({ summary: { newWords: 5, movedUp: 1 } });
    expect(screen.getByText('+5', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByLabelText('5 palabras nuevas')).toBeOnTheScreen();
    expect(screen.queryByText('Nuevas')).toBeNull();
    expect(screen.getByLabelText('1 subió de estado')).toBeOnTheScreen();
  });

  it('says nothing about a gain of zero, and shows the words that moved up big when none are new', async () => {
    await render({ summary: { newWords: 0, movedUp: 3 } });
    expect(screen.getByText('+3', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByLabelText(/nueva/)).toBeNull();
    expect(screen.queryByText('Subieron')).toBeNull();
    await render({ summary: { newWords: 0, movedUp: 0 } });
    expect(screen.queryByText(/\+|nueva|subi/i, { includeHiddenElements: true })).toBeNull();
  });

  it('has Lyra react to how the session went', async () => {
    await render({ answers: { total: 6, correct: 6 }, summary: null });
    expect(screen.getByRole('header', { name: '¡Impecable!' })).toBeOnTheScreen();
    expect(screen.getByText(/Sin un fallo|a la primera|tropiezo/)).toBeOnTheScreen();
  });

  it('says the share of words right the first time, rounded down', async () => {
    await render({ answers: { total: 6, correct: 5 }, summary: null });
    expect(screen.getByLabelText(/83\s?% de aciertos/)).toBeOnTheScreen();
  });

  it('shows the title it is given and its note', async () => {
    await render({ title: 'Repaso completo', note: 'Una nota.', summary: null });
    expect(screen.getByText('Repaso completo')).toBeOnTheScreen();
    expect(screen.getByText('Una nota.')).toBeOnTheScreen();
  });
});
