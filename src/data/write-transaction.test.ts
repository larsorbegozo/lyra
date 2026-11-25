import { createTestDatabase } from './test-database';
import { withWriteTransaction } from './write-transaction';

async function table() {
  const db = createTestDatabase();
  await db.execAsync('CREATE TABLE t (n INTEGER)');
  return db;
}

const pause = () => new Promise<void>((done) => setImmediate(() => done()));

describe('withWriteTransaction', () => {
  it('lets two writers that overlap both finish, one after the other', async () => {
    const db = await table();
    const order: string[] = [];
    const first = withWriteTransaction(db, async () => {
      order.push('first starts');
      await pause();
      await db.runAsync('INSERT INTO t VALUES (1)', []);
      order.push('first ends');
    });
    const second = withWriteTransaction(db, async () => {
      order.push('second starts');
      await db.runAsync('INSERT INTO t VALUES (2)', []);
    });
    await Promise.all([first, second]);
    expect(order).toEqual(['first starts', 'first ends', 'second starts']);
    expect(await db.getAllAsync('SELECT n FROM t ORDER BY n', [])).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it('without it, the same overlap fails (the reason it exists)', async () => {
    const db = await table();
    const slow = db.withTransactionAsync(async () => {
      await pause();
      await db.runAsync('INSERT INTO t VALUES (1)', []);
    });
    await expect(db.withTransactionAsync(async () => undefined)).rejects.toThrow();
    await slow;
  });

  it('rolls a failed transaction back, tells its caller, and still lets the next one run', async () => {
    const db = await table();
    const failing = withWriteTransaction(db, async () => {
      await db.runAsync('INSERT INTO t VALUES (1)', []);
      throw new Error('boom');
    });
    const next = withWriteTransaction(db, async () => {
      await db.runAsync('INSERT INTO t VALUES (2)', []);
    });
    await expect(failing).rejects.toThrow('boom');
    await next;
    expect(await db.getAllAsync('SELECT n FROM t', [])).toEqual([{ n: 2 }]);
  });
});
