// Runs from the repository root (npm test). Only the two calls used are typed: the project loads no Node types.
const { readdirSync, readFileSync } = jest.requireActual<{
  readdirSync: (dir: string) => string[];
  readFileSync: (path: string, encoding: 'utf8') => string;
}>('node:fs');

const dir = 'supabase/migrations';
const sql = readdirSync(dir)
  .map((file) => readFileSync(`${dir}/${file}`, 'utf8'))
  .join('\n');

const tables = [...sql.matchAll(/create table public\.(\w+) \(([\s\S]*?)\n\);/g)]
  .filter((match) => match[2]?.includes('received_at timestamptz'))
  .map((match) => match[1]);

describe('received_at is set by the server', () => {
  it('finds the tables that have it', () => {
    expect(tables.length).toBeGreaterThanOrEqual(6);
  });

  // Either a trigger overwrites it, or the insert grant is a column list that leaves it out.
  it.each(tables)('%s does not take it from the client', (table) => {
    const stamped = sql.includes(`before insert on public.${table}\n  for each row execute function public.set_received_at()`);
    const columns = new RegExp(`grant insert \\(([^)]*)\\) on public\\.${table} to authenticated`).exec(sql)?.[1];
    expect(stamped || (columns !== undefined && !columns.includes('received_at'))).toBe(true);
  });
});
