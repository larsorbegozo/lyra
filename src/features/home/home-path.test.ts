import { buildPath } from '@/core/path';

import { homePathOf } from './home-path';

const group = (id: string, title: string, parts: string[][]) => ({
  id,
  title,
  subtitle: null,
  color: null,
  icon: null,
  suggested: false,
  parts: parts.map((wordIds, index) => ({ id: `${id}.${index + 1}`, wordIds })),
});
// Eight words = two steps of four; the second part follows in teaching order.
const words = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}${i}`);
const groups = [group('verbs', 'Verbos', [words('a', 8), words('b', 6)]), group('food', 'Comida', [words('c', 6)])];
const nodes = buildPath(groups);

describe('homePathOf', () => {
  it('names the group, the part, the step out of the part\'s steps and the zone', () => {
    expect(homePathOf(nodes[1]!, groups)).toEqual({ kind: 'step', groupTitle: 'Verbos', part: 1, step: 2, steps: 2, zone: 1 });
    const second = nodes.find((node) => node.kind === 'step' && node.partId === 'verbs.2')!;
    expect(homePathOf(second, groups)).toMatchObject({ groupTitle: 'Verbos', part: 2, zone: 2 });
  });

  it('says a review node is a review, and a finished path is done', () => {
    expect(homePathOf(nodes.find((node) => node.kind === 'review')!, groups)).toEqual({ kind: 'review' });
    expect(homePathOf(null, groups)).toEqual({ kind: 'done' });
  });

  it('says nothing about a step whose part is not in the groups', () => {
    expect(homePathOf(nodes[0]!, [])).toBeNull();
  });
});
