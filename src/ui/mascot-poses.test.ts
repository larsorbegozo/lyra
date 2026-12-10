import avatarFile from '../../assets/mascot/Lyra_Avatar.json';
import bodyFile from '../../assets/mascot/Lyra.json';

import { MASCOT_POSES, frameAt, readArtwork, transitionTo } from './mascot-poses';
import type { MascotArtwork, MascotSegment } from './mascot-poses';

/** Every segment of the art: each pose's loop, and the ways in and out. */
const every = (art: MascotArtwork): MascotSegment[] => [
  ...MASCOT_POSES.map((pose) => art.segments[pose]),
  ...Object.values(art.enters),
  ...Object.values(art.leaves),
];

describe('mascot art', () => {
  it.each([
    ['Lyra.json', bodyFile],
    ['Lyra_Avatar.json', avatarFile],
  ])('%s has every pose as a segment that does not overlap the next', (_name, file) => {
    const art = readArtwork(file);
    const ordered = every(art).sort((a, b) => a.from - b.from);
    ordered.forEach((segment, i) => {
      expect(segment.to).toBeGreaterThan(segment.from);
      if (i > 0) expect(segment.from).toBeGreaterThanOrEqual(ordered[i - 1].to);
    });
  });

  it.each([
    ['Lyra.json', bodyFile],
    ['Lyra_Avatar.json', avatarFile],
  ])('%s stays inside the brief: square, no expressions, no images, 600 KB at most', (_name, file) => {
    const art = readArtwork(file);
    expect(art.side).toBeGreaterThan(0);
    expect(art.json.length).toBeLessThanOrEqual(600 * 1024);
    expect(art.json).not.toContain('"x":"');
    expect((file as { assets: unknown[] }).assets).toHaveLength(0);
  });

  it('both files cut the poses at the same frames', () => {
    const [avatar, body] = [readArtwork(avatarFile), readArtwork(bodyFile)];
    expect([avatar.segments, avatar.enters, avatar.leaves]).toEqual([body.segments, body.enters, body.leaves]);
  });

  it('refuses a file with a missing pose or a non-square composition', () => {
    expect(() => readArtwork({ fr: 30, w: 512, h: 512, markers: [] })).toThrow('idle');
    expect(() => readArtwork({ fr: 30, w: 512, h: 256, markers: [] })).toThrow('square');
  });
});

describe('transitionTo', () => {
  const art = readArtwork(avatarFile);
  const last = (segment: MascotSegment) => segment.to - 1;
  const ms = (from: number, to: number) => (Math.abs(to - from) / art.fps) * 1000;
  const play = (from: number, to: number) => ({ from, to, ms: ms(from, to) });
  const way = (segment: MascotSegment) => play(segment.from, last(segment));
  const curious = art.segments.curious;
  const celebrating = art.segments.celebrating;

  it('winds up a loop forward when its end is nearer, and never takes long over it', () => {
    const [tail] = transitionTo(art, last(curious) - 3, 'idle').steps;
    expect([tail.from, tail.to]).toEqual([last(curious) - 3, last(curious)]);
    const half = curious.from + Math.floor((curious.to - curious.from) / 2);
    expect(transitionTo(art, half, 'idle').steps[0].ms).toBeLessThanOrEqual(500);
    // Near the end it plays at twice her own speed, not faster.
    expect(tail.ms).toBeCloseTo(ms(last(curious) - 3, last(curious)) / 2);
  });

  it('winds up a loop, then out of the pose and into the next', () => {
    const { steps, loop } = transitionTo(art, curious.from + 10, 'celebrating');
    expect(steps).toEqual([
      { from: curious.from + 10, to: curious.from, ms: ms(curious.from + 10, curious.from) / 2 },
      way(art.leaves.curious!),
      way(art.enters.celebrating!),
    ]);
    expect(loop).toEqual(celebrating);
  });

  it('goes to rest and stays there for idle, and straight in from rest for a pose', () => {
    expect(transitionTo(art, celebrating.from + 5, 'idle').steps.at(-1)).toEqual(way(art.leaves.celebrating!));
    expect(transitionTo(art, art.segments.idle.from + 3, 'sad').steps[1]).toEqual(way(art.enters.sad!));
  });

  it('after the way in, leaves at once: the loop starts on the frame the way out starts from', () => {
    const entering = art.enters.curious!;
    const { steps } = transitionTo(art, entering.from + 2, 'idle');
    expect(steps).toEqual([
      play(entering.from + 2, last(entering)),
      way(art.leaves.curious!),
    ]);
  });

  it('finishes the way out before entering something else', () => {
    const leaving = art.leaves.curious!;
    const { steps } = transitionTo(art, leaving.from + 4, 'happy');
    expect(steps[0]).toEqual(play(leaving.from + 4, last(leaving)));
    expect(steps[1]).toEqual(way(art.enters.happy!));
  });
});

describe('frameAt', () => {
  const art = readArtwork(avatarFile);
  const plan = transitionTo(art, art.segments.idle.from + 10, 'celebrating');
  const fps = art.fps;
  const ms = (frames: number) => (frames / fps) * 1000;

  it('plays the steps in order, then loops the pose from its first frame to its last and starts again', () => {
    const [tail, enter] = plan.steps;
    expect(frameAt(plan, 0, fps)).toBe(tail.from);
    expect(frameAt(plan, tail.ms + ms(2), fps)).toBeCloseTo(enter.from + 2);
    const lead = tail.ms + enter.ms;
    expect(frameAt(plan, lead, fps)).toBeCloseTo(plan.loop.from);
    expect(frameAt(plan, lead + ms(5), fps)).toBeCloseTo(plan.loop.from + 5);
  });

  it('is on the loop start frame again at the end of a loop, so the wrap shows nothing twice', () => {
    const lead = plan.steps.reduce((total, step) => total + step.ms, 0);
    const end = frameAt(plan, lead + ms(plan.loop.to - 1 - plan.loop.from), fps);
    expect(end).toBeCloseTo(plan.loop.to - 1);
  });
});
