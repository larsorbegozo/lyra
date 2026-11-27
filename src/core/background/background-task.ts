// Work that runs behind the app (syncing, scheduling reminders): asked for from anywhere, run one pass at a time.

/**
 * Wraps one pass so asking for it often is cheap and safe. A request while a pass is running does not start a second one
 * in parallel; it makes the running one go round again once it finishes, so a change made a moment too late for the pass
 * in flight is still picked up. A pass that fails is logged with `failure` and left for the next request.
 */
export function coalesce(pass: () => Promise<void>, failure: string): () => void {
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

/**
 * Where a mounted runner leaves its request so that any code can ask for a pass. `request` does nothing while no runner
 * is registered, and is safe to call as often as needed.
 */
export function createRequestSlot() {
  let current: (() => void) | null = null;
  return {
    set(request: (() => void) | null): void {
      current = request;
    },
    request(): void {
      current?.();
    },
  };
}
