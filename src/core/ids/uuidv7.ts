/** Random bytes a UUIDv7 needs (74 random bits, rounded up). */
export const UUIDV7_RANDOM_BYTES = 10;

const hex = (bytes: readonly number[]) => bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * A UUIDv7 (RFC 9562): 48 bits of Unix milliseconds, then random bits, so ids sort in creation order. The random
 * bytes come from the caller (the data layer reads them from the OS through SQLite), which keeps this function pure.
 */
export function uuidv7(unixMs: number, random: Uint8Array): string {
  if (random.length !== UUIDV7_RANDOM_BYTES) throw new Error(`A UUIDv7 needs ${UUIDV7_RANDOM_BYTES} random bytes.`);
  if (!Number.isInteger(unixMs) || unixMs < 0 || unixMs >= 2 ** 48) throw new Error('Timestamp out of range.');
  const time = Array.from({ length: 6 }, (_, i) => Math.floor(unixMs / 2 ** (8 * (5 - i))) % 256);
  const bytes = [
    ...time,
    0x70 | (random[0] & 0x0f), // version 7
    random[1],
    0x80 | (random[2] & 0x3f), // variant 10
    ...random.slice(3),
  ];
  const h = hex(bytes);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
