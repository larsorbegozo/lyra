import { createScheduler, replayEvents, wordState } from '@/core/learning';
import type { GameResult, Scheduler } from '@/core/learning';
import { NEW_PER_STEP } from '@/core/path';
import { DEFAULT_SESSION_SIZE, isSessionComplete, SESSION_ROUNDS } from '@/core/session';
import type { SessionState } from '@/core/session';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { loadFirstPackPath } from '@/data/session-candidates';
import { migrate } from '@/data/migrate';
import { loadPackHistory } from '@/data/learned-words';
import { loadPackKeys } from '@/data/part-unlock-repository';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { saveSessionSize } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listUnuploadedStudySessions } from '@/data/study-session-repository';
import { createTestDatabase } from '@/data/test-database';

import { loadPlacementPack, recordPlacement } from '@/features/placement/start-point';

import { listDeckEvents } from '@/data/deck-events';
import { createCard, createDeck, listDecks } from '@/data/deck-repository';
import { openSessionRunner } from './session-runner';
import type { SessionRunner } from './session-runner';

/** Leaves a session in the order it was planned, which is what most of these tests are about. */
const asPlanned = () => 0.999999;

let scheduler: Scheduler;

beforeAll(async () => {
  scheduler = await createScheduler();
});

async function setUp(start: string): Promise<{ runner: SessionRunner; db: SqlDatabase; clock: { at: Date } }> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  const clock = { at: new Date(start) };
  return { db, clock, runner: await openSessionRunner({ db, now: () => clock.at, random: asPlanned }) };
}

const result = (wordId: string, correct: boolean): GameResult => ({
  wordId,
  exerciseType: 'word-match',
  recallKind: 'recognition',
  correct,
  hintsUsed: 0,
  responseTimeMs: 1500,
});

/** Plays a whole session: every third word is wrong on the first try and right on the retry. */
async function playToEnd(runner: SessionRunner, clock: { at: Date }, state: SessionState): Promise<{ answers: number; end: SessionState }> {
  let answers = 0;
  let current = state;
  while (!isSessionComplete(current)) {
    const item = current.queue[0];
    const correct = item.retry || answers % 3 !== 2;
    clock.at = new Date(clock.at.getTime() + 4000);
    current = await runner.submit(current, result(item.wordId, correct));
    answers += 1;
  }
  return { answers, end: current };
}

const play = async (runner: SessionRunner, clock: { at: Date }, state: SessionState): Promise<number> =>
  (await playToEnd(runner, clock, state)).answers;

