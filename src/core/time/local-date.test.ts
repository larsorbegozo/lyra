import { addDays, localDateOf, weekdayOf } from './local-date';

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

describe('addDays', () => {
  it('moves by calendar days across months and years, forward and back', () => {
    expect(addDays('2026-11-24', 1)).toBe('2026-11-25');
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDays('2026-11-24', 0)).toBe('2026-11-24');
    expect(addDays('2026-11-24', -84)).toBe('2026-09-01');
  });
});

describe('weekdayOf', () => {
  it('is 0 for Monday to 6 for Sunday', () => {
    expect(weekdayOf('2026-11-23')).toBe(0);
    expect(weekdayOf('2026-11-25')).toBe(2);
    expect(weekdayOf('2026-11-29')).toBe(6);
  });
});
