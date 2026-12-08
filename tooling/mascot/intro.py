"""
Builds the splash's intro (assets/mascot/Lyra_Intro.json) out of Lyra's head rig: she dips, lifts her head with a flick of
both ears, her star eyes twinkle, and she settles. It starts on the first frame of Lyra_Avatar.json, which is the splash
image (assets/images/draw-splash.mjs), so nothing jumps when it begins. Everything it does not move is held still there.

Run from the repo root, after build.py:  python3 tooling/mascot/intro.py
"""
import json

from build import OUT, animated, eased_key, value

END = 33  # frames, 1.1 s at 30 fps

# (frame, change from rest)
HEAD_DROP = [(0, 0), (6, 7), (13, -13), (19, 3), (25, 0)]  # down is positive
HEAD_TILT = [(0, 0), (6, 0), (15, -7), (21, -7), (28, 0)]  # degrees
EAR_L = [(0, 0), (6, -6), (12, 22), (17, -8), (22, 5), (27, 0)]
EAR_R = [(0, 0), (6, 6), (13, -22), (18, 8), (23, -5), (28, 0)]
EYE_SCALE = [(0, 100), (9, 55), (16, 175), (23, 90), (28, 100)]
EYE_TURN = [(0, 0), (9, 0), (23, 90), (END, 90)]  # a four-pointed star looks the same a quarter turn on


def keys(moves, to_value):
    return {'a': 1, 'k': [eased_key(t, to_value(change)) for t, change in moves]}


def main():
    doc = json.loads((OUT / 'Lyra_Avatar.json').read_text())
    for _, prop in animated(doc):
        prop['k'] = value(prop['k'], 0)
        prop['a'] = 0
        # A path's value is a list holding the one shape; held still it is the shape itself.
        if isinstance(prop['k'], list) and len(prop['k']) == 1 and isinstance(prop['k'][0], dict):
            prop['k'] = prop['k'][0]
    layers = {layer['nm']: layer for layer in doc['layers']}

    head = layers['Head']['ks']
    x, y, z = head['p']['k']
    head['p'] = keys(HEAD_DROP, lambda d: [x, y + d, z])
    tilt = head['r']['k']
    tilt = tilt[0] if isinstance(tilt, list) else tilt
    head['r'] = keys(HEAD_TILT, lambda d: [tilt + d])

    for name, moves in (('Ear_L', EAR_L), ('Ear_R', EAR_R)):
        turn = layers[name]['ks']['r']['k']
        turn = turn[0] if isinstance(turn, list) else turn
        layers[name]['ks']['r'] = keys(moves, lambda d, turn=turn: [turn + d])

    for group in layers['Head']['shapes']:
        if not group['nm'].startswith('Eye_'):
            continue
        path, transform = group['it'][0], group['it'][-1]
        points = path['ks']['k']['v']
        middle = [(min(p[i] for p in points) + max(p[i] for p in points)) / 2 for i in (0, 1)]
        transform['a'] = {'a': 0, 'k': middle}
        transform['p'] = {'a': 0, 'k': middle}
        transform['s'] = keys(EYE_SCALE, lambda s: [s, s])
        transform['r'] = keys(EYE_TURN, lambda r: [r])

    doc['nm'] = 'Lyra_Intro'
    doc['op'] = END
    for layer in doc['layers']:
        layer['op'] = END
    doc['markers'] = []
    (OUT / 'Lyra_Intro.json').write_text(json.dumps(doc, separators=(',', ':')))


if __name__ == '__main__':
    main()
