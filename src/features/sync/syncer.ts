/**
 * Wraps one sync pass so asking for it often is cheap and safe. A request while a pass is running does not start a
 * second one in parallel; it makes the running one go round again once it finishes, so an answer saved a moment too late
 * for the pass in flight is still picked up. A pass that fails is logged and left for the next request: offline is normal.
 */
export function createSyncer(
  pass: () => Promise<void>,
  failure = 'The answers could not be uploaded yet; they will be tried again.',
): () => void {
  let running = false;
  let again = false;
  return () => {
    if (running) {
      again = true;
      return;
    }
    running = true;
    void (async () => {
      try {
        do {
          again = false;
          await pass();
        } while (again);
      } catch (error) {
        console.warn(failure, error);
      } finally {
        running = false;
      }
    })();
  };
}

let current: (() => void) | null = null;

/** Set by the sync runner while someone is signed in, and cleared when they sign out. */
export function setSyncRequest(request: (() => void) | null): void {
  current = request;
}

/** Asks for a sync pass now. Does nothing when nobody is signed in. Safe to call from anywhere, as often as needed. */
export function requestSync(): void {
  current?.();
}
