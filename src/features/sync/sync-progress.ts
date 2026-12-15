// Where a sync pass is, for the screen that shows progress arriving after a sign-in (design/DESIGN.md §14, Recuperando tu
// progreso). Plain TypeScript: the sync runner writes it, screens read it through `useSyncProgress`.

/** The parts of a pass the learner can follow, in the order the pass reaches them. */
export const SYNC_STEPS = ['answers', 'journey', 'profile'] as const;
export type SyncStep = (typeof SYNC_STEPS)[number];

/** What the pass in view has done. `restored` and `sent` count answers that came from, and went to, the server. */
export type SyncProgress =
  | { status: 'idle' }
  | { status: 'running'; step: SyncStep; restored: number; sent: number }
  | { status: 'done'; restored: number; sent: number }
  | { status: 'failed'; offline: boolean };

/**
 * Whether a pass stopped because the phone could not reach the server, as opposed to the server answering with an error.
 * shortcut: reads the fetch error's text (React Native's "Network request failed", which Supabase passes on inside its own
 * message); a network-state module would know for sure, and needs Lars's approval as a dependency.
 */
export function isOfflineError(error: unknown): boolean {
  return error instanceof Error && /Network request failed|Failed to fetch|fetch failed/i.test(error.message);
}

export interface SyncProgressStore {
  get(): SyncProgress;
  subscribe(listener: () => void): () => void;
  /** A pass starts. */
  begin(): void;
  /** The pass reached `step`. Never moves backwards, and does nothing while no pass is running. */
  reach(step: SyncStep): void;
  /** Adds to what the running pass has moved. */
  count(moved: { restored?: number; sent?: number }): void;
  /** The pass ended with everything carried. */
  finish(): void;
  /** The pass stopped partway (offline or failing): nothing is lost and the next one carries on. */
  fail(offline: boolean): void;
  /** Nobody is signed in: no pass is in view. */
  reset(): void;
}

export function createSyncProgress(): SyncProgressStore {
  let state: SyncProgress = { status: 'idle' };
  const listeners = new Set<() => void>();
  const set = (next: SyncProgress) => {
    state = next;
    for (const listener of [...listeners]) listener();
  };
  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    begin: () => set({ status: 'running', step: SYNC_STEPS[0], restored: 0, sent: 0 }),
    reach(step) {
      if (state.status === 'running' && SYNC_STEPS.indexOf(step) > SYNC_STEPS.indexOf(state.step)) {
        set({ ...state, step });
      }
    },
    count({ restored = 0, sent = 0 }) {
      if (state.status === 'running') set({ ...state, restored: state.restored + restored, sent: state.sent + sent });
    },
    finish() {
      if (state.status === 'running') set({ status: 'done', restored: state.restored, sent: state.sent });
    },
    fail(offline) {
      if (state.status === 'running') set({ status: 'failed', offline });
    },
    reset: () => set({ status: 'idle' }),
  };
}

/** The one the sync runner writes. */
export const syncProgress = createSyncProgress();
