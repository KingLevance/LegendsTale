"""Parasite getting in (assets/audio/sfx/burrow.wav): a wet smack, a run of quick clicks and squelches as it goes round and
round him, and a gulp to finish.   python3 scripts/make-burrow.py [out.wav]"""
import sys
import wave

import numpy as np

RATE, LONG = 22050, 1.15
rng = np.random.default_rng(3)
t = np.arange(int(RATE * LONG)) / RATE
out = np.zeros_like(t)


def band(x, lo, hi):
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(f * np.exp(-((np.maximum(0, lo - hz) / (lo * 0.35)) ** 2) - (np.maximum(0, hz - hi) / (hi * 0.35)) ** 2), len(x))


noise = rng.standard_normal(len(t))


def wet(at, long, hz, to, loud):
    """One squelch: a bubble of a note that slides, and the wet round it."""
    k = np.clip((t - at) / long, 0, 1)
    on = (t >= at) & (t < at + long)
    turn = np.cumsum(np.where(on, hz + (to - hz) * k, 0)) / RATE
    env = np.sin(np.pi * k) ** 0.7 * np.exp(-2.2 * k)
    return loud * on * env * (np.sin(2 * np.pi * turn) + 0.5 * np.sin(4 * np.pi * turn))


out += 0.9 * band(noise, 180, 1500) * np.exp(-((t / 0.035) ** 1.2))
out += wet(0, 0.13, 210, 70, 1.4)
at = 0.1
while at < 0.8:
    out += wet(at, rng.uniform(0.03, 0.06), rng.uniform(260, 620), rng.uniform(500, 1100), 0.45 * (1 - 0.4 * at))
    n = band(rng.standard_normal(len(t)), 900, 3600)
    out += 0.16 * n * np.exp(-(((t - at) / 0.012) ** 2))
    at += rng.uniform(0.035, 0.075)
out += wet(0.84, 0.22, 90, 260, 1.5)
out = np.tanh(1.3 * out)
out *= np.minimum(1, t / 0.002) * np.minimum(1, (LONG - t) / 0.08)
out *= 0.82 / np.abs(out).max()
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'assets/audio/sfx/burrow.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((out * 32767).astype('<i2').tobytes())