describe('session runner', () => {
  it('runs a 20-item session: three rounds per new word, retries unrated, and only round 3 schedules a word', async () => {
    const { runner, db, clock } = await setUp('2026-02-01T09:00:00.000Z');
    const state = await runner.begin({ kind: 'aprender' });
    // Aprender teaches one step of the path: its words, at most NEW_PER_STEP, even when the session has room for more.
    const newWords = state.queue.length / SESSION_ROUNDS.length;
    expect(newWords).toBeGreaterThan(0);
    expect(newWords).toBeLessThanOrEqual(Math.min(NEW_PER_STEP, DEFAULT_SESSION_SIZE / SESSION_ROUNDS.length));
    expect(state.queue.every((item) => item.kind === 'new')).toBe(true);
    expect(state.queue.slice(0, newWords).every((item) => item.round === 1)).toBe(true);

    const answers = await play(runner, clock, state);
    expect(answers).toBeGreaterThan(state.queue.length);

    const events = await listReviewEvents(db);
    expect(events).toHaveLength(state.queue.length);
    expect(new Set(events.map((event) => event.wordId)).size).toBe(newWords);
    const rated = events.filter((event) => event.rating !== null);
    expect(rated).toHaveLength(newWords);
    // A new word is never easy on its first day.
    expect(rated.every((event) => event.rating !== 'easy')).toBe(true);
    expect(events.filter((event) => !event.correct).length).toBeGreaterThan(0);
    expect(new Set(events.map((event) => event.deviceId)).size).toBe(1);
    expect(events[0]).toMatchObject({ targetLanguage: 'en', learnerLanguage: 'es', exerciseType: 'word-match' });
    expect(new Set(events.map((event) => event.id)).size).toBe(events.length);

    const cards = await listCards(db);
    expect(cards.size).toBe(newWords);
    for (const card of cards.values()) {
      expect(Date.parse(card.dueAt)).toBeGreaterThan(Date.parse('2026-02-01T09:00:00.000Z'));
    }
    // The cache is never the source of truth: replaying the stored events gives the same cards.
    expect(replayEvents(scheduler, events)).toEqual(cards);
  });

  it("plans the learner's session size unless one is asked for", async () => {
    const { runner, db } = await setUp('2026-02-01T09:00:00.000Z');
    await saveSessionSize(db, 10, new Date('2026-02-01T08:00:00.000Z'));
    // Three items per new word: a session of 10 holds 3 words, and one of 6 holds 2.
    expect((await runner.begin({ kind: 'aprender' })).queue).toHaveLength(9);
    expect((await runner.begin({ kind: 'aprender', size: 6 })).queue).toHaveLength(6);
  });

  it('brings the words that are due back between the rounds of the new ones', async () => {
    const { runner, clock } = await setUp('2026-02-01T09:00:00.000Z');
    const first = await runner.begin({ kind: 'aprender' });
    await play(runner, clock, first);

    clock.at = new Date('2026-03-01T09:00:00.000Z');
    const next = await runner.begin({ kind: 'aprender' });
    const reviews = next.queue.filter((item) => item.kind === 'review');
    // Every word of the first session is due, and they are all the words there are to review.
    expect(reviews).toHaveLength(new Set(first.queue.map((item) => item.wordId)).size);
    const kinds = next.queue.map((item) => item.kind);
    expect(kinds[0]).toBe('new');
    expect(kinds.indexOf('review')).toBeGreaterThan(0);
    expect(kinds.at(-1)).toBe('new');
  });

  it("rates a new word's last round knowing how its first two went, and never easy", async () => {
    const { runner, db, clock } = await setUp('2026-02-01T09:00:00.000Z');
    let state = await runner.begin({ kind: 'aprender', size: 6 });
    const [clean, slipped] = [...new Set(state.queue.map((item) => item.wordId))];
    // Both words are typed in round 3 without a hint; only `slipped` was missed, in round 1.
    let missed = false;
    while (!isSessionComplete(state)) {
      const item = state.queue[0]!;
      const slip: boolean = item.wordId === slipped && !missed && !item.retry;
      missed ||= slip;
      clock.at = new Date(clock.at.getTime() + 4000);
      const typed = item.round === 3 ? { exerciseType: 'type-word', recallKind: 'production' as const } : {};
      state = await runner.submit(state, { ...result(item.wordId, !slip), ...typed });
    }
    const rated = (await listReviewEvents(db)).filter((event) => event.rating !== null);
    expect(rated.map((event) => [event.wordId, event.rating])).toEqual(
      expect.arrayContaining([
        [clean, 'good'],
        [slipped, 'hard'],
      ]),
    );
    expect(rated).toHaveLength(2);
  });

  it('stamps the local calendar date, not the UTC one', async () => {
    const { runner, db, clock } = await setUp('2026-02-01T09:00:00.000Z');
    const localEvening = new Date(2026, 1, 1, 23, 30);
    const state = await runner.begin({ kind: 'aprender', size: 3 });
    clock.at = localEvening;
    await runner.submit(state, result(state.queue[0].wordId, true));
    const [event] = await listReviewEvents(db);
    expect(event.localDate).toBe('2026-02-01');
  });

  it('stores nothing for a word that is not in the session', async () => {
    const { runner, db } = await setUp('2026-02-01T09:00:00.000Z');
    const state = await runner.begin({ kind: 'aprender', size: 3 });
    await expect(runner.submit(state, result('not-in-session', true))).rejects.toThrow('not waiting');
    expect(await listReviewEvents(db)).toEqual([]);
  });

  it('runs a placed session: checks and new words rated like any answer, and cards equal to a replay', async () => {
    const { runner, db, clock } = await setUp('2026-02-01T09:00:00.000Z');
    const pack = await loadPlacementPack(db);
    // As onboarding does: the test opens the parts below the learner.
    await recordPlacement(db, pack, 5, clock.at);

    const state = await runner.begin({ kind: 'aprender', size: 8 });
    expect(state.queue.map((item) => item.kind)).toEqual(['check', 'check', 'check', 'check', 'new', 'new', 'new']);
    await play(runner, clock, state);

    const events = await listReviewEvents(db);
    expect(events).toHaveLength(7);
    expect(await listCards(db)).toEqual(replayEvents(scheduler, events));
    // What was checked is no longer offered as a check.
    const answered = new Set(events.map((event) => event.wordId));
    expect((await runner.begin({ kind: 'aprender', size: 8 })).queue.filter((item) => item.kind === 'check' && answered.has(item.wordId))).toEqual([]);
  });

  it('records a finished session once its last item is answered, dated by when it ended', async () => {
    const { runner, db, clock } = await setUp(new Date(2026, 1, 1, 23, 58).toISOString());
    let state = await runner.begin({ kind: 'aprender', size: 3 });
    const startedAt = clock.at.toISOString();
    state = await runner.submit(state, result(state.queue[0].wordId, true));
    state = await runner.submit(state, result(state.queue[0].wordId, true));
    await runner.finish(state);
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([]);

    clock.at = new Date(2026, 1, 2, 0, 3);
    state = await runner.submit(state, result(state.queue[0].wordId, true));
    await runner.finish(state);

    await runner.finish(state);

    expect(await listUnuploadedStudySessions(db, 10)).toEqual([
      expect.objectContaining({
        startedAt,
        completedAt: clock.at.toISOString(),
        localDate: '2026-02-02',
        answers: 3,
        targetLanguage: 'en',
        learnerLanguage: 'es',
      }),
    ]);
  });

  it('records nothing for a session with no answers', async () => {
    const { runner, db } = await setUp('2026-02-01T09:00:00.000Z');
    await runner.finish(await runner.begin({ kind: 'aprender', size: 0 }));
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([]);
  });
});

