/** Wall-clock milliseconds for response times. Read in event handlers and state initializers only, never while rendering. */
export const clock = (): number => Date.now();
