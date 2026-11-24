import { localDateOf } from './local-date';

describe('localDateOf', () => {
  it('uses the local calendar fields, zero-padded', () => {
    expect(localDateOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDateOf(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('follows the local day, not the UTC one', () => {
    const lateEvening = new Date(2026, 10, 24, 23, 30);
    expect(localDateOf(lateEvening)).toBe('2026-11-24');
  });
});
