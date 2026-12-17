import {
  createCard,
  createDeck,
  listCards,
  listDecks,
  listTrash,
  loadDeck,
  setDeleted,
  updateCard,
  updateDeck,
} from './deck-repository';
import type { CardFields, DeckFields } from './deck-repository';
import { erasePhoneProgress, forgetAccountSync } from './erase-progress';
import { migrate } from './migrate';
import { hasUnsavedProgress } from './phone-owner';
import { createTestDatabase } from './test-database';

const now = new Date('2026-12-17T12:00:00.000Z');
const days = (count: number) => new Date(now.getTime() + count * 86_400_000);
const fields: DeckFields = { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 };
const card: CardFields = { term: 'luggage', translations: ['equipaje', 'valijas'], hint: null, example: null, exampleTranslation: null, imageId: null };

async function withDeck() {
  const db = createTestDatabase();
  await migrate(db);
  const id = await createDeck(db, fields, now);
  await createCard(db, id, card, now);
  const [stored] = await listCards(db, id);
  if (!stored) throw new Error('The card was not stored.');
  return { db, id, cardId: stored.id };
}

describe('decks and cards', () => {
  it('keeps a deck with its cards', async () => {
    const { db, id, cardId } = await withDeck();
    expect(await listDecks(db)).toEqual([{ ...fields, id, cards: 1 }]);
    expect(await listCards(db, id)).toEqual([{ ...card, id: cardId, deckId: id }]);
  });

  it('edits both, leaving the languages as they were made', async () => {
    const { db, id, cardId } = await withDeck();
    await updateDeck(db, id, { name: 'Aeropuerto', newPerDay: 5 }, days(1));
    await updateCard(db, cardId, { ...card, hint: 'de viaje' }, days(1));
    expect(await loadDeck(db, id)).toEqual({ ...fields, name: 'Aeropuerto', newPerDay: 5, id, cards: 1 });
    expect((await listCards(db, id))[0]?.hint).toBe('de viaje');
  });
});

describe('the trash', () => {
  it('takes a card and gives it back', async () => {
    const { db, id, cardId } = await withDeck();
    await setDeleted(db, 'deck_cards', cardId, true, now);
    expect(await listCards(db, id)).toEqual([]);
    expect(await listTrash(db, days(1))).toMatchObject([{ table: 'deck_cards', id: cardId, name: 'luggage' }]);
    await setDeleted(db, 'deck_cards', cardId, false, days(1));
    expect(await listCards(db, id)).toHaveLength(1);
  });

  it('shows a deleted deck and not its cards, which come back with it', async () => {
    const { db, id, cardId } = await withDeck();
    await setDeleted(db, 'deck_cards', cardId, true, now);
    await setDeleted(db, 'decks', id, true, now);
    expect(await listTrash(db, days(1))).toMatchObject([{ table: 'decks', id, name: 'Viajes' }]);
  });

  it(`forgets what was deleted over 30 days ago`, async () => {
    const { db, id } = await withDeck();
    await setDeleted(db, 'decks', id, true, now);
    expect(await listTrash(db, days(31))).toEqual([]);
  });
});

describe('decks and the account', () => {
  const synced = async () => {
    const all = await withDeck();
    await all.db.execAsync('UPDATE decks SET dirty = 0; UPDATE deck_cards SET dirty = 0;');
    return all;
  };

  it('counts a change not yet uploaded as unsaved progress', async () => {
    const { db, cardId } = await synced();
    expect(await hasUnsavedProgress(db, 'a')).toBe(false);
    await updateCard(db, cardId, card, days(1));
    expect(await hasUnsavedProgress(db, 'a')).toBe(true);
  });

  it('erases them with the phone', async () => {
    const { db } = await synced();
    await erasePhoneProgress(db);
    expect(await db.getAllAsync('SELECT id FROM decks UNION ALL SELECT id FROM deck_cards', [])).toEqual([]);
  });

  it('sends them again to the next account after a deleted one', async () => {
    const { db } = await synced();
    await forgetAccountSync(db);
    expect(await hasUnsavedProgress(db, 'a')).toBe(true);
  });
});
