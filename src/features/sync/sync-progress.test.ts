import { createSyncProgress, isOfflineError } from './sync-progress';

describe('the sync progress', () => {
  it('starts at the first step with nothing moved, and moves only forward', () => {
    const progress = createSyncProgress();
    expect(progress.get()).toEqual({ status: 'idle' });
    progress.begin();
    progress.reach('profile');
    progress.reach('journey');
    expect(progress.get()).toEqual({ status: 'running', step: 'profile', restored: 0, sent: 0 });
  });

  it('adds up what moved and keeps it when the pass finishes', () => {
    const progress = createSyncProgress();
    progress.begin();
    progress.count({ restored: 400 });
    progress.count({ restored: 12, sent: 3 });
    progress.finish();
    expect(progress.get()).toEqual({ status: 'done', restored: 412, sent: 3 });
  });

  it('says a pass stopped partway, and ignores steps and counts while none runs', () => {
    const progress = createSyncProgress();
    progress.reach('journey');
    progress.count({ restored: 5 });
    expect(progress.get()).toEqual({ status: 'idle' });
    progress.begin();
    progress.fail(true);
    expect(progress.get()).toEqual({ status: 'failed', offline: true });
    progress.finish();
    expect(progress.get()).toEqual({ status: 'failed', offline: true });
  });

  it('tells a phone that cannot reach the server from a server that answered with an error', () => {
    expect(isOfflineError(new TypeError('Network request failed'))).toBe(true);
    expect(isOfflineError(new Error('The server did not accept the events: TypeError: Network request failed'))).toBe(true);
    expect(isOfflineError(new Error('The server did not accept the events: permission denied'))).toBe(false);
    expect(isOfflineError('Network request failed')).toBe(false);
  });

  it('tells listeners of each change until they stop, and forgets everything on reset', () => {
    const progress = createSyncProgress();
    const listener = jest.fn();
    const stop = progress.subscribe(listener);
    progress.begin();
    progress.reset();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(progress.get()).toEqual({ status: 'idle' });
    stop();
    progress.begin();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
