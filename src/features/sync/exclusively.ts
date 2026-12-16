let tail: Promise<unknown> = Promise.resolve();

/**
 * Runs `task` once every sync pass or account change asked for before it has ended, and before any asked for after it. A
 * pass that is halfway through restoring one account must not finish on a phone that was just erased for another.
 */
export function exclusively<T>(task: () => Promise<T>): Promise<T> {
  const run = tail.then(task);
  tail = run.catch(() => undefined);
  return run;
}
