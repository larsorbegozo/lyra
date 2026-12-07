import { arrivalOf } from './arrive';
import { arriveStaggered, duration, space } from './theme';

describe('arrivalOf', () => {
  const last = (arriveStaggered - 1) * duration.arriveStep;

  it('staggers the first blocks one step apart, each rising', () => {
    expect(arrivalOf(0)).toEqual({ delay: 0, rise: space.s3 });
    expect(arrivalOf(1)).toEqual({ delay: duration.arriveStep, rise: space.s3 });
    expect(arrivalOf(arriveStaggered - 1)).toEqual({ delay: last, rise: space.s3 });
  });

  it('lets every later block only fade in, with the last staggered one', () => {
    expect(arrivalOf(arriveStaggered)).toEqual({ delay: last, rise: 0 });
    expect(arrivalOf(40)).toEqual({ delay: last, rise: 0 });
  });

  it('settles a whole screen in under 0.7 s', () => {
    expect(arrivalOf(1000).delay + duration.base).toBeLessThan(700);
  });
});