describe('session runner: a review node on the path', () => {
  /** Finishes sessions, one per step, until the path's next node is a review. Returns what was played. */
  async function reachReviewNode() {
    const context = await setUp('2026-02-01T09:00:00.000Z');
    for (let played = 0; played < 12; played += 1) {
      if ((await loadFirstPackPath(context.db))?.nextNode?.kind === 'review') return context;
      const { end } = await playToEnd(context.runner, context.clock, await context.runner.begin({ kind: 'aprender' }));
      await context.runner.finish(end);
      context.clock.at = new Date(context.clock.at.getTime() + 60_000);
    }
    throw new Error('the path never reached a review node');
  }

  it('holds the path until a session reviews what was taught, and then teaches the next step', async () => {
    const { runner, db, clock } = await reachReviewNode();
    const position = await loadFirstPackPath(db);
    const review = position?.nextNode;
    if (review?.kind !== 'review') throw new Error('expected a review node');
    const reviewed = new Set(position!.groups.flatMap((group) => group.parts).filter((part) => review.partIds.includes(part.id)).flatMap((part) => part.wordIds));

    const state = await runner.begin({ kind: 'aprender' });
    expect(state.queue.length).toBeGreaterThan(0);
    expect(state.queue.every((item) => item.kind === 'review' && reviewed.has(item.wordId))).toBe(true);
    // Nothing is done by planning alone: the node waits for a finished session.
    expect((await loadFirstPackPath(db))?.nextNode?.id).toBe(review.id);

    await runner.finish((await playToEnd(runner, clock, state)).end);
    expect((await loadFirstPackPath(db))?.nextNode?.kind).toBe('step');
  });

  it('is not done by a session that is left unfinished', async () => {
    const { runner, db, clock } = await reachReviewNode();
    const state = await runner.begin({ kind: 'aprender' });
    clock.at = new Date(clock.at.getTime() + 4000);
    await runner.submit(state, result(state.queue[0].wordId, true));
    expect((await loadFirstPackPath(db))?.nextNode?.kind).toBe('review');
  });
});

