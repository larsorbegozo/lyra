// Only the part of Node's built-in `node:sqlite` that src/data/test-database.ts uses. Declared here so the project
// does not need @types/node just for its tests (a new dependency needs Lars's approval).
declare module 'node:sqlite' {
  type SqlValue = string | number | null;

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): {
      run(...params: SqlValue[]): unknown;
      get(...params: SqlValue[]): unknown;
      all(...params: SqlValue[]): unknown[];
    };
  }
}
