"""The hum of Locust Swarm (assets/audio/sfx/swarm.wav): a few dozen pairs of wings, each a buzz of its own pitch that comes
and goes past the ear, over the dry rattle of the rest of them.   python3 scripts/make-swarm.py [out.wav]"""
import sys
import wave

import numpy as np

RATE, LONG = 22050, 2.1
rng = np.random.default_rng(8)
t = np.arange(int(RATE * LONG)) / RATE
out = np.zeros_like(t)


def band(x, lo, hi):
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(f * np.exp(-((np.maximum(0, lo - hz) / (lo * 0.35)) ** 2) - (np.maximum(0, hz - hi) / (hi * 0.35)) ** 2), len(x))


for i in range(34):
    # One of them: a harsh wingbeat, wandering in pitch, that swells as it goes by and dips as it leaves.
    base = rng.uniform(105, 240)
    by = rng.uniform(-0.1, LONG + 0.1)
    wide = rng.uniform(0.12, 0.6)
    pitch = base * (1 + 0.03 * np.sin(2 * np.pi * rng.uniform(3, 9) * t + rng.uniform(0, 6)) - 0.09 * np.tanh((t - by) / 0.12))
    turn = np.cumsum(pitch) / RATE + rng.random()
    saw = 2 * (turn % 1) - 1
    out += (saw * np.abs(np.sin(np.pi * turn)) ** 0.5) * np.exp(-(((t - by) / wide) ** 2)) * rng.uniform(0.4, 1)
out = band(out, 260, 3600)
out /= np.abs(out).max()
rattle = band(rng.standard_normal(len(t)), 2800, 7000)
rattle *= 0.55 + 0.45 * np.sin(2 * np.pi * 31 * t + 2 * np.sin(2 * np.pi * 1.7 * t))
out = np.tanh(1.5 * (out + 0.2 * rattle / np.abs(rattle).max()))
out *= np.minimum(1, t / 0.12) * np.minimum(1, (LONG - t) / 0.55) ** 1.3
out *= 0.82 / np.abs(out).max()
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'assets/audio/sfx/swarm.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((out * 32767).astype('<i2').tobytes())
