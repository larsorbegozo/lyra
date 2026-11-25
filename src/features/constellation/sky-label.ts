import type { TFunction } from 'i18next';

import { litCount } from './sky';
import type { SkyChapter } from './sky';

/** What a screen reader says for a chapter's constellation: which chapter, and how many of its stars are lit. */
export function skyLabel(t: TFunction, chapter: SkyChapter): string {
  return t('sky.label', { title: chapter.title, count: litCount(chapter), total: chapter.entries.length });
}
