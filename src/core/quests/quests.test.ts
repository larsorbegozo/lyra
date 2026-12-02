import type { PartUnlock } from '../keys';
import { createScheduler, memoizeScheduler } from '../learning';
import type { Rating, ReviewEvent, Scheduler } from '../learning';
import { addDays } from '../time/local-date';

import { DAILY_TIERS, WEEKLY_QUESTS } from './catalog';
import { questHistory, replayInSteps } from './history';
import type { QuestFacts } from './history';
import { achievements, dailyQuests, newlyCompleted, weeklyQuests } from './quests';

let scheduler: Scheduler;
beforeAll(async () => {
  scheduler = await createScheduler();
});

const words = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}-${i}`);
const groups = [
  {
    id: 'a',
    suggested: true,
    parts: [
      { id: 'a.1', wordIds: words('a1', 10) },
      { id: 'a.2', wordIds: words('a2', 10) },
    ],
  },
];

let nextId = 0;
const event = (wordId: string, date: string, options: Partial<ReviewEvent> = {}): ReviewEvent => ({
  id: String((nextId += 1)).padStart(8, '0'),
  wordId,
  exerciseType: 'word-match',
  rating: 'good' as Rating,
  correct: true,
  hintsUsed: 0,
  responseTimeMs: 1000,
  answeredAt: `${date}T12:00:00.000Z`,
  localDate: date,
  deviceId: 'device-a',
  targetLanguage: 'xx',
  learnerLanguage: 'yy',
  packVersion: 1,
  ...options,
});

const unlock = (partId: string, localDate: string): PartUnlock => ({
  id: `${partId}-${localDate}`,
  packId: 'p',
  packVersion: 1,
  partId,
  source: 'starter',
  unlockedAt: `${localDate}T10:00:00.000Z`,
  localDate,
  deviceId: 'device-a',
});

const history = (facts: Partial<QuestFacts> = {}) =>
  questHistory(scheduler, {
    events: [],
    sessionDates: [],
    packs: [{ groups, unlocks: [] }],
    games: ['word-match', 'type-word'],
    ...facts,
  });

const MONDAY = '2026-11-30';
const days = (count: number, from = MONDAY) => Array.from({ length: count }, (_, i) => addDays(from, i));
/** The achievement with this id. */
const earned = (facts: Partial<QuestFacts>, id: string) =>
  achievements(history(facts)).find((achievement) => achievement.id === `achievement.${id}`);

describe('choosing quests', () => {
  it('gives the same three daily and two weekly quests for the same date, whatever order the answers come in', () => {
    const events = [event('a1-0', '2026-11-01'), event('a1-1', '2026-11-02')];
    const one = history({ events });
    const other = history({ events: [...events].reverse() });
    for (const date of days(14)) {
      expect(dailyQuests(one, date)).toEqual(dailyQuests(other, date));
      expect(weeklyQuests(one, date)).toEqual(weeklyQuests(other, date));
      expect(dailyQuests(one, date)).toHaveLength(3);
      expect(weeklyQuests(one, date)).toHaveLength(2);
    }
  });

  it('picks one daily quest from each tier and does not repeat a metric', () => {
    for (const date of days(30)) {
      const quests = dailyQuests(history(), date);
      quests.forEach((quest, tier) => expect(DAILY_TIERS[tier].map(({ id }) => id)).toContain(quest.id));
      expect(new Set(quests.map(({ metric }) => metric)).size).toBe(3);
    }
  });

  it('keeps one week the same from Monday to Sunday and changes weeks over time', () => {
    const ids = (date: string) => weeklyQuests(history(), date).map(({ id }) => id);
    for (const date of days(7)) expect(ids(date)).toEqual(ids(MONDAY));
    expect(new Set(days(8).map((_, week) => ids(addDays(MONDAY, week * 7)).join())).size).toBeGreaterThan(1);
    for (const id of ids(MONDAY)) expect(WEEKLY_QUESTS.map((quest) => quest.id)).toContain(id);
  });

  it('never asks to move words up when none was waiting before the day', () => {
    for (const date of days(60)) {
      expect(dailyQuests(history(), date).map(({ metric }) => metric)).not.toContain('statesUp');
    }
  });

  it('never asks for new words once every word of the open parts was met', () => {
    const events = words('a1', 10).map((id) => event(id, '2026-11-01'));
    const done = history({ events });
    for (const date of days(60)) {
      expect(dailyQuests(done, date).map(({ metric }) => metric)).not.toContain('newWords');
    }
  });

  it('judges what can progress on the state before the day, so answering does not change the set', () => {
    for (const date of days(30)) {
      const events = words('a1', 10).map((id) => event(id, date));
      expect(dailyQuests(history({ events }), date).map(({ id }) => id)).toEqual(
        dailyQuests(history(), date).map(({ id }) => id),
      );
    }
  });
});

describe('progress', () => {
  /** A day whose daily quests include right answers, with that quest after these facts. */
  const rightAnswers = (facts: (date: string) => Partial<QuestFacts>) => {
    for (const date of days(30)) {
      const quest = dailyQuests(history(facts(date)), date).find(({ metric }) => metric === 'rightAnswers');
      if (quest) return quest;
    }
    throw new Error('No day asked for right answers.');
  };

  it('counts only rated right answers of the day itself', () => {
    const quest = rightAnswers((date) => ({
      events: [
        event('a1-0', date),
        event('a1-1', date, { correct: false, rating: 'again' }),
        event('a1-2', date, { rating: null }),
        event('a1-3', addDays(date, -1)),
        event('a1-4', addDays(date, 1)),
      ],
    }));
    expect(quest.progress).toBe(1);
    expect(quest.completedOn).toBeNull();
  });

  it('stops at the target and says the day it was reached', () => {
    const quest = rightAnswers((date) => ({ events: Array.from({ length: 50 }, () => event('a1-0', date)) }));
    expect(quest.progress).toBe(quest.target);
    expect(quest.completedOn).not.toBeNull();
  });
});

describe('words moving up', () => {
  it('counts a later review that raises the state, never the first meeting', () => {
    const met = event('a1-0', '2026-01-01', { rating: 'easy' });
    expect(history({ events: [met] }).statesUp).toEqual([]);
    const reviewed = [met, ...['2026-02-01', '2026-05-01'].map((date) => event('a1-0', date, { rating: 'easy' }))];
    expect(history({ events: reviewed }).statesUp.map(({ key }) => key)).toContain('a1-0');
  });
});

describe('achievements', () => {
  it('earns the first session on its day', () => {
    expect(earned({}, 'sessions.1')).toMatchObject({ progress: 0, completedOn: null });
    expect(earned({ sessionDates: [MONDAY, '2026-11-02'] }, 'sessions.1')?.completedOn).toBe('2026-11-02');
  });

  it('earns a streak on the first day a run reaches it, and keeps it after the run is lost', () => {
    const sessionDates = [...days(8, '2026-10-01'), '2026-11-01'];
    expect(earned({ sessionDates }, 'streak.7')).toMatchObject({ progress: 7, completedOn: '2026-10-07' });
    expect(earned({ sessionDates }, 'streak.30')).toMatchObject({ progress: 8, completedOn: null });
  });

  it('finishes a part at four fifths of its words learned, and a whole part at all of them', () => {
    const learn = (count: number) =>
      words('a1', count).flatMap((id) => [event(id, '2026-11-01'), event(id, '2026-11-03')]);
    expect(earned({ events: learn(7) }, 'partsFinished.1')?.completedOn).toBeNull();
    expect(earned({ events: learn(8) }, 'partsFinished.1')?.completedOn).toBe('2026-11-03');
    expect(earned({ events: learn(9) }, 'wholeParts.1')?.completedOn).toBeNull();
    expect(earned({ events: learn(10) }, 'wholeParts.1')?.completedOn).toBe('2026-11-03');
  });

  it('dates a part opened after its words were learned on the day it opened', () => {
    const events = words('a2', 10).flatMap((id) => [event(id, '2026-11-01'), event(id, '2026-11-03')]);
    const packs = [{ groups, unlocks: [unlock('a.2', '2026-11-10')] }];
    expect(earned({ events, packs }, 'partsFinished.1')?.completedOn).toBe('2026-11-10');
  });

  it('counts different games, ignoring exercise types that are not games', () => {
    const events = ['word-match', 'word-match', 'type-word', 'quick-check'].map((exerciseType) =>
      event('a1-0', MONDAY, { exerciseType }),
    );
    expect(earned({ events }, 'games.5')?.progress).toBe(2);
  });

  it('counts a word as learned only after two different days right', () => {
    const events = [event('a1-0', '2026-11-01'), event('a1-0', '2026-11-01'), event('a1-1', '2026-11-01'), event('a1-1', '2026-11-02')];
    expect(earned({ events }, 'wordsLearned.50')?.progress).toBe(1);
  });
});

describe('what a session completed', () => {
  it('is what is done after it and was not before', () => {
    const first = history({ sessionDates: [MONDAY] });
    expect(newlyCompleted(history(), first, MONDAY).achievements.map(({ id }) => id)).toEqual(['achievement.sessions.1']);
    const second = history({ sessionDates: [MONDAY, MONDAY] });
    expect(newlyCompleted(first, second, MONDAY).achievements).toEqual([]);
  });

  it('says whether a quest was the day\'s or the week\'s, and how far it was before the session', () => {
    const before = history();
    const after = history({ sessionDates: [MONDAY, MONDAY, MONDAY] });
    const { quests } = newlyCompleted(before, after, MONDAY);
    expect(quests.length).toBeGreaterThan(0);
    for (const quest of quests) {
      expect(['daily', 'weekly']).toContain(quest.period);
      expect(quest.from).toBeLessThan(quest.target);
    }
    const partway = history({ sessionDates: [MONDAY] });
    const finished = newlyCompleted(partway, after, MONDAY).quests.filter((quest) => quest.metric === 'sessions');
    for (const quest of finished) expect(quest.from).toBe(Math.min(1, quest.target));
  });
});

describe('replaying in steps', () => {
  const answers = () =>
    ['a1-0', 'a1-1', 'a1-2'].flatMap((wordId) => days(3).map((date) => event(wordId, date)));

  it('hands control back after every step of answers, and replays every rated one', () => {
    // Nine answers, a turn handed back after the fourth and the eighth.
    expect([...replayInSteps(scheduler, answers(), 4)]).toHaveLength(2);
  });

  it('leaves nothing for the history that follows to work out', () => {
    let calls = 0;
    const counted: Scheduler = {
      ...scheduler,
      newCard: (wordId, now) => {
        calls += 1;
        return scheduler.newCard(wordId, now);
      },
      review: (card, rating, at) => {
        calls += 1;
        return scheduler.review(card, rating, at);
      },
    };
    const memo = memoizeScheduler(counted);
    const events = answers();
    expect([...replayInSteps(memo, events, 2)].length).toBeGreaterThan(0);
    const warmed = calls;
    const facts = { events, sessionDates: [], packs: [{ groups, unlocks: [] }], games: [] };
    const cold = questHistory(scheduler, facts);
    const afterWarm = questHistory(memo, facts);
    expect(calls).toBe(warmed);
    expect(afterWarm.statesUp).toEqual(cold.statesUp);
    expect(afterWarm.wordsLearned).toEqual(cold.wordsLearned);
  });
});
