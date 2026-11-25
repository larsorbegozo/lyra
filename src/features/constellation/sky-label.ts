import type { TFunction } from 'i18next';

import type { SkyChapter } from './sky';

/** What a screen reader says for a chapter's constellation: which chapter, and how many of its stars are lit. */
export function skyLabel(t: TFunction, index: number, chapter: SkyChapter): string {
  const lit = chapter.entries.filter((entry) => entry.state !== 'new').length;
  return t('sky.label', { chapter: index + 1, count: lit, total: chapter.entries.length });
}
