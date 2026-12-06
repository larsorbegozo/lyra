import { arrivalOf } from './arrive';
import { arriveStaggered, duration } from './theme';

describe('arrivalOf', () => {
  it('staggers the first blocks one step apart, each rising', () => {
    expect(arrivalOf(0)).toEqual({ delay: 0, rises: true });
    expect(arrivalOf(1)).toEqual({ delay: duration.arriveStep, rises: true });
    expect(arrivalOf(arriveStaggered - 1)).toEqual({ delay: (arriveStaggered - 1) * duration.arriveStep, rises: true });
  });

  it('lets every later block only fade in, with the last staggered one', () => {
    const last = (arriveStaggered - 1) * duration.arriveStep;
    expect(arrivalOf(arriveStaggered)).toEqual({ delay: last, rises: false });
    expect(arrivalOf(40)).toEqual({ delay: last, rises: false });
  });

  it('settles a whole screen in under 0.7 s', () => {
    expect(arrivalOf(1000).delay + duration.base).toBeLessThan(700);
  });
});
