/**
 * @jest-environment node
 */
// Android names a bundled file by its path without the extension, so `flame.png` next to `flame.webp` only fails at
// the very end of a release build.

// Typed here: the project has no Node types.
const fs: { readdirSync: (path: string, options: { recursive: true }) => string[] } = jest.requireActual('fs');

const DRAWABLE = /\.(png|jpe?g|webp|gif)$/i;

it('gives every bundled asset its own Android resource name', () => {
  const files = fs.readdirSync('assets', { recursive: true }).filter((file) => /\.\w+$/.test(file));
  const names = files.map((file) => {
    // Pictures and everything else land in different resource folders.
    const folder = DRAWABLE.test(file) ? 'drawable' : 'raw';
    return `${folder}/${file.replace(/\.\w+$/, '').replace(/\//g, '_').toLowerCase().replace(/[^a-z0-9_]/g, '')}`;
  });
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
});
