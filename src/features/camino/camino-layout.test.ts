import { directionTo } from './camino-layout';

describe('directionTo', () => {
  it('points at what is scrolled out of view and says nothing about what is in it', () => {
    expect(directionTo(100, 200, 400)).toBe('up');
    expect(directionTo(700, 200, 400)).toBe('down');
    expect(directionTo(200, 200, 400)).toBeNull();
    expect(directionTo(600, 200, 400)).toBeNull();
  });
});
