import { personalRecord, runScore } from './score';
import type { FinishedRun, RunAnswer, RunCategory } from './score';

const category: RunCategory = { clock: 'fixed-60', format: 'format-a', targetLanguage: 'de', learnerLanguage: 'fr' };
const run = (id: string, changes: Partial<RunCategory> = {}): FinishedRun => ({ ...category, ...changes, id });
const answers = (runId: string | null, right: number, wrong = 0): RunAnswer[] =>
  Array.from({ length: right + wrong }, (_, i) => ({ runId, correct: i < right }));

describe('scores and records', () => {
  it('scores a run as its right answers', () => {
    const rows = [...answers('r1', 3, 2), ...answers('r2', 5), ...answers(null, 9)];
    expect(runScore('r1', rows)).toBe(3);
    expect(runScore('none', rows)).toBe(0);
  });

  it('takes the best finished run of the same clock, format and language pair', () => {
    const runs = [
      run('r1'),
      run('r2'),
      run('clock', { clock: 'refill' }),
      run('format', { format: 'format-b' }),
      run('target', { targetLanguage: 'it' }),
      run('learner', { learnerLanguage: 'pt' }),
    ];
    const rows = [
      ...answers('r1', 4, 6),
      ...answers('r2', 7),
      ...['clock', 'format', 'target', 'learner'].flatMap((id) => answers(id, 20)),
      // A run left early has answers and no row in `runs`.
      ...answers('left-early', 30),
      ...answers(null, 40),
    ];
    expect(personalRecord(runs, rows, category)).toBe(7);
  });

  it('has no record before the first finished run, and a record of 0 after a run with nothing right', () => {
    expect(personalRecord([], answers('r1', 3), category)).toBeNull();
    expect(personalRecord([run('r1')], answers('r1', 0, 4), category)).toBe(0);
  });
});
