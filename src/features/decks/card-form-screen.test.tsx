import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { createDeck, listCards } from '@/data/deck-repository';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { CardFormScreen } from './card-form-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('./use-access', () => ({ useAccess: () => 'open' }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn() },
    Redirect: () => null,
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});
jest.mock('expo-haptics', () => ({}));
jest.mock('./picture-field', () => ({ PictureField: () => null }));

describe('CardFormScreen', () => {
  async function show() {
    const db = createTestDatabase();
    await migrate(db);
    const deck = await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, new Date());
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    jest.mocked(useLocalSearchParams).mockReturnValue({ deck });
    await renderThemed(<CardFormScreen />);
    await screen.findByLabelText('Palabra');
    return { db, deck };
  }

  it('says what is missing and stores nothing', async () => {
    const { db, deck } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('Escribe la palabra.')).toBeOnTheScreen();
    expect(screen.getByText('Escribe al menos una traducción.')).toBeOnTheScreen();
    expect(await listCards(db, deck)).toEqual([]);
  });

  it('adds the card, with each translation on its own', async () => {
    const { db, deck } = await show();
    await fireEvent.changeText(screen.getByLabelText('Palabra'), ' luggage ');
    await fireEvent.changeText(screen.getByLabelText('Traducción'), 'equipaje; valijas ;');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await listCards(db, deck)).toMatchObject([{ term: 'luggage', translations: ['equipaje', 'valijas'], hint: null }]);
  });
});
