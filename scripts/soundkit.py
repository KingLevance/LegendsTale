"""What make-voices.py makes its sounds with: recordings slowed, stretched and stacked, and tones made from nothing."""
import os
import subprocess
import sys
from functools import lru_cache

from zlib import crc32

import numpy as np

SR = 32000
RAW = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(1)


def seed(what):
    """The same throw of the dice for the same sound, every time."""
    global rng
    rng = np.random.default_rng(crc32(what.encode()))

# ------------------------------------------------------------------ the tools


@lru_cache(None)
def find():
    return {os.path.splitext(f)[0]: os.path.join(d, f) for d, _, fs in sorted(os.walk(RAW)) for f in fs if f.lower().endswith(('.wav', '.ogg', '.mp3', '.flac'))}


@lru_cache(None)
def load(name):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', find()[name], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(r, np.float32).astype(float)
    return x / (np.abs(x).max() + 1e-9)


def time(d):
    return np.arange(round(d * SR)) / SR


def rec(name, pitch=1.0, at=0.0, long=None, back=False):
    """A recording, played at `pitch` times its speed, from `at` seconds in, for `long`."""
    x = load(name)[int(at * SR):]
    if long:
        x = x[: int(long * pitch * SR)]
    n = int(len(x) / pitch)
    x = np.interp(np.arange(n) * pitch, np.arange(len(x)), x)
    m = min(n // 4, 300)
    x[:m] *= np.linspace(0, 1, m) if at else 1
    x[-m:] *= np.linspace(1, 0, m)
    if long:
        x = np.pad(x, (0, max(0, round(long * SR) - len(x))))[: round(long * SR)]
    return x[::-1] if back else x


def shaped(x, gain):
    """`x` through a filter that changes as it goes: `gain(t 0..1, hz)`."""
    N, H = 1024, 256
    w = np.hanning(N + 1)[:-1]
    x = np.pad(x, (N, N))
    k = (len(x) - N) // H
    hz = np.fft.rfftfreq(N, 1 / SR)
    out = np.zeros(len(x))
    fr = np.lib.stride_tricks.sliding_window_view(x, N)[::H][:k]
    t = np.clip((np.arange(k) * H - N / 2) / max(1, len(x) - 2 * N), 0, 1)[:, None]
    y = np.fft.irfft(np.fft.rfft(fr * w, axis=1) * gain(t, hz[None, :] + 1), N, axis=1) * w
    for i in range(k):
        out[i * H:i * H + N] += y[i]
    return out[N:-N] / 1.5


def band(x, lo=20, hi=16000):
    return shaped(x, lambda t, f: 1 / (1 + (lo / f) ** 4) / (1 + (f / hi) ** 4))


def wind(d, a, b, wide=0.5, bend=1.0):
    """Noise that sweeps from `a` Hz to `b`."""
    return shaped(rng.standard_normal(round(d * SR)), lambda t, f: np.exp(-((np.log(f) - (np.log(a) + (np.log(b) - np.log(a)) * t ** bend)) / wide) ** 2)) * 1.6


def fall(d, k=5.0):
    t = time(d)
    return np.exp(-k * t / d) * np.minimum(1, t / 0.002)


def swell(d, k=2.2):
    t = time(d) / d
    return t ** k * np.minimum(1, (1 - t) * d / 0.02)


def sub(d, a=90, b=32, k=4.0):
    """The weight under a blow (with enough above it that it's felt where it can't be heard)."""
    t = time(d)
    p = 2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t * 14)) / SR
    return (np.tanh(1.8 * np.sin(p)) + np.exp(-9 * t) * (0.5 * np.sin(2 * p) + 0.45 * np.sin(4 * p) + 0.3 * np.sin(6 * p))) * fall(d, k)


def boom(d, dark=1800, k=5.0):
    """A blast: everything at once, the top of it gone first."""
    return shaped(rng.standard_normal(round(d * SR)), lambda t, f: 1 / (1 + (f / (90 + dark * np.exp(-6 * t))) ** 2)) * fall(d, k) * 1.3


def crack(d=0.12, lo=1800):
    return band(rng.standard_normal(round(d * SR)), lo) * fall(d, 7)


def bell(hz, d=3.0, bright=1.0, odd=0.0):
    t = time(d)
    out = np.zeros_like(t)
    for m, a, k in ((0.5, 0.5, 2.5), (1, 1, 3), (1.19 + odd, 0.5, 4), (1.5, 0.4, 5), (2, 0.55, 5.5), (2.74, 0.4 * bright, 7), (3.76, 0.3 * bright, 9), (5.4, 0.2 * bright, 13)):
        if hz * m < SR * 0.45:
            out += a * np.sin(2 * np.pi * hz * m * t + m) * np.exp(-k * t / d)
    return out * np.minimum(1, t / 0.002) * 0.45


