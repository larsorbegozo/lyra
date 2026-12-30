import type { Camino, CaminoSlice } from '@/features/camino/camino-model';

import { startShown } from './start-shown';

const part = (id: string, zone: number, kind: CaminoSlice['kind'] = 'part') => ({ id, zone, kind, icon: null, groupTitle: 'G', number: 1 }) as CaminoSlice;
const camino = { slices: [part('a', 0), part('r', 0, 'review'), part('b', 0), part('c', 0), part('d', 0), part('e', 0), part('f', 1)] } as Camino;
const around = (id: string) => startShown(camino, id)?.around.map((each) => (each.start ? `*${each.id}` : each.id));

describe('startShown', () => {
  it('draws up to four parts of the start zone, the one before the start first, never past the ends', () => {
    expect(around('a')).toEqual(['*a', 'b', 'c', 'd']);
    expect(around('c')).toEqual(['b', '*c', 'd', 'e']);
    expect(around('e')).toEqual(['b', 'c', 'd', '*e']);
    expect(around('f')).toEqual(['*f']);
  });

  it('says nothing about a part the path does not show', () => {
    expect(startShown(camino, 'z')).toBeNull();
  });
});
