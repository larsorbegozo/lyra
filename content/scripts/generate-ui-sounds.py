"""Synthesizes Lyra's interface sounds into assets/sounds (design/DESIGN.md §7), the "cristal" style Lars chose.

Standard library only: every sample is computed here, so the sounds are ours (assets/sounds/LICENSES.md).
Run from the repository root: python3 content/scripts/generate-ui-sounds.py
"""
import math
import struct
import wave

RATE = 44100
NOTES = {'A3': 220.0, 'C5': 523.25, 'E5': 659.25, 'G5': 783.99, 'A5': 880.0, 'C6': 1046.5, 'E6': 1318.51}
# A bell-like tone: (frequency ratio, level, how much faster than the fundamental it fades).
PARTIALS = [(1, 1.0, 1.0), (2.0, 0.28, 1.8), (3.01, 0.12, 2.6), (4.2, 0.05, 3.5)]
ATTACK = 0.006
RELEASE = 0.03
# About -11 dBFS, so they sit under the word recordings.
PEAK = 0.28

# name: (notes as (note, start s, length s, level), total s)
SOUNDS = {
    'correct': ([('E5', 0.0, 0.18, 0.8), ('A5', 0.09, 0.34, 1.0)], 0.45),
    'wrong': ([('A3', 0.0, 0.36, 0.9)], 0.40),
    'session-complete': ([('C5', 0.0, 0.5, 0.8), ('E5', 0.14, 0.5, 0.85), ('G5', 0.28, 0.9, 1.0)], 1.20),
    'milestone': (
        [('C5', 0.0, 0.4, 0.7), ('E5', 0.11, 0.4, 0.75), ('G5', 0.22, 0.4, 0.8), ('C6', 0.33, 1.1, 1.0),
         ('E6', 0.46, 0.9, 0.45)],
        1.45,
    ),
}


def render(notes, total):
    out = [0.0] * int(total * RATE)
    for note, start, length, level in notes:
        frequency = NOTES[note]
        first = int(start * RATE)
        for i in range(min(int(length * RATE), len(out) - first)):
            t = i / RATE
            envelope = min(1.0, t / ATTACK) * min(1.0, (length - t) / RELEASE)
            tone = sum(
                amount * math.exp(-t * fade * 4.5 / length) * math.sin(2 * math.pi * frequency * ratio * t)
                for ratio, amount, fade in PARTIALS
            )
            out[first + i] += level * envelope * tone
    top = max(abs(value) for value in out)
    return [value / top * PEAK for value in out]


for name, (notes, total) in SOUNDS.items():
    with wave.open(f'assets/sounds/{name}.wav', 'wb') as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes(b''.join(struct.pack('<h', int(value * 32767)) for value in render(notes, total)))
