"""
Turns Lyra's exported Lottie files (tooling/mascot/source/) into the ones the app plays (assets/mascot/).

The export has one loop per pose, all on one timeline. The app needs a state machine's worth of segments instead, so
that no pose ever cuts to another:

  idle                    the loop she rests in; her first frame is the rest frame every pose enters from and leaves to
  <pose>:in               plays once: rest -> the pose's first frame
  <pose>                  loops; its LAST frame is an exact copy of its FIRST, so the wrap is invisible
  <pose>:out              plays once: the pose's first frame -> rest

Every segment's last frame equals the next one's first frame, so the player can chain them with no blend.
The loop is the original motion, cut to its real period if it repeats sooner, and the last few frames are nudged so
the motion's speed continues smoothly through the wrap (a loop that merely ends where it starts still shows a kink).
FX_Surprise has its shapes removed (Lars, 6 December 2026).
In the sad pose the left eye's path starts at the other end of the eye than its closed (blink) shape does, so the blink
turned the eye through itself; the blink's vertices are rotated to start where the open eye's do (`align_shapes`).

Run from the repo root:  python3 tooling/mascot/build.py
"""
import copy
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'tooling' / 'mascot' / 'source'
OUT = ROOT / 'assets' / 'mascot'

EASE_FRAMES = 9  # frames to ease between rest and a pose (0.3 s at 30 fps)
SEAM_FRAMES = 8  # frames over which a loop's end is nudged to continue the motion smoothly
PERIOD_TOLERANCE = 1.0
MIN_PERIOD = 20


# ---------------------------------------------------------------- evaluating the original keyframes

def bezier(p1x, p1y, p2x, p2y, x):
    lo, hi = 0.0, 1.0
    for _ in range(40):
        t = (lo + hi) / 2
        if 3 * (1 - t) ** 2 * t * p1x + 3 * (1 - t) * t * t * p2x + t ** 3 < x:
            lo = t
        else:
            hi = t
    t = (lo + hi) / 2
    return 3 * (1 - t) ** 2 * t * p1y + 3 * (1 - t) * t * t * p2y + t ** 3


def one(v):
    return v[0] if isinstance(v, list) else v


def mix(a, b, f):
    if isinstance(a, dict):
        out = copy.deepcopy(a)
        for key in ('i', 'o', 'v'):
            out[key] = [[x + (y - x) * f for x, y in zip(p, q)] for p, q in zip(a[key], b[key])]
        return out
    if isinstance(a, list):
        return [mix(x, y, f) for x, y in zip(a, b)]
    return a + (b - a) * f


def value(keys, t):
    prev = None
    for k in keys:
        if k['t'] <= t:
            prev = k
    if prev is None:
        return keys[0]['s']
    nxt = next((k for k in keys if k['t'] > prev['t']), None)
    if prev.get('h') or nxt is None or 'o' not in prev:
        return prev['s']
    f = (t - prev['t']) / (nxt['t'] - prev['t'])
    e = bezier(one(prev['o']['x']), one(prev['o']['y']), one(prev['i']['x']), one(prev['i']['y']), f)
    return mix(prev['s'], nxt['s'], e)


def flat(x):
    if isinstance(x, dict):
        return [n for k in ('i', 'o', 'v') for p in x[k] for n in p]
    if isinstance(x, list):
        return [n for y in x for n in flat(y)]
    return [x]


def animated(doc):
    """Every animated property of every layer, as (name, property)."""
    found = []

    def walk(o, names):
        if isinstance(o, dict):
            if o.get('a') == 1 and isinstance(o.get('k'), list):
                found.append(('/'.join(names), o))
                return
            for k, v in o.items():
                walk(v, names + [k])
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, names + [v.get('nm', str(i)) if isinstance(v, dict) else str(i)])

    for layer in doc['layers']:
        walk(layer, [layer['nm']])
    return found


# ---------------------------------------------------------------- building keys

def linear_key(t, s):
    n = len(s) if isinstance(s, list) and not isinstance(s[0], dict) else 1
    return {'t': t, 's': s, 'o': {'x': [0.0] * n, 'y': [0.0] * n}, 'i': {'x': [1.0] * n, 'y': [1.0] * n}}


