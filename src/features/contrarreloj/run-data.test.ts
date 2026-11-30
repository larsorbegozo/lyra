import { clockEndsAt } from '@/core/contrarreloj';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { listUnuploadedStudySessions } from '@/data/study-session-repository';

import { clockRules, RUN_FORMATS } from './formats';
import { loadRecords, loadRunWords, openRunStore, runCategory } from './run-data';
import { databaseWithTaughtWords } from './test-taught';

const NOW = new Date('2026-01-03T10:00:00.000Z');

async function openRun(taught = 12) {
  const db = await databaseWithTaughtWords(taught);
  const words = await loadRunWords(db, NOW);
  if (words === null) throw new Error('No taught words.');
  const store = await openRunStore({ db, now: () => NOW, run: { clock: 'fixed-60', exerciseType: RUN_FORMATS['yes-no'].exerciseType }, words });
  return { db, words, store, category: runCategory('fixed-60', RUN_FORMATS['yes-no'], words) };
}

describe('a timed run on the phone', () => {
  it('asks only taught words, once there are enough', async () => {
    expect(await loadRunWords(await databaseWithTaughtWords(9), NOW)).toBeNull();
    expect((await openRun(11)).words.words).toHaveLength(11);
  });

  it('stores every answer without a rating, with its run, and moves no card', async () => {
    const { db, words, store } = await openRun();
    const before = await listCards(db);
    const wordId = words.words[0]!.id;
    await store.submit({ wordId, correct: false, responseTimeMs: 700 }, NOW);
    await store.submit({ wordId, correct: true, responseTimeMs: 500 }, new Date(NOW.getTime() + 1));

    const stored = (await listReviewEvents(db)).filter((event) => event.runId === store.id);
    expect(stored.map(({ rating, correct, exerciseType }) => ({ rating, correct, exerciseType }))).toEqual([
      { rating: null, correct: false, exerciseType: 'contrarreloj-yes-no' },
      { rating: null, correct: true, exerciseType: 'contrarreloj-yes-no' },
    ]);
    expect(await listCards(db)).toEqual(before);
  });

  it('becomes a study session and a record only when it is finished', async () => {
    const { db, words, store, category } = await openRun();
    await store.submit({ wordId: words.words[0]!.id, correct: true, responseTimeMs: 500 }, NOW);
    expect(await loadRecords(db, [category])).toEqual([null]);

    const session = await store.finish(new Date(NOW.getTime() - 60_000));

    expect(session).toMatchObject({
      id: store.id,
      answers: 1,
      run: { clock: 'fixed-60', format: 'contrarreloj-yes-no', seed: store.id },
    });
    expect((await listUnuploadedStudySessions(db, 10)).map((each) => each.id)).toContain(store.id);
    expect(await loadRecords(db, [category])).toEqual([1]);
    expect(await loadRecords(db, [category], store.id)).toEqual([null]);
  });

  it('records nothing for a finished run with no answer', async () => {
    const { db, store } = await openRun();
    expect(await store.finish(NOW)).toBeNull();
    expect((await listUnuploadedStudySessions(db, 10)).map((each) => each.id)).not.toContain(store.id);
  });

  it('stores answers at the moment the clock counted them, so the clock can be replayed', async () => {
    const { db, words, store } = await openRun();
    const startedAt = NOW.getTime();
    const given = [
      { correct: true, at: startedAt + 5_000 },
      { correct: false, at: startedAt + 9_000 },
    ];
    for (const { correct, at } of given) {
      await store.submit({ wordId: words.words[0]!.id, correct, responseTimeMs: 400 }, new Date(at));
    }

    const stored = (await listReviewEvents(db)).filter((event) => event.runId === store.id);
    const replayed = clockEndsAt(
      clockRules('refill', RUN_FORMATS.choose),
      startedAt,
      stored.map((event) => ({ answeredAtMs: Date.parse(event.answeredAt), correct: event.correct })),
    );
    // 30 s, 2 more for the right answer, 3 fewer for the wrong one.
    expect(replayed).toBe(startedAt + 29_000);
  });
});
