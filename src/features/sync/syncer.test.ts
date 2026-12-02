import { notifySyncFinished, onSyncFinished, requestSync, setSyncRequest } from './syncer';

describe('the sync signals', () => {
  it('tells every listener when a pass ends, and none after it stopped listening', () => {
    const first = jest.fn();
    const second = jest.fn();
    const stopFirst = onSyncFinished(first);
    onSyncFinished(second)();
    notifySyncFinished();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    stopFirst();
    notifySyncFinished();
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('lets a listener stop itself while being told', () => {
    const calls: string[] = [];
    const stop = onSyncFinished(() => {
      calls.push('a');
      stop();
    });
    onSyncFinished(() => calls.push('b'))();
    const keep = onSyncFinished(() => calls.push('c'));
    notifySyncFinished();
    notifySyncFinished();
    keep();
    expect(calls).toEqual(['a', 'c', 'c']);
  });

  it('asks the registered runner for a pass, and nothing when there is none', () => {
    const request = jest.fn();
    requestSync();
    setSyncRequest(request);
    requestSync();
    setSyncRequest(null);
    requestSync();
    expect(request).toHaveBeenCalledTimes(1);
  });
});
