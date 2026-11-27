import type { FinishedSession } from '@/core/session';

import type { CursorQuery } from './supabase-cursor';
import { fetchStudySessionsFromSupabase, sendStudySessionsToSupabase } from './supabase-study-sessions';
import type { StudySessionsClient } from './supabase-study-sessions';

const session: FinishedSession = {
  id: 's1',
  startedAt: '2026-02-01T10:00:00.000Z',
  completedAt: '2026-02-01T10:05:00.000Z',
  localDate: '2026-02-01',
  answers: 10,
  deviceId: 'device-a',
  targetLanguage: 'en',
  learnerLanguage: 'es',
};

function fakeClient(error: { message: string } | null, rows: unknown[] = []) {
  const upsert = jest.fn(() => Promise.resolve({ error }));
  const query: CursorQuery = {
    or: jest.fn(() => query),
    order: jest.fn(() => query),
    limit: jest.fn(() => Promise.resolve({ data: rows, error })),
  };
  const client: StudySessionsClient = { from: () => ({ upsert, select: () => query }) };
  return { client, upsert, query };
}

describe('study sessions on Supabase', () => {
  it('adds them ignoring ids the server already has', async () => {
    const { client, upsert } = fakeClient(null);
    await sendStudySessionsToSupabase(client)([session]);
    expect(upsert).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 's1', completed_at: session.completedAt, local_date: '2026-02-01', answers: 10 })],
      { onConflict: 'id', ignoreDuplicates: true },
    );
  });

  it('reads them in the order the server received them, after the cursor', async () => {
    const { client, query } = fakeClient(null, [{ id: 's1' }]);
    const after = { receivedAt: '2026-02-01T11:00:00.000000+00:00', rowId: 's0' };
    expect(await fetchStudySessionsFromSupabase(client)(after, 5)).toEqual([{ id: 's1' }]);
    expect(query.or).toHaveBeenCalledWith(expect.stringContaining('id.gt.s0'));
    expect(query.order).toHaveBeenCalledWith('received_at', { ascending: true });
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  it('reports what the server refused', async () => {
    const { client } = fakeClient({ message: 'nope' });
    await expect(sendStudySessionsToSupabase(client)([session])).rejects.toThrow('nope');
    await expect(fetchStudySessionsFromSupabase(client)(null, 5)).rejects.toThrow('nope');
  });
});
