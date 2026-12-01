import { BUNDLED_PACKS } from '@/data/bundled-packs';

import { isGroupIcon } from './group-icon';
import { categoryColorKeys } from './theme';

it('draws every group of every bundled pack with a color and an icon the app knows', () => {
  for (const group of BUNDLED_PACKS.flatMap((pack) => pack.groups)) {
    expect(categoryColorKeys).toContain(group.color);
    expect([group.id, isGroupIcon(group.icon ?? null)]).toEqual([group.id, true]);
  }
});
