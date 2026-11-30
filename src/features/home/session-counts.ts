import type { TFunction } from 'i18next';

import type { NextSession } from './use-next-session';

/** One kind of item the next session holds. */
export interface SessionCount {
  kind: 'home.newWords' | 'home.checks' | 'home.reviews';
  count: number;
}

/** The kinds the session holds, in the order Home names them: new words, checks, reviews. */
export function sessionCounts({ newWords, checks, reviews }: NextSession): SessionCount[] {
  const all: SessionCount[] = [
    { kind: 'home.newWords', count: newWords },
    { kind: 'home.checks', count: checks },
    { kind: 'home.reviews', count: reviews },
  ];
  return all.filter(({ count }) => count > 0);
}

/** Those kinds in one line, "12 nuevas · 8 repasos". */
export function countsLine(counts: readonly SessionCount[], t: TFunction): string {
  const parts = counts.map(({ kind, count }) => t(kind, { count }));
  if (parts.length === 0) return '';
  return parts.reduce((first, second) => t('home.both', { first, second }));
}
