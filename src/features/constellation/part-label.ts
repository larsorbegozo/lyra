import type { TFunction } from 'i18next';

import { litStars } from './parts-sky';
import type { SkyPart } from './parts-sky';

/** What a screen reader says for a part's constellation: which part, and how many of its stars are lit. */
export const partLabel = (t: TFunction, part: SkyPart): string =>
  t('group.label', { title: part.groupTitle, current: part.number, count: litStars(part), total: part.entries.length });
