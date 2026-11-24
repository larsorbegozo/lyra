import { render, screen } from '@testing-library/react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { createI18n } from '@/i18n/create-i18n';

import { HomeScreen } from './home-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));

beforeAll(() => {
  createI18n('es');
});

describe('HomeScreen', () => {
  it('shows how many words are stored, the start-up time and the first words with their examples', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await installPacks(db, BUNDLED_PACKS, new Date('2026-02-01T09:00:00.000Z'));
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 123 });
    const [first] = BUNDLED_PACKS[0]!.words;

    await render(<HomeScreen />);

    expect(await screen.findByText(`${BUNDLED_PACKS[0]!.words.length} palabras listas`)).toBeTruthy();
    expect(screen.getByText('Lista en 123 ms')).toBeTruthy();
    expect(screen.getByText(`${first!.term} = ${first!.translations.join(' / ')}`)).toBeTruthy();
    expect(screen.getByText(first!.example!)).toBeTruthy();
    expect(screen.getByText(first!.exampleTranslation!)).toBeTruthy();
  });
});
