import { deckImageUri, saveDeckImage, syncDeckImages } from './deck-images';
import type { DeckImageStore } from './deck-images';
import { createCard, createDeck, listCards, setDeleted, updateCard } from './deck-repository';
import { erasePhoneProgress } from './erase-progress';
import { migrate } from './migrate';
import { createTestDatabase } from './test-database';

const now = new Date('2026-12-17T12:00:00.000Z');
const old = '2026-12-01T12:00:00.000Z';

const card = { term: 'luggage', translations: ['equipaje'], hint: null, example: null, exampleTranslation: null, imageId: null };

async function phone() {
  const db = createTestDatabase();
  await migrate(db);
  const deckId = await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, now);
  const imageId = await saveDeckImage(db, 'cGljdHVyZQ==', now);
  await createCard(db, deckId, { ...card, imageId }, now);
  const [{ id: cardId }] = await listCards(db, deckId);
  const server = new Map<string, { jpeg: string; createdAt: string }>();
  const store: DeckImageStore = {
    upload: async (id, jpeg) => void server.set(id, { jpeg, createdAt: now.toISOString() }),
    download: async (id) => server.get(id)?.jpeg ?? null,
    list: async () => [...server].map(([id, { createdAt }]) => ({ id, createdAt })),
    remove: async (ids) => ids.forEach((id) => server.delete(id)),
  };
  const cardsSynced = () => db.runAsync('UPDATE deck_cards SET dirty = 0', []);
  return { db, deckId, imageId, cardId, server, store, cardsSynced };
}

describe('card pictures', () => {
  it('waits for the card to reach the server before sending its picture', async () => {
    const { db, imageId, server, store, cardsSynced } = await phone();
    await syncDeckImages(db, store, now);
    expect(server.size).toBe(0);
    await cardsSynced();
    await syncDeckImages(db, store, now);
    expect([...server.keys()]).toEqual([imageId]);
  });

  it('brings a picture this phone lacks, and lives without one the server lacks', async () => {
    const { db, imageId, server, store, cardsSynced } = await phone();
    await cardsSynced();
    await db.runAsync('DELETE FROM deck_images', []);
    await syncDeckImages(db, store, now);
    expect(await deckImageUri(db, imageId)).toBeNull();
    server.set(imageId, { jpeg: 'b3RyYQ==', createdAt: now.toISOString() });
    await syncDeckImages(db, store, now);
    expect(await deckImageUri(db, imageId)).toBe('data:image/jpeg;base64,b3RyYQ==');
  });

  it('removes from the server a picture no card shows any more, but not a new one', async () => {
    const { db, cardId, server, store } = await phone();
    await updateCard(db, cardId, { ...card, imageId: null }, now);
    server.set('replaced', { jpeg: '', createdAt: old });
    server.set('just-arrived', { jpeg: '', createdAt: now.toISOString() });
    await syncDeckImages(db, store, now);
    expect([...server.keys()]).toEqual(['just-arrived']);
  });

  it('keeps the picture of a card in the trash until its 30 days are over', async () => {
    const { db, imageId, cardId, server, store } = await phone();
    server.set(imageId, { jpeg: '', createdAt: old });
    await setDeleted(db, 'deck_cards', cardId, true, new Date(old));
    await syncDeckImages(db, store, now);
    expect(server.has(imageId)).toBe(true);
    await syncDeckImages(db, store, new Date('2027-01-05T12:00:00.000Z'));
    expect(server.has(imageId)).toBe(false);
  });

  it('removes the pictures of a deck whose time in the trash is over', async () => {
    const { db, deckId, imageId, server, store } = await phone();
    server.set(imageId, { jpeg: '', createdAt: old });
    await setDeleted(db, 'decks', deckId, true, new Date(old));
    await syncDeckImages(db, store, now);
    expect(server.has(imageId)).toBe(true);
    await syncDeckImages(db, store, new Date('2027-01-05T12:00:00.000Z'));
    expect(server.has(imageId)).toBe(false);
  });

  it('leaves with everything else when the phone is erased', async () => {
    const { db, imageId } = await phone();
    await erasePhoneProgress(db);
    expect(await deckImageUri(db, imageId)).toBeNull();
  });
});