def chord(notes, d, bright=(400, 2500), voices=5, up=0.0, trem=0.0):
    """Many voices on `notes` (Hz), opening from one brightness to another; `up`: how far they climb (octaves)."""
    t = time(d)
    out = np.zeros_like(t)
    for hz in notes:
        for _ in range(voices):
            f = hz * 2 ** (up * (t / d) ** 1.6) * (1 + rng.normal(0, 0.004)) * (1 + 0.003 * np.sin(2 * np.pi * rng.uniform(3.5, 6) * t + rng.uniform(0, 6)))
            out += 2 * ((np.cumsum(f) / SR + rng.random()) % 1) - 1
    out /= len(notes) * voices ** 0.6
    if trem:
        out *= 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * np.cumsum(trem * (0.5 + 1.5 * (t / d) ** 2)) / SR))
    return shaped(out, lambda s, f: 1 / (1 + (f / (bright[0] * (bright[1] / bright[0]) ** s)) ** 3))


def choir(notes, d, up=0.0):
    """Voices singing 'ah'."""
    x = chord(notes, d, (6000, 6000), 6, up)
    return shaped(x, lambda t, f: sum(a * np.exp(-((f - c) / w) ** 2) for c, w, a in ((650, 170, 1), (1080, 160, 0.6), (2650, 350, 0.18), (3300, 400, 0.1))) + 0.12 / (1 + (f / 300) ** 2)) * 2


def sparks(d, n=40, lo=2500, early=1.0):
    """Electricity: crackles, most of them early (or, under 1, late)."""
    out = np.zeros(round(d * SR))
    for _ in range(n):
        at = int(rng.random() ** (1 + early) * d * SR * 0.95) if early >= 0 else int((1 - rng.random() ** 2) * d * SR * 0.95)
        c = crack(rng.uniform(0.01, 0.06), lo) * rng.uniform(0.3, 1)
        m = min(len(c), len(out) - at)
        out[at:at + m] += c[:m]
    return out


def hum(d, hz=55, up=0.0):
    t = time(d)
    f = np.cumsum(hz * 2 ** (up * t / d)) / SR
    return band(np.sign(np.sin(2 * np.pi * f)) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) + 0.4 * (2 * ((f * 3.01) % 1) - 1), 60, 2600) * 0.6


def glints(d, notes, n=18, late=False):
    """Small bright notes, scattered."""
    out = np.zeros(round(d * SR) + SR)
    for _ in range(n):
        u = rng.random() ** 1.6
        at = int((1 - u if late else u) * d * 0.95 * SR)
        b = bell(notes[rng.integers(len(notes))] * 2 ** rng.integers(0, 2), 0.7, 0.5) * rng.uniform(0.25, 1)
        out[at:at + len(b)] += b[: len(out) - at]
    return out[: round(d * SR)]


def beats(name, at, pitch=1.0, vol=None):
    """One recording, over and over, at each of `at`."""
    x = rec(name, pitch)
    out = np.zeros(int(max(at) * SR) + len(x) + 1)
    for i, t in enumerate(at):
        out[int(t * SR): int(t * SR) + len(x)] += x * (vol[i] if vol else 1)
    return out


def run(n, d, tight=2.0):
    """`n` moments over `d` seconds, nearer and nearer together."""
    return [d * (1 - (1 - i / n) ** tight) for i in range(n)]


def hall(x, size=2.0, wet=0.35, dark=3500):
    """Somewhere big."""
    n = int(size * SR)
    r = np.random.default_rng(7).standard_normal(n) * np.exp(-6.5 * np.arange(n) / n)
    r = shaped(r, lambda t, f: 1 / (1 + (f / (dark * np.exp(-1.5 * t))) ** 2) / (1 + (120 / f) ** 2))
    L = len(x) + n
    m = 1 << int(np.ceil(np.log2(L)))
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(r / np.sqrt((r ** 2).sum()), m), m)[:L]
    return np.pad(x, (0, n)) + y * wet


def mix(*layers):
    """(sound, how loud[, when]), all together."""
    layers = [(*q, 0.0)[:3] for q in layers]
    out = np.zeros(max(int(a * SR) + len(x) for x, _, a in layers))
    for x, v, a in layers:
        p = np.abs(x).max() + 1e-9
        out[int(a * SR): int(a * SR) + len(x)] += x / p * v
    return out


def hz(n):
    """A note by its number (0: the A at 55 Hz)."""
    return 55 * 2 ** (n / 12)


def notes(root, *steps):
    return [hz(root + s) for s in steps]


MINOR, MAJOR, OPEN, DREAD = (0, 7, 12, 15, 19), (0, 7, 12, 16, 19), (0, 7, 12, 19, 24), (0, 6, 12, 13, 18)

BANG, BIG, FAR, ROCKS = 'explosion1_0', 'Chunky_Explosion', 'NenadSimic_-_Muffled_Distant_Explosion', 'cave_in_-_starninjas_0'
THUNDER, SKY, CHOIR = 'sfx100v2_thunder_01', 'rain-thunder', 'zodik_-_deep_choir'
