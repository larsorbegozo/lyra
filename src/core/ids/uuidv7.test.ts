import { uuidv7, UUIDV7_RANDOM_BYTES } from './uuidv7';

const zeros = new Uint8Array(UUIDV7_RANDOM_BYTES);
const ones = new Uint8Array(UUIDV7_RANDOM_BYTES).fill(0xff);

describe('uuidv7', () => {
  it('has the UUID shape, version 7 and the RFC 9562 variant', () => {
    const id = uuidv7(Date.UTC(2026, 10, 24, 12), ones);
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('puts the timestamp first, so ids sort in creation order', () => {
    const earlier = uuidv7(1_700_000_000_000, ones);
    const later = uuidv7(1_700_000_000_001, zeros);
    expect(earlier < later).toBe(true);
    expect(uuidv7(0x0123456789ab, zeros).slice(0, 13)).toBe('01234567-89ab');
  });

  it('refuses the wrong amount of randomness and impossible timestamps', () => {
    expect(() => uuidv7(0, new Uint8Array(4))).toThrow();
    expect(() => uuidv7(-1, zeros)).toThrow();
    expect(() => uuidv7(2 ** 48, zeros)).toThrow();
  });
});
