import { exclusively } from './exclusively';

it('runs tasks one at a time, in order, and carries on after a failure', async () => {
  const seen: string[] = [];
  let release = () => {};
  const slow = exclusively(async () => {
    seen.push('slow starts');
    await new Promise<void>((resolve) => (release = resolve));
    seen.push('slow ends');
    throw new Error('offline');
  });
  const next = exclusively(async () => void seen.push('next'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(seen).toEqual(['slow starts']);
  release();
  await expect(slow).rejects.toThrow('offline');
  await next;
  expect(seen).toEqual(['slow starts', 'slow ends', 'next']);
});
