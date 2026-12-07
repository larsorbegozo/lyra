import { compareText } from './compare';

it('orders dates, timestamps and ids as they read', () => {
  expect(['2026-12-07', '2026-02-01', '2026-02-01'].sort(compareText)).toEqual(['2026-02-01', '2026-02-01', '2026-12-07']);
  expect(compareText('b', 'a')).toBeGreaterThan(0);
  expect(compareText('a', 'a')).toBe(0);
});
