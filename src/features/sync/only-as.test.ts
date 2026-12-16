import { onlyAs } from './only-as';

describe('onlyAs', () => {
  it('passes a request through while the account is the same', async () => {
    const request = onlyAs('a', async () => 'a')(async (n: number) => n + 1);
    await expect(request(1)).resolves.toBe(2);
  });

  it.each([['b'], [null]])('never sends once %s is signed in', async (user) => {
    const send = jest.fn(async () => undefined);
    await expect(onlyAs('a', async () => user)(send)()).rejects.toThrow('account changed');
    expect(send).not.toHaveBeenCalled();
  });

  it('refuses an answer that arrives after the account changed', async () => {
    let user = 'a';
    const fetch = onlyAs('a', async () => user)(async () => {
      user = 'b';
      return ['rows of b'];
    });
    await expect(fetch()).rejects.toThrow('account changed');
  });
});
