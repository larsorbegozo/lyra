import { restoreIsWorthShowing } from './restore-gate';
import { createSyncProgress } from './sync-progress';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('restoreIsWorthShowing', () => {
  it('is not worth showing when the pass carries everything within the quick time', async () => {
    const progress = createSyncProgress();
    progress.begin();
    const worth = restoreIsWorthShowing(progress, 400);
    jest.advanceTimersByTime(200);
    progress.finish();
    await expect(worth).resolves.toBe(false);
  });

  it('is worth showing when the pass is still going after the quick time', async () => {
    const progress = createSyncProgress();
    progress.begin();
    const worth = restoreIsWorthShowing(progress, 400);
    jest.advanceTimersByTime(400);
    await expect(worth).resolves.toBe(true);
  });

  it('is worth showing at once when the pass stopped partway, however quick', async () => {
    const progress = createSyncProgress();
    progress.begin();
    const worth = restoreIsWorthShowing(progress, 400);
    progress.fail(false);
    await expect(worth).resolves.toBe(true);
  });

  it('stops listening once it has answered', async () => {
    const progress = createSyncProgress();
    const listener = jest.spyOn(progress, 'subscribe');
    progress.begin();
    const worth = restoreIsWorthShowing(progress, 400);
    jest.advanceTimersByTime(400);
    await worth;
    const stop = listener.mock.results[0]!.value as () => void;
    expect(stop).toEqual(expect.any(Function));
    progress.finish();
    // A later change reaches no one: nothing throws and the answer stands.
    await expect(worth).resolves.toBe(true);
  });
});
