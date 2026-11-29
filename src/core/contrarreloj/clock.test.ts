import { clockEndsAt, endAfterAnswer } from './clock';
import type { ClockRules } from './clock';

const refill: ClockRules = { startMs: 30_000, capMs: 60_000, gainMs: 2_000, lossMs: 3_000 };
const fixed: ClockRules = { startMs: 60_000, capMs: 60_000, gainMs: 0, lossMs: 0 };
const answer = (answeredAtMs: number, correct = true) => ({ answeredAtMs, correct });

describe('the clock of a timed run', () => {
  it('ends a fixed minute 60 seconds after the start, whatever is answered', () => {
    expect(clockEndsAt(fixed, 1_000, [answer(5_000), answer(9_000, false)])).toBe(61_000);
  });

  it('adds time for a right answer and takes it away for a wrong one', () => {
    expect(clockEndsAt(refill, 0, [])).toBe(30_000);
    expect(clockEndsAt(refill, 0, [answer(5_000)])).toBe(32_000);
    expect(clockEndsAt(refill, 0, [answer(5_000, false)])).toBe(27_000);
  });

  it('never holds more than the cap', () => {
    // 59 s left plus 2 s is held at 60 s.
    expect(endAfterAnswer(refill, 60_000, answer(1_000))).toBe(61_000);
  });

  it('ends at once when a wrong answer takes more than is left', () => {
    expect(endAfterAnswer(refill, 30_000, answer(29_000, false))).toBe(29_000);
  });

  it('ignores answers given once it has reached 0', () => {
    expect(endAfterAnswer(refill, 30_000, answer(30_000))).toBe(30_000);
    expect(clockEndsAt(refill, 0, [answer(29_000, false), answer(29_500)])).toBe(29_000);
  });

  it('replays to the same end from answers in any order', () => {
    const answers = [answer(10_000), answer(20_000, false), answer(25_000)];
    const live = answers.reduce((end, each) => endAfterAnswer(refill, end, each), refill.startMs);
    expect(clockEndsAt(refill, 0, [...answers].reverse())).toBe(live);
    expect(live).toBe(31_000);
  });
});
