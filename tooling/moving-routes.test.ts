/**
 * @jest-environment node
 */
// A route file that exports its screen bare would open and close with no motion at all (design/DESIGN.md §6, Screens).

// Typed here: the project has no Node types.
const fs: {
  readdirSync: (path: string, options: { recursive: true }) => string[];
  readFileSync: (path: string, encoding: 'utf8') => string;
} = jest.requireActual('fs');

const routes = fs
  .readdirSync('src/app', { recursive: true })
  .filter((file) => file.endsWith('.tsx') && !file.includes('_layout') && !file.startsWith('(tabs)'));

it.each(routes)('%s moves in and out', (file) => {
  expect(fs.readFileSync(`src/app/${file}`, 'utf8')).toMatch(/export default moving(Screen|Sheet)\(/);
});
