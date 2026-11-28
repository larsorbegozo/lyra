import { startingGroupCount, toggleGroup } from './starting-groups';

describe('toggleGroup', () => {
  it('adds a group until the choice is full, and says so after', () => {
    expect(toggleGroup(['a'], 'b', 3)).toEqual(['a', 'b']);
    expect(toggleGroup(['a', 'b', 'c'], 'd', 3)).toBe('full');
  });

  it('takes a chosen group out, even from a full choice', () => {
    expect(toggleGroup(['a', 'b', 'c'], 'b', 3)).toEqual(['a', 'c']);
  });
});

describe('startingGroupCount', () => {
  it('is one per free pick, or every group of a smaller pack', () => {
    expect(startingGroupCount(20)).toBe(3);
    expect(startingGroupCount(2)).toBe(2);
  });
});
