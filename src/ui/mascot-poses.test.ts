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
  const curious = art.segments.curious;
  const celebrating = art.segments.celebrating;

  it('leaves a loop at its end, then out of the pose and into the next', () => {
    const { steps, loop } = transitionTo(art, curious.from + 10, 'celebrating');
    expect(steps).toEqual([
      { from: curious.from + 10, to: last(curious) },
      { from: art.leaves.curious!.from, to: last(art.leaves.curious!) },
      { from: art.enters.celebrating!.from, to: last(art.enters.celebrating!) },
    ]);
    expect(loop).toEqual(celebrating);
  });

  it('goes to rest and stays there for idle, and straight in from rest for a pose', () => {
    expect(transitionTo(art, celebrating.from + 5, 'idle').steps.at(-1)).toEqual({
      from: art.leaves.celebrating!.from,
      to: last(art.leaves.celebrating!),
    });
    expect(transitionTo(art, art.segments.idle.from + 3, 'sad').steps[1]).toEqual({
      from: art.enters.sad!.from,
      to: last(art.enters.sad!),
    });
  });

  it('after the way in, leaves at once: the loop starts on the frame the way out starts from', () => {
    const entering = art.enters.curious!;
    const { steps } = transitionTo(art, entering.from + 2, 'idle');
    expect(steps).toEqual([
      { from: entering.from + 2, to: last(entering) },
      { from: art.leaves.curious!.from, to: last(art.leaves.curious!) },
    ]);
  });

  it('finishes the way out before entering something else', () => {
    const leaving = art.leaves.curious!;
    const { steps } = transitionTo(art, leaving.from + 4, 'happy');
    expect(steps[0]).toEqual({ from: leaving.from + 4, to: last(leaving) });
    expect(steps[1]).toEqual({ from: art.enters.happy!.from, to: last(art.enters.happy!) });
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
    expect(frameAt(plan, ms(tail.to - tail.from) + ms(2), fps)).toBeCloseTo(enter.from + 2);
    const lead = ms(tail.to - tail.from) + ms(enter.to - enter.from);
    expect(frameAt(plan, lead, fps)).toBeCloseTo(plan.loop.from);
    expect(frameAt(plan, lead + ms(5), fps)).toBeCloseTo(plan.loop.from + 5);
  });

  it('is on the loop start frame again at the end of a loop, so the wrap shows nothing twice', () => {
    const lead = plan.steps.reduce((total, step) => total + ms(step.to - step.from), 0);
    const end = frameAt(plan, lead + ms(plan.loop.to - 1 - plan.loop.from), fps);
    expect(end).toBeCloseTo(plan.loop.to - 1);
  });
});