describe('session runner: a part chosen at a crossroads', () => {
  it('teaches the chosen part, and keeps it on the path afterwards with nothing stored', async () => {
    const { runner, db } = await setUp('2026-02-01T09:00:00.000Z');
    const before = await loadFirstPackPath(db);
    const parts = before!.groups.flatMap((group) => group.parts);
    const line = before!.nextNode?.kind === 'step' ? before!.nextNode.partId : null;
    // Another group's first part: not the one the line starts with, and the farthest down the teaching order.
    const chosen = before!.groups.map((group) => group.parts[0]!).filter((part) => part.id !== line).at(-1)!;

    const state = await runner.begin({ kind: 'aprender', partId: chosen.id });
    const taught = state.queue.map((item) => item.wordId);
    expect(taught.length).toBeGreaterThan(0);
    expect(taught.every((id) => chosen.wordIds.includes(id))).toBe(true);
    expect(parts.filter((part) => part.wordIds.some((id) => taught.includes(id)))).toHaveLength(1);

    await playToEnd(runner, { at: new Date('2026-02-01T09:00:00.000Z') }, state);
    expect((await loadFirstPackPath(db))?.nextNode).toMatchObject({ partId: chosen.id });
  });
});

describe('session runner: Repaso', () => {
  /** Teaches `count` words (three rounds each), all answered right, and leaves the clock a minute after. */
  async function taughtWords(count = 2) {
    const context = await setUp('2026-02-01T09:00:00.000Z');
    let state = await context.runner.begin({ kind: 'aprender', size: count * SESSION_ROUNDS.length });
    while (!isSessionComplete(state)) state = await context.runner.submit(state, result(state.queue[0].wordId, true));
    context.clock.at = new Date('2026-02-01T09:01:00.000Z');
    return { ...context, taught: [...new Set(state.firstAnswered.values())] };
  }

  /** What a shortcut would move: cards, learned words and keys. */
  async function progress(db: SqlDatabase) {
    const packId = (await loadPlacementPack(db)).packId;
    return {
      cards: await listCards(db),
      history: await loadPackHistory(db, packId),
      keys: (await loadPackKeys(db, packId)).state,
    };
  }

  const groupOf = async (db: SqlDatabase, wordId: string) =>
    (await db.getFirstAsync<{ group_id: string }>(
      'SELECT p.group_id FROM words w JOIN word_parts p ON p.id = w.part_id WHERE w.id = ?',
      [wordId],
    ))!.group_id;

  it('is empty before any word is taught', async () => {
    const { runner } = await setUp('2026-02-01T09:00:00.000Z');
    expect((await runner.begin({ kind: 'repaso', groupId: null })).queue).toEqual([]);
  });

  it('moves no card, learned word or key with practice, and still counts the session', async () => {
    const { runner, db, clock, taught } = await taughtWords();
    const before = await progress(db);

    for (let round = 0; round < 3; round += 1) {
      const state = await runner.begin({ kind: 'repaso', groupId: null });
      expect(state.queue.map((item) => item.purpose)).toEqual(taught.map(() => 'unrated'));
      await play(runner, clock, state);
    }

    expect(await progress(db)).toEqual(before);
    const practised = (await listReviewEvents(db)).slice(taught.length * SESSION_ROUNDS.length);
    expect(practised).toHaveLength(taught.length * 3);
    expect(practised.every((event) => event.rating === null)).toBe(true);
    expect(replayEvents(scheduler, await listReviewEvents(db))).toEqual(before.cards);
  });

  it('rates a word that is waiting, as Aprender would', async () => {
    const { runner, db, clock, taught } = await taughtWords(2);
    clock.at = new Date('2026-02-02T09:00:00.000Z');
    let state = await runner.begin({ kind: 'repaso', groupId: null });
    expect(state.queue.map((item) => item.purpose)).toEqual(['study', 'study']);
    while (!isSessionComplete(state)) state = await runner.submit(state, result(state.queue[0].wordId, true));
    await runner.finish(state);

    expect((await listReviewEvents(db)).slice(2 * SESSION_ROUNDS.length).map((event) => event.rating)).toEqual(['good', 'good']);
    expect((await progress(db)).history.learned).toEqual(new Set(taught));
    expect(await listCards(db)).toEqual(replayEvents(scheduler, await listReviewEvents(db)));
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([expect.objectContaining({ answers: 2 })]);
  });

  it('rates a learned word once it is due again', async () => {
    const { runner, clock } = await taughtWords(2);
    clock.at = new Date('2026-02-02T09:00:00.000Z');
    await play(runner, clock, await runner.begin({ kind: 'repaso', groupId: null }));
    clock.at = new Date('2027-02-01T09:00:00.000Z');
    expect((await runner.begin({ kind: 'repaso', groupId: null })).queue.map((item) => item.purpose)).toEqual(['study', 'study']);
  });

  it('brings other words in the next round of the day, once practice has asked some', async () => {
    const { runner, clock, taught } = await taughtWords(12);
    clock.at = new Date('2026-02-01T18:00:00.000Z');
    const first = await runner.begin({ kind: 'repaso', groupId: null });
    await play(runner, clock, first);
    const second = await runner.begin({ kind: 'repaso', groupId: null });
    const asked = new Set(first.queue.map((item) => item.wordId));
    expect(second.queue.slice(0, taught.length - asked.size).every((item) => !asked.has(item.wordId))).toBe(true);
  });

  it('asks a weak word before a familiar one that has gone longer unseen', async () => {
    const { runner, db, clock, taught } = await taughtWords(1);
    for (const at of ['2026-02-02T09:00:00.000Z', '2026-02-10T09:00:00.000Z']) {
      clock.at = new Date(at);
      await play(runner, clock, await runner.begin({ kind: 'repaso', groupId: null }));
    }
    const familiar = taught[0]!;
    expect(wordState((await listCards(db)).get(familiar)!)).toBe('familiar');

    clock.at = new Date('2026-02-11T09:00:00.000Z');
    const lesson = await runner.begin({ kind: 'aprender', size: 3 });
    const fresh = lesson.queue[0]!.wordId;
    await play(runner, clock, lesson);

    const repaso = await runner.begin({ kind: 'repaso', groupId: null });
    expect(repaso.queue.map((item) => item.wordId)).toEqual([fresh, familiar]);
  });

  it('asks only the taught words of the group asked for', async () => {
    const { runner, db, taught } = await taughtWords();
    const groupId = await groupOf(db, taught[0]!);
    const state = await runner.begin({ kind: 'repaso', groupId: groupId });
    expect(new Set(state.queue.map((item) => item.wordId))).toEqual(new Set(taught));
    expect((await runner.begin({ kind: 'repaso', groupId: 'no-such-group' })).queue).toEqual([]);
  });
});

