import { duration } from './theme';
import { revealDuration } from './use-reveal';

describe('revealDuration', () => {
  it('takes one slow step per star', () => {
    expect(revealDuration(3)).toBe(3 * duration.slow);
  });

  it('is never shorter than a celebration step, however few stars light', () => {
    expect(revealDuration(1)).toBe(duration.celebrateMin);
  });

  it('never runs past the whole sequence limit, however many stars light', () => {
    expect(revealDuration(20)).toBe(duration.celebrateSequenceMax);
    expect(revealDuration(200)).toBe(duration.celebrateSequenceMax);
  });
});
