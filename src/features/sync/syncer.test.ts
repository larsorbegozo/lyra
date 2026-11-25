import { createSyncer, requestSync, setSyncRequest } from './syncer';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

const settle = () => new Promise<void>((done) => setImmediate(() => done()));

describe('createSyncer', () => {
  it('runs one pass per request while idle', async () => {
    const pass = jest.fn(async () => undefined);
    const request = createSyncer(pass);
    request();
    await settle();
    request();
    await settle();
    expect(pass).toHaveBeenCalledTimes(2);
  });

  it('does not start a second pass in parallel, but goes round once more after the first', async () => {
    const gates = [deferred(), deferred()];
    let started = 0;
    const pass = jest.fn(() => gates[started++].promise);
    const request = createSyncer(pass);

    request();
    await settle();
    request();
    request();
    request();
    expect(pass).toHaveBeenCalledTimes(1);

    gates[0].resolve();
    await settle();
    expect(pass).toHaveBeenCalledTimes(2);
    gates[1].resolve();
    await settle();
    expect(pass).toHaveBeenCalledTimes(2);
  });

  it('logs a pass that fails and can run again afterwards', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const pass = jest.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue(undefined);
    const request = createSyncer(pass);
    request();
    await settle();
    request();
    await settle();
    expect(pass).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('requestSync', () => {
  afterEach(() => setSyncRequest(null));

  it('does nothing while nobody is signed in, and calls the registered request once someone is', () => {
    expect(() => requestSync()).not.toThrow();
    const request = jest.fn();
    setSyncRequest(request);
    requestSync();
    expect(request).toHaveBeenCalledTimes(1);
  });
});
