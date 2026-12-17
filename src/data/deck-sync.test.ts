import { createCard, createDeck, listCards, listDecks, updateDeck } from './deck-repository';
import type { DeckTable } from './deck-repository';
import { syncDecks } from './deck-sync';
import type { DeckRow, SendDeckRows } from './deck-sync';
import type { FetchPage } from './download-cursor';
import { migrate } from './migrate';
import { hasUnsavedProgress } from './phone-owner';
import { createTestDatabase } from './test-database';

const now = new Date('2026-12-17T12:00:00.000Z');
const later = new Date('2026-12-18T12:00:00.000Z');

async function phone() {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

const serverDeck = (name: string, updatedAt: Date) => ({
  id: 'd1',
  name,
  target_language: 'en',
  learner_language: 'es',
  new_per_day: 10,
  created_at: now.toISOString(),
  updated_at: updatedAt.toISOString(),
  deleted_at: null,
  received_at: updatedAt.toISOString(),
});

const serverCard = {
  id: 'c1',
  deck_id: 'd1',
  term: 'luggage',
  translations: ['equipaje'],
  hint: null,
  example: null,
  example_translation: null,
  image_id: null,
  created_at: now.toISOString(),
  updated_at: now.toISOString(),
  deleted_at: null,
  received_at: now.toISOString(),
};

/** A server that answers each table with the given rows once, and records what it is sent. */
function server(rows: Partial<Record<DeckTable, unknown[]>> = {}) {
  const sent: { table: DeckTable; rows: readonly DeckRow[] }[] = [];
  const fetchPage =
    (table: DeckTable): FetchPage =>
    (after) =>
      Promise.resolve(after === null ? (rows[table] ?? []) : []);
  const send: SendDeckRows = (table, sending) => {
    sent.push({ table, rows: sending });
    return Promise.resolve();
  };
  return { sent, fetchPage, send };
}

describe('syncDecks', () => {
  it('sends a new deck and its cards, decks first, and then has nothing unsaved', async () => {
    const db = await phone();
    const id = await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, now);
    await createCard(db, id, { term: 'luggage', translations: ['equipaje'], hint: null, example: null, exampleTranslation: null, imageId: null }, now);
    const { sent, fetchPage, send } = server();
    await syncDecks(db, 'a', fetchPage, send);
    expect(sent.map((batch) => batch.table)).toEqual(['decks', 'deck_cards']);
    expect(sent[1]?.rows[0]).toMatchObject({ deck_id: id, translations: ['equipaje'] });
    expect(await hasUnsavedProgress(db, 'a')).toBe(false);
  });

  it('brings the account’s decks to a new phone', async () => {
    const db = await phone();
    const { sent, fetchPage, send } = server({ decks: [serverDeck('Viajes', now)], deck_cards: [serverCard] });
    await syncDecks(db, 'a', fetchPage, send);
    expect(await listDecks(db)).toMatchObject([{ id: 'd1', name: 'Viajes', cards: 1 }]);
    expect((await listCards(db, 'd1'))[0]?.translations).toEqual(['equipaje']);
    expect(sent).toEqual([]);
  });

  it('takes the server’s version when it is newer', async () => {
    const db = await phone();
    await syncDecks(db, 'a', server({ decks: [serverDeck('Viajes', now)] }).fetchPage, server().send);
    await syncDecks(db, 'b', server({ decks: [serverDeck('Aeropuerto', later)] }).fetchPage, server().send);
    expect((await listDecks(db))[0]?.name).toBe('Aeropuerto');
  });

  it('keeps the phone’s version when it is newer, and sends it', async () => {
    const db = await phone();
    await syncDecks(db, 'a', server({ decks: [serverDeck('Viajes', now)] }).fetchPage, server().send);
    await updateDeck(db, 'd1', { name: 'Mío', newPerDay: 10 }, later);
    const { sent, fetchPage, send } = server({ decks: [serverDeck('Viejo', now)] });
    await syncDecks(db, 'b', fetchPage, send);
    expect((await listDecks(db))[0]?.name).toBe('Mío');
    expect(sent[0]?.rows[0]).toMatchObject({ name: 'Mío' });
  });

  it('leaves a row dirty when it was edited while it travelled', async () => {
    const db = await phone();
    const id = await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, now);
    await syncDecks(db, 'a', server().fetchPage, () => updateDeck(db, id, { name: 'Otro', newPerDay: 10 }, later));
    expect(await hasUnsavedProgress(db, 'a')).toBe(true);
  });

  it('keeps a row waiting when the server refuses it', async () => {
    const db = await phone();
    await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, now);
    await expect(syncDecks(db, 'a', server().fetchPage, () => Promise.reject(new Error('Premium')))).rejects.toThrow('Premium');
    expect(await hasUnsavedProgress(db, 'a')).toBe(true);
  });

  it('leaves out a malformed row and a card without its deck', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const db = await phone();
    const { fetchPage, send } = server({ deck_cards: [{ ...serverCard, deck_id: 'gone' }, { ...serverCard, id: 'c2', translations: [] }] });
    await syncDecks(db, 'a', fetchPage, send);
    expect(await db.getAllAsync('SELECT id FROM deck_cards', [])).toEqual([]);
    jest.restoreAllMocks();
  });
});
