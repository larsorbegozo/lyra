import { createScheduler } from '@/core/learning';
import type { ReviewEvent } from '@/core/learning';

import {
  listDeckEvents,
  listRatedDeckEvents,
  loadDeckCardState,
  restoreDeckEvents,
  saveDeckAnswer,
  uploadPendingDeckEvents,
} from './deck-events';
import { createCard, createDeck, listCards, listDecks } from './deck-repository';
import { erasePhoneProgress } from './erase-progress';
import { migrate } from './migrate';
import { hasUnsavedProgress } from './phone-owner';
import { loadLastSessionStartedAt, saveStudySession } from './study-session-repository';
import { createTestDatabase } from './test-database';

const now = new Date('2026-12-17T12:00:00.000Z');

const event = (id: string, cardId: string, rating: ReviewEvent['rating']): ReviewEvent => ({
  id,
  wordId: cardId,
  exerciseType: 'type-word',
  rating,
  correct: true,
  hintsUsed: 0,
  responseTimeMs: 900,
  answeredAt: now.toISOString(),
  localDate: '2026-12-17',
  deviceId: 'phone',
  targetLanguage: 'en',
  learnerLanguage: 'es',
  packVersion: 1,
});

async function phone() {
  const db = createTestDatabase();
  await migrate(db);
  await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 10 }, now);
  const [deck] = await listDecks(db);
  await createCard(db, deck.id, { term: 'luggage', translations: ['equipaje'], hint: null, example: null, exampleTranslation: null, imageId: null }, now);
  const [card] = await listCards(db, deck.id);
  return { db, deckId: deck.id, cardId: card.id };
}

describe('deck answers', () => {
  it('are read back as events of their deck, and only rated ones move the card', async () => {
    const { db, deckId, cardId } = await phone();
    const scheduler = await createScheduler();
    await saveDeckAnswer(db, event('e1', cardId, null));
    expect(await loadDeckCardState(db, scheduler, cardId)).toBeNull();
    await saveDeckAnswer(db, event('e2', cardId, 'good'));
    expect((await listDeckEvents(db, deckId)).map((e) => e.id)).toEqual(['e1', 'e2']);
    expect((await loadDeckCardState(db, scheduler, cardId))?.reps).toBe(1);
    expect((await listRatedDeckEvents(db, '2026-12-17')).map((e) => e.id)).toEqual(['e2']);
    expect(await listRatedDeckEvents(db, '2026-12-16')).toEqual([]);
  });

  it('cannot be changed or deleted, except by erasing the phone', async () => {
    const { db, cardId } = await phone();
    await saveDeckAnswer(db, event('e1', cardId, 'good'));
    await expect(db.runAsync("UPDATE deck_review_events SET rating = 'easy'", [])).rejects.toThrow('append-only');
    await expect(db.runAsync('DELETE FROM deck_review_events', [])).rejects.toThrow('append-only');
    await erasePhoneProgress(db);
    expect(await listRatedDeckEvents(db)).toEqual([]);
  });

  it('upload once, and wait as unsaved progress until then', async () => {
    const { db, cardId } = await phone();
    await db.runAsync('UPDATE decks SET dirty = 0', []);
    await db.runAsync('UPDATE deck_cards SET dirty = 0', []);
    await saveDeckAnswer(db, event('e1', cardId, 'good'));
    expect(await hasUnsavedProgress(db, 'u1')).toBe(true);
    const send = jest.fn<Promise<void>, [readonly ReviewEvent[]]>().mockResolvedValue();
    expect(await uploadPendingDeckEvents(db, send, () => now)).toBe(1);
    expect(await uploadPendingDeckEvents(db, send, () => now)).toBe(0);
    expect(await hasUnsavedProgress(db, 'u1')).toBe(false);
  });

  it('come back from the server once, without the rows that are wrong', async () => {
    const { db } = await phone();
    const row = {
      id: 'e9',
      card_id: 'purged-on-the-server',
      exercise_type: 'type-word',
      rating: 'good',
      correct: true,
      hints_used: 0,
      response_time_ms: 900,
      answered_at: '2026-12-17T12:00:00+00:00',
      local_date: '2026-12-17',
      device_id: 'other',
      target_language: 'en',
      learner_language: 'es',
      received_at: '2026-12-17T12:00:01+00:00',
    };
    const bad = { ...row, id: 'e10', rating: 'great' };
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await restoreDeckEvents(db, 'u1', async () => [row, bad], () => now);
    expect((await listRatedDeckEvents(db)).map((e) => [e.id, e.wordId])).toEqual([['e9', 'purged-on-the-server']]);
  });

  it('a finished deck session does not count as a session of the path', async () => {
    const { db, deckId } = await phone();
    await saveStudySession(db, {
      id: 's1',
      startedAt: now.toISOString(),
      completedAt: now.toISOString(),
      localDate: '2026-12-17',
      answers: 3,
      deviceId: 'phone',
      targetLanguage: 'en',
      learnerLanguage: 'es',
      deckId,
    });
    expect(await loadLastSessionStartedAt(db)).toBeNull();
  });
});
