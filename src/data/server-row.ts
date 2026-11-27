// Reading rows that come from the server: they cross a boundary, so every field is checked before it is trusted.

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface ServerRow {
  field: (key: string) => unknown;
  /** Non-empty text. */
  text: (key: string) => string;
  /** A whole number of at least `min`. */
  whole: (key: string, min: number) => number;
  /** A timestamp, written the way this phone writes its own (`toISOString`), so rows from both order alike. */
  timestamp: (key: string) => string;
  /** A `YYYY-MM-DD` calendar date. */
  localDate: (key: string) => string;
}

/** Wraps a row; every reader throws when the field is not what it should be. `what` names the row in the message. */
export function serverRow(row: unknown, what: string): ServerRow {
  if (typeof row !== 'object' || row === null) throw new Error(`The server sent ${what} that is not an object.`);
  const field = (key: string): unknown => (row as Record<string, unknown>)[key];
  const bad = (key: string, problem: string) => new Error(`Field "${key}" of ${what} ${problem}.`);
  const text = (key: string): string => {
    const value = field(key);
    if (typeof value !== 'string' || value === '') throw bad(key, 'is not text');
    return value;
  };
  return {
    field,
    text,
    whole(key, min) {
      const value = field(key);
      if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
        throw bad(key, `is not a whole number of at least ${min}`);
      }
      return value;
    },
    timestamp(key) {
      const value = new Date(text(key));
      if (Number.isNaN(value.getTime())) throw bad(key, 'is not a date');
      return value.toISOString();
    },
    localDate(key) {
      const value = text(key);
      if (!LOCAL_DATE.test(value)) throw bad(key, 'is not YYYY-MM-DD');
      return value;
    },
  };
}
