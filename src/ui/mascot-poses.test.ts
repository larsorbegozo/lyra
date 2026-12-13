import avatarFile from '../../assets/mascot/Lyra_Avatar.json';
import bodyFile from '../../assets/mascot/Lyra.json';

import { MASCOT_POSES, readArtwork } from './mascot-poses';

describe('mascot art', () => {
  it.each([
    ['Lyra.json', bodyFile],
    ['Lyra_Avatar.json', avatarFile],
  ])('%s has a loop for every pose, its own or a stand-in\'s', (_name, file) => {
    const { segments } = readArtwork(file);
    for (const pose of MASCOT_POSES) expect(segments[pose].to).toBeGreaterThan(segments[pose].from);
    expect(segments.sad).toEqual(segments.idle);
    expect(segments.surprised).toEqual(segments.celebrating);
  });

  it.each([
    ['Lyra.json', bodyFile],
    ['Lyra_Avatar.json', avatarFile],
  ])('%s stays inside the brief: square, no expressions, no images, 1.3 MB at most', (_name, file) => {
    const art = readArtwork(file);
    expect(art.side).toBeGreaterThan(0);
    expect(art.json.length).toBeLessThanOrEqual(1300 * 1024);
    expect(art.json).not.toContain('"x":"');
    // Precompositions are fine; images (a `p` path) are not.
    expect((file as { assets: object[] }).assets.filter((asset) => 'p' in asset)).toHaveLength(0);
  });

  it('both files cut the poses at the same frames', () => {
    const [avatar, body] = [readArtwork(avatarFile), readArtwork(bodyFile)];
    expect(avatar.segments).toEqual(body.segments);
  });

  it('refuses a file with a missing pose or a non-square composition', () => {
    expect(() => readArtwork({ fr: 30, w: 512, h: 512, markers: [] })).toThrow('idle');
    expect(() => readArtwork({ fr: 30, w: 512, h: 256, markers: [] })).toThrow('square');
  });
});
