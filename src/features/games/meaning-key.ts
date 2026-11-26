/** What makes two pack texts the same answer: games must agree on it, or one offers as wrong what another accepts. */
export const meaningKey = (text: string): string => text.normalize('NFC').trim().toLocaleLowerCase();
