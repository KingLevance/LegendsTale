"""Downpour's rain (assets/audio/sfx/rain.wav): a hiss of a great many drops a long way off, and a patter of a few near by. It
comes up and dies away at its ends, so one can be laid over the last.   python3 scripts/make-rain.py [out.wav]"""
import sys
import wave

import numpy as np

RATE, LONG, OVER = 22050, 3.3, 0.8
rng = np.random.default_rng(12)
t = np.arange(int(RATE * LONG)) / RATE


def band(x, lo, hi):
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(f * np.exp(-((np.maximum(0, lo - hz) / (lo * 0.4)) ** 2) - (np.maximum(0, hz - hi) / (hi * 0.4)) ** 2), len(x))


out = 0.5 * band(rng.standard_normal(len(t)), 700, 5200) + 0.35 * band(rng.standard_normal(len(t)), 160, 700)
for _ in range(420):
    # One near by: a tick, and the plip of the water closing over it.
    at, loud, hz = rng.uniform(0, LONG), rng.uniform(0.2, 1) ** 2, rng.uniform(900, 3400)
    k = t - at
    on = (k >= 0) & (k < 0.03)
    out += on * loud * 1.5 * np.exp(-np.maximum(0, k) / 0.005) * np.sin(2 * np.pi * hz * (1 + 9 * k) * k)
out *= np.sin(0.5 * np.pi * np.minimum(1, np.minimum(t, LONG - t) / OVER)) ** 1.0
out *= 0.7 / np.abs(out).max()
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'assets/audio/sfx/rain.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((out * 32767).astype('<i2').tobytes())