describe('a deck session', () => {
  it('teaches its cards in three rounds, rates each once and is recorded as a deck session', async () => {
    const db = createTestDatabase();
    await migrate(db);
    const at = new Date('2026-12-17T12:00:00.000Z');
    await createDeck(db, { name: 'Viajes', targetLanguage: 'en', learnerLanguage: 'es', newPerDay: 2 }, at);
    const [deck] = await listDecks(db);
    for (const term of ['luggage', 'ticket', 'gate', 'seat']) {
      await createCard(db, deck.id, { term, translations: [term], hint: null, example: null, exampleTranslation: null, imageId: null }, at);
    }
    const runner = await openSessionRunner({ db, now: () => at });
    let state = await runner.begin({ kind: 'deck', deckId: deck.id });
    expect(state.queue).toHaveLength(6);
    while (state.queue.length > 0) {
      state = await runner.submit(state, { wordId: state.queue[0].wordId, exerciseType: 'type-word', recallKind: 'production', correct: true, hintsUsed: 0, responseTimeMs: 900 });
    }
    const events = await listDeckEvents(db, deck.id);
    expect(events).toHaveLength(6);
    expect(events.filter((event) => event.rating !== null)).toHaveLength(2);
    expect(await listReviewEvents(db)).toEqual([]);
    expect(await runner.finish(state)).toMatchObject({ deckId: deck.id, targetLanguage: 'en', answers: 6 });
  });
});