def eased_key(t, s):
    n = len(s) if isinstance(s, list) and not isinstance(s[0], dict) else 1
    return {'t': t, 's': s, 'o': {'x': [0.4] * n, 'y': [0.0] * n}, 'i': {'x': [0.6] * n, 'y': [1.0] * n}}


def is_shape(v):
    """A path (its value is a list holding one shape), which cannot be sampled as numbers."""
    return isinstance(v, dict) or (isinstance(v, list) and len(v) > 0 and isinstance(v[0], dict))


def smooth(x):
    return x * x * (3 - 2 * x)


def loop_keys(keys, a, length, at):
    """The original motion from frame `a` for `length` frames, then a closing frame equal to the first, placed at `at`."""
    window = [k for k in keys if a <= k['t'] < a + length]
    steps = any(k.get('h') for k in window if k['t'] > a)
    first = value(keys, a)
    if steps or is_shape(first):
        # Discrete changes (a blink, a mouth shape): keep the original keys, so the changes stay exact.
        out = [copy.deepcopy(k) for k in window if k['t'] > a]
        for k in out:
            k['t'] = k['t'] - a + at
        starting = next((k for k in window if k['t'] == a), None)
        if starting is not None:
            start = copy.deepcopy(starting)
            start['t'] = at
        else:
            before = [k for k in keys if k['t'] < a][-1] if any(k['t'] < a for k in keys) else keys[0]
            start = linear_key(at, first)
            if before.get('h'):
                start = {'t': at, 's': first, 'h': 1}
        out.insert(0, start)
        out.append(linear_key(at + length, first))
        return out
    frames = [value(keys, a + i) for i in range(length)]
    numbers = [flat(f) for f in frames]
    if length > 2:
        # Make the motion's speed continue through the wrap: the frame before the first one should sit where the first
        # one's own speed says it would.
        first_speed = [y - x for x, y in zip(numbers[0], numbers[1])]
        wanted = [x - v for x, v in zip(numbers[0], first_speed)]
        jump = [w - x for w, x in zip(wanted, numbers[-1])]
        for i in range(length - SEAM_FRAMES, length):
            w = smooth((i - (length - SEAM_FRAMES) + 1) / SEAM_FRAMES)
            numbers[i] = [x + j * w for x, j in zip(numbers[i], jump)]
    shape = frames[0]
    samples = [[round(n, 2) for n in numbers[i]] for i in range(length)] + [[round(n, 2) for n in flat(first)]]
    kept = simplify(samples)
    return [linear_key(at + i, samples[i] if isinstance(shape, list) else samples[i][0]) for i in kept]


def simplify(samples, tolerance=0.02):
    """The frames worth a key: dropping the rest changes no value by more than `tolerance` (the keys interpolate linearly)."""
    kept = [0]
    last = len(samples) - 1
    while kept[-1] < last:
        start = kept[-1]
        end = start + 1
        while end + 1 <= last and all(
            max(abs(samples[start][j] + (samples[end + 1][j] - samples[start][j]) * (i - start) / (end + 1 - start) - samples[i][j])
                for j in range(len(samples[0]))) <= tolerance
            for i in range(start + 1, end + 1)
        ):
            end += 1
        kept.append(end)
    return kept


def ease_keys(t, rest, pose_first, entering):
    """Rest -> the pose's first frame (entering) or back (leaving), over EASE_FRAMES."""
    a, b = (rest, pose_first) if entering else (pose_first, rest)
    return [eased_key(t, copy.deepcopy(a)), eased_key(t + EASE_FRAMES, copy.deepcopy(b))]


# ---------------------------------------------------------------- the build

def period_of(props, a, b):
    length = b - a
    for p in range(MIN_PERIOD, length):
        if length % p:
            continue
        worst = 0.0
        for _, prop in props:
            ks = prop['k']
            for t in range(a, b - p):
                worst = max(worst, max(abs(x - y) for x, y in zip(flat(value(ks, t)), flat(value(ks, t + p)))))
        if worst <= PERIOD_TOLERANCE:
            return p
    return length


