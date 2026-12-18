import { createScheduler } from '@/core/learning';
import type { ReviewEvent } from '@/core/learning';

import { saveDeckAnswer } from './deck-events';
import { createCard, createDeck, listCards, listDecks, setDeleted } from './deck-repository';
import { deckCandidates, loadDeckStudy } from './deck-study';
import { migrate } from './migrate';
import { createTestDatabase } from './test-database';

const day = (n: number) => new Date(2026, 11, n, 12);

async function deckOf(terms: string[], newPerDay: number) {
  const db = createTestDatabase();
  await migrate(db);
  await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay }, day(1));
  const [deck] = await listDecks(db);
  for (const [index, term] of terms.entries()) {
    await createCard(db, deck.id, { term, translations: [term], hint: null, example: null, exampleTranslation: null, imageId: null }, new Date(day(1).getTime() + index));
  }
  const ids = (await listCards(db, deck.id)).map((card) => card.id);
  let n = 0;
  const answer = (cardId: string, rating: ReviewEvent['rating'], at: Date) =>
    saveDeckAnswer(db, {
      id: `e${(n += 1)}`,
      wordId: cardId,
      exerciseType: 'type-word',
      rating,
      correct: true,
      hintsUsed: 0,
      responseTimeMs: 1,
      answeredAt: at.toISOString(),
      localDate: `2026-12-${String(at.getDate()).padStart(2, '0')}`,
      deviceId: 'phone',
      targetLanguage: 'en',
      learnerLanguage: 'es',
      packVersion: 1,
    });
  const candidates = async (now: Date) => {
    const study = await loadDeckStudy(db, await createScheduler(), deck.id);
    if (!study) throw new Error('no deck');
    const { dueWordIds, newWords } = deckCandidates(study, now);
    return { due: dueWordIds, fresh: newWords.map((word) => word.wordId) };
  };
  return { db, ids, answer, candidates };
}

describe('what a deck session draws from', () => {
  it('offers as many new cards as the day allows, in the deck’s order', async () => {
    const { ids, candidates } = await deckOf(['a', 'b', 'c'], 2);
    expect(await candidates(day(10))).toEqual({ due: [], fresh: ids.slice(0, 2) });
  });

  it('counts the cards first answered today against the day, and renews the next day', async () => {
    const { ids, answer, candidates } = await deckOf(['a', 'b', 'c'], 2);
    await answer(ids[0], 'good', day(10));
    expect((await candidates(day(10))).fresh).toEqual([ids[1]]);
    expect((await candidates(day(11))).fresh).toEqual([ids[1], ids[2]]);
  });

  it('keeps a card that was met but never rated as new, without counting it twice', async () => {
    const { ids, answer, candidates } = await deckOf(['a', 'b', 'c'], 2);
    await answer(ids[0], null, day(10));
    expect((await candidates(day(10))).fresh).toEqual([ids[0], ids[1]]);
  });

  it('asks a rated card again once it is due, and not before', async () => {
    const { ids, answer, candidates } = await deckOf(['a'], 2);
    await answer(ids[0], 'good', day(10));
    expect((await candidates(day(10))).due).toEqual([]);
    expect((await candidates(new Date(2027, 11, 10))).due).toEqual(ids);
  });

  it('leaves a deleted card out', async () => {
    const { db, ids, candidates } = await deckOf(['a', 'b'], 5);
    await setDeleted(db, 'deck_cards', ids[0], true, day(10));
    expect((await candidates(day(10))).fresh).toEqual([ids[1]]);
  });
});
