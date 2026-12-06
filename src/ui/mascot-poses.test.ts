import avatarFile from '../../assets/mascot/Lyra_Avatar.json';
import bodyFile from '../../assets/mascot/Lyra.json';

import { MASCOT_POSES, readArtwork } from './mascot-poses';

describe('mascot art', () => {
  it.each([
    ['Lyra.json', bodyFile],
    ['Lyra_Avatar.json', avatarFile],
  ])('%s has every pose as a segment that does not overlap the next', (_name, file) => {
    const art = readArtwork(file);
    const ordered = MASCOT_POSES.map((pose) => art.segments[pose]).sort((a, b) => a.from - b.from);
    ordered.forEach((segment, i) => {
      expect(segment.to).toBeGreaterThan(segment.from);
      if (i > 0) expect(segment.from).toBeGreaterThanOrEqual(ordered[i - 1].to);
    });
  });

  it.each([
    ['Lyra.json', bodyFile],
    ['Lyra_Avatar.json', avatarFile],
  ])('%s stays inside the brief: square, no expressions, no images, 100 KB at most', (_name, file) => {
    const art = readArtwork(file);
    expect(art.side).toBeGreaterThan(0);
    expect(art.json.length).toBeLessThanOrEqual(100 * 1024);
    expect(art.json).not.toContain('"x":"');
    expect((file as { assets: unknown[] }).assets).toHaveLength(0);
  });

  it('both files cut the poses at the same frames', () => {
    expect(readArtwork(avatarFile).segments).toEqual(readArtwork(bodyFile).segments);
  });

  it('refuses a file with a missing pose or a non-square composition', () => {
    expect(() => readArtwork({ fr: 30, w: 512, h: 512, markers: [] })).toThrow('idle');
    expect(() => readArtwork({ fr: 30, w: 512, h: 256, markers: [] })).toThrow('square');
  });
});
