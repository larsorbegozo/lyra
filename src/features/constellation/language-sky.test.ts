import { cellOf, columnsFor, groupStage, nudges, skyGroups, SKY_COLUMNS } from './language-sky';

describe('groupStage', () => {
  it('is closed with nothing opened or learned', () => {
    expect(groupStage(0, 10, false)).toBe('closed');
  });

  it('is opened once a part is open, even with nothing learned', () => {
    expect(groupStage(0, 10, true)).toBe('opened');
    expect(groupStage(4, 10, true)).toBe('opened');
  });

  it('is half at half the words, strong at 80% and complete at all', () => {
    expect(groupStage(5, 10, true)).toBe('half');
    expect(groupStage(7, 10, true)).toBe('half');
    expect(groupStage(8, 10, true)).toBe('strong');
    expect(groupStage(9, 10, true)).toBe('strong');
    expect(groupStage(10, 10, true)).toBe('complete');
  });

  it('counts learned words even in a group no part of which is open now', () => {
    expect(groupStage(3, 10, false)).toBe('opened');
    expect(groupStage(10, 10, false)).toBe('complete');
  });

  it('never calls an empty group complete', () => {
    expect(groupStage(0, 0, false)).toBe('closed');
  });
});

describe('skyGroups', () => {
  const parts = [
    {
      id: 'g1',
      suggested: true,
      parts: [
        { id: 'p1', wordIds: ['a', 'b'] },
        { id: 'p2', wordIds: ['c', 'd'] },
      ],
    },
    { id: 'g2', suggested: false, parts: [{ id: 'p3', wordIds: ['e'] }] },
    { id: 'g3', suggested: false, parts: [{ id: 'p4', wordIds: ['f'] }] },
  ];
  const titles = new Map([
    ['g1', 'Uno'],
    ['g2', 'Dos'],
    ['g3', 'Tres'],
  ]);

  it('reads each group over all its parts, open or not', () => {
    const groups = skyGroups(titles, parts, { openPartIds: new Set(['p1']) }, new Set(['a', 'b', 'c', 'e']));
    expect(groups).toEqual([
      { id: 'g1', title: 'Uno', stage: 'half' },
      { id: 'g2', title: 'Dos', stage: 'complete' },
      { id: 'g3', title: 'Tres', stage: 'closed' },
    ]);
  });

  it('leaves out a group with no title', () => {
    expect(skyGroups(new Map([['g2', 'Dos']]), parts, { openPartIds: new Set() }, new Set())).toEqual([
      { id: 'g2', title: 'Dos', stage: 'closed' },
    ]);
  });
});

describe('placing the stars', () => {
  it('fills the grid row by row', () => {
    expect(cellOf(0, SKY_COLUMNS)).toEqual({ column: 0, row: 0 });
    expect(cellOf(SKY_COLUMNS, SKY_COLUMNS)).toEqual({ column: 0, row: 1 });
    expect(cellOf(SKY_COLUMNS + 1, SKY_COLUMNS)).toEqual({ column: 1, row: 1 });
  });

  it('uses fewer columns as the text grows', () => {
    expect([1, 1.3, 1.5, 2, 3].map(columnsFor)).toEqual([3, 3, 2, 2, 1]);
  });

  it('nudges every star the same way each time, by less than half a cell', () => {
    expect(nudges(20)).toEqual(nudges(20));
    for (const { x, y } of nudges(20)) {
      expect(Math.abs(x)).toBeLessThan(0.2);
      expect(Math.abs(y)).toBeLessThan(0.2);
    }
  });
});
