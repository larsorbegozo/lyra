import { DatabaseSync } from 'node:sqlite';

import type { MigrationDatabase } from './migrate';

/**
 * An in-memory SQLite (Node's built-in engine) with the slice of the expo-sqlite API the data layer uses, so tests
 * run the real SQL without a phone. Only tests import this.
 */
export interface TestDatabase extends MigrationDatabase {
  runAsync(sql: string, params?: readonly (string | number | null)[]): Promise<void>;
  getAllAsync<T>(sql: string, params?: readonly (string | number | null)[]): Promise<T[]>;
}

export function createTestDatabase(): TestDatabase {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  return {
    async execAsync(sql) {
      db.exec(sql);
    },
    async getFirstAsync<T>(sql: string) {
      return (db.prepare(sql).get() as T | undefined) ?? null;
    },
    async withTransactionAsync(task) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    async runAsync(sql, params = []) {
      db.prepare(sql).run(...params);
    },
    async getAllAsync<T>(sql: string, params: readonly (string | number | null)[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
  };
}
