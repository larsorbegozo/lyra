/**
 * Binds requests to one account: each is refused unless `userId` is who is signed in before it starts, and its answer is
 * refused unless that is still so when it arrives. A sync that outlives its account then neither writes as the next
 * one nor stores what the next one's session returned.
 */
export function onlyAs(userId: string, signedInAs: () => Promise<string | null>) {
  const check = async () => {
    if ((await signedInAs()) !== userId) throw new Error('The account changed while syncing.');
  };
  return <Args extends unknown[], Result>(request: (...args: Args) => Promise<Result>) =>
    async (...args: Args): Promise<Result> => {
      await check();
      const result = await request(...args);
      await check();
      return result;
    };
}
