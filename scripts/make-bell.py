"""The evening bell at Drakmoor Gate (assets/audio/sfx/bell.wav): one big bell struck three times, each stroke rung over the
last of the one before. A bell's note isn't a string's: its partials are the hum, prime, tierce, quint and nominal, and
each beats a little against itself.   python3 scripts/make-bell.py [out.wav]"""
import sys
import wave

import numpy as np

RATE, LONG, GAP = 22050, 5.4, 1.45
t = np.arange(int(RATE * LONG)) / RATE
out = np.zeros_like(t)
NOTE = 196.0
PARTIALS = [(0.5, 0.75, 3.6), (1.0, 1.0, 2.6), (1.19, 0.72, 2.1), (1.5, 0.34, 1.5), (2.0, 0.8, 1.3), (2.51, 0.3, 0.8), (3.01, 0.26, 0.6), (4.17, 0.16, 0.35), (5.43, 0.1, 0.22)]
rng = np.random.default_rng(3)
for stroke, loud in enumerate((1.0, 0.92, 0.85)):
    on = t - 0.02 - stroke * GAP
    live = on > 0
    s = on[live]
    ring = np.zeros_like(s)
    for ratio, k, die in PARTIALS:
        f = NOTE * ratio
        for off in (-0.45, 0.45):
            ring += 0.5 * k * np.sin(2 * np.pi * (f + off) * s + rng.random() * 6.28) * np.exp(-s / die)
    # The clapper: a short knock of metal.
    ring += 0.5 * rng.standard_normal(len(s)) * np.exp(-s / 0.012)
    out[live] += loud * ring * np.minimum(1, s / 0.003)
out *= np.minimum(1, (LONG - t) / 1.2)
out = np.tanh(0.55 * out)
out *= 0.85 / np.abs(out).max()
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'assets/audio/sfx/bell.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((out * 32767).astype('<i2').tobytes())
