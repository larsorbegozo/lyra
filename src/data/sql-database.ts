export type SqlValue = string | number | null;

/**
 * The slice of the database the data layer uses. expo-sqlite's `SQLiteDatabase` satisfies it (the typecheck proves
 * it in database.ts), and tests satisfy it with Node's built-in SQLite, so repositories never import expo-sqlite.
 */
export interface SqlDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<unknown>;
  getFirstAsync<T>(sql: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