def trimmed(x):
    """Two decimals are far finer than a pixel of a 512 px composition, and much smaller to ship."""
    if isinstance(x, float):
        return round(x, 2)
    if isinstance(x, list):
        return [trimmed(y) for y in x]
    if isinstance(x, dict):
        return {k: trimmed(v) for k, v in x.items()}
    return x


def shape_distance(a, b):
    return sum(math.dist(p, q) for p, q in zip(a['v'], b['v']))


def rotated(shape, by):
    return {**shape, **{key: shape[key][by:] + shape[key][:by] for key in ('i', 'o', 'v')}}


def align_shapes(doc, pose):
    """Within a pose, start each path keyframe at the vertex that sits nearest the previous keyframe's start.

    The same closed shape can be exported starting from any of its vertices, and the player morphs vertex n into vertex n,
    so a keyframe that starts at the other end turns the shape through itself instead of changing it. Only the order
    changes: every keyframe still draws the same shape.
    """
    a, b = next((m['tm'], m['tm'] + m['dr']) for m in doc['markers'] if m['cm'] == pose)
    for _name, prop in animated(doc):
        keys = [k for k in prop['k'] if a <= k['t'] < b and is_shape(k['s'])]
        for before, key in zip(keys, keys[1:]):
            shape, last = key['s'][0], before['s'][0]
            by = min(range(len(shape['v'])), key=lambda n: shape_distance(last, rotated(shape, n)))
            if by:
                key['s'][0] = rotated(shape, by)


def build(name):
    doc = json.load(open(SOURCE / f'{name}.json'))
    for layer in doc['layers']:
        if layer['nm'] == 'FX_Surprise':
            layer['shapes'] = []
    align_shapes(doc, 'sad')
    poses = {m['cm']: (m['tm'], m['tm'] + m['dr']) for m in doc['markers']}
    props = animated(doc)
    plain = [(n, p) for n, p in props if not n.startswith('FX_')]
    rests = {n: copy.deepcopy(value(p['k'], 0)) for n, p in props}
    originals = {n: copy.deepcopy(p['k']) for n, p in props}

    # Lay the segments out one after another.
    layout = []  # (marker, pose, kind, start, frames)
    cursor = 0
    periods = {}
    for pose, (a, b) in poses.items():
        periods[pose] = period_of(plain, a, b)
    layout.append(('idle', 'idle', 'loop', cursor, periods['idle'] + 1))
    cursor += periods['idle'] + 1
    for pose in poses:
        if pose == 'idle':
            continue
        layout.append((f'{pose}:in', pose, 'in', cursor, EASE_FRAMES + 1))
        cursor += EASE_FRAMES + 1
        layout.append((pose, pose, 'loop', cursor, periods[pose] + 1))
        cursor += periods[pose] + 1
        layout.append((f'{pose}:out', pose, 'out', cursor, EASE_FRAMES + 1))
        cursor += EASE_FRAMES + 1

    for pname, prop in props:
        keys = originals[pname]
        rest = rests[pname]
        out = []
        for _marker, pose, kind, start, frames in layout:
            a = poses[pose][0]
            if kind == 'loop':
                out += loop_keys(keys, a, frames - 1, start)
            else:
                out += ease_keys(start, rest, value(keys, a), kind == 'in')
        prop['k'] = sorted(out, key=lambda k: k['t'])

    for layer in doc['layers']:
        layer['ip'] = 0
        layer['op'] = cursor
    doc['ip'], doc['op'] = 0, cursor
    doc['markers'] = [{'cm': m, 'tm': s, 'dr': n} for m, _p, _k, s, n in layout]
    for _n, prop in animated(doc):
        prop['k'] = trimmed(prop['k'])
    text = json.dumps(doc, separators=(',', ':'), ensure_ascii=False)
    (OUT / f'{name}.json').write_text(text)
    print(f'{name}: {cursor} frames, {len(text) // 1024} KB, loop periods {periods}')


if __name__ == '__main__':
    for n in ('Lyra', 'Lyra_Avatar'):
        build(n)
