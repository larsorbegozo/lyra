import type { SqlDatabase } from './sql-database';

const tails = new WeakMap<SqlDatabase, Promise<void>>();

/**
 * Runs a write transaction after any other one on the same database has finished. SQLite cannot start a transaction inside
 * another, and expo-sqlite's `withTransactionAsync` does not keep other code out while it runs, so two writers that overlap
 * (a learner's answer being saved while a restore stores a page) would make one of them fail. Everything that writes in
 * a transaction goes through here, one at a time, in the order it asked.
 */
export function withWriteTransaction(db: SqlDatabase, task: () => Promise<void>): Promise<void> {
  const run = (tails.get(db) ?? Promise.resolve()).then(() => db.withTransactionAsync(task));
  // The next writer waits for this one to finish, however it ends; the caller still gets its error.
  tails.set(
    db,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}
