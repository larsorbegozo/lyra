import type { FinishedSession } from '@/core/session';

import { migrate } from './migrate';
import { countStudySessionsOn, saveStudySession } from './study-session-repository';
import { createTestDatabase } from './test-database';

const session = (id: string, localDate: string): FinishedSession => ({
  id,
  startedAt: `${localDate}T09:59:00.000Z`,
  completedAt: `${localDate}T10:00:00.000Z`,
  localDate,
  answers: 2,
  deviceId: 'd1',
  targetLanguage: 'de',
  learnerLanguage: 'fr',
});

describe('countStudySessionsOn', () => {
  it('counts the sessions finished on a local date, and zero when there are none', async () => {
    const db = createTestDatabase();
    await migrate(db);
    expect(await countStudySessionsOn(db, '2026-03-01')).toBe(0);
    await saveStudySession(db, session('s1', '2026-03-01'));
    await saveStudySession(db, session('s2', '2026-03-01'));
    await saveStudySession(db, session('s3', '2026-03-02'));
    expect(await countStudySessionsOn(db, '2026-03-01')).toBe(2);
    expect(await countStudySessionsOn(db, '2026-03-02')).toBe(1);
  });
});
