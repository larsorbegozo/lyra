import { act, renderHook } from '@testing-library/react-native';

import { createSyncProgress } from './sync-progress';
import { useRestoreProgress } from './use-restore-progress';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function show(progress = createSyncProgress()) {
  const { result } = await renderHook(() => useRestoreProgress(progress, 800, 4000));
  return { progress, result };
}

describe('useRestoreProgress', () => {
  it('follows the step the pass is on', async () => {
    const { progress, result } = await show();
    expect(result.current.view).toEqual({ phase: 'bringing', step: 'answers', restored: 0 });
    await act(async () => {
      progress.begin();
      progress.count({ restored: 412 });
      progress.reach('journey');
    });
    expect(result.current.view).toEqual({ phase: 'bringing', step: 'journey', restored: 412 });
  });

  it('holds a quick ending until the screen has been up for the minimum time', async () => {
    const { progress, result } = await show();
    await act(async () => {
      progress.begin();
      progress.count({ sent: 3 });
      progress.finish();
    });
    expect(result.current.view.phase).toBe('bringing');
    await act(async () => void jest.advanceTimersByTime(800));
    expect(result.current.view).toEqual({ phase: 'done', restored: 0, sent: 3 });
  });

  it('keeps the first ending when a later pass starts over', async () => {
    const { progress, result } = await show();
    await act(async () => {
      progress.begin();
      progress.finish();
      jest.advanceTimersByTime(800);
    });
    await act(async () => progress.begin());
    expect(result.current.view.phase).toBe('done');
  });

  it('shows a pass that stopped partway as failed', async () => {
    const { progress, result } = await show();
    await act(async () => {
      progress.begin();
      progress.fail(true);
      jest.advanceTimersByTime(800);
    });
    expect(result.current.view).toEqual({ phase: 'failed', offline: true });
  });

  it('lets the learner leave early only once it has taken a while', async () => {
    const { progress, result } = await show();
    await act(async () => progress.begin());
    expect(result.current.canLeaveEarly).toBe(false);
    await act(async () => void jest.advanceTimersByTime(4000));
    expect(result.current.canLeaveEarly).toBe(true);
  });
});
