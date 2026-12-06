// Only the part of Node's `node:fs` and `node:os` that content/packs.test.ts uses. Declared here so the project does not need
// @types/node just for its content checks (a new dependency needs Lars's approval).
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readdirSync(path: string): string[];
  export function existsSync(path: string): boolean;
  export function writeFileSync(path: string, data: string): void;
  export function mkdtempSync(prefix: string): string;
}

declare module 'node:os' {
  export function tmpdir(): string;
}
