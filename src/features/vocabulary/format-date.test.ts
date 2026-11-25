import { formatDay, parseLocalDate } from './format-date';

describe('parseLocalDate', () => {
  it('is that calendar day in the local time zone, whatever the offset', () => {
    const date = parseLocalDate('2026-12-05');
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 11, 5]);
  });
});

describe('formatDay', () => {
  it('writes the day and a short month in the language given', () => {
    const date = new Date(2026, 11, 5);
    expect(formatDay('es', date)).toMatch(/5/);
    expect(formatDay('es', date).toLowerCase()).toContain('dic');
    expect(formatDay('en', date)).toContain('Dec');
  });
});
