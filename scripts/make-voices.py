"""The great moves' own sounds (assets/audio/voices): for each, a rise that swells for the last seconds before its blow, then
breaks off; and the blow. (When each is played is in src/audio/voices.ts.) And what a blast sounds like, by element. All of
them are layers: recordings (CC0: see assets/audio/CREDITS.md) over tones made here.

    python3 scripts/make-voices.py <folder of the recordings> [move ...]"""
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

import soundkit
from soundkit import (BANG, BIG, CHOIR, DREAD, FAR, MAJOR, MINOR, OPEN, ROCKS, SKY, SR, THUNDER, band, beats, bell, boom, chord, choir, crack, fall, glints, hall, hum, hz, mix, notes, rec, run,
                      sparks, sub, swell, wind)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio', 'voices')


def up(x, k=2.2):
    """Swelling all the way to where it breaks off."""
    s = swell(len(x) / SR, k)
    return x[: len(s)] * s


def lay(x, d):
    """No longer than `d`, and in at the start of it."""
    return np.pad(x, (0, max(0, round(d * SR) - len(x))))[: round(d * SR)]


def last(x, d):
    """Ending at `d`."""
    x = x[-round(d * SR):]
    return np.pad(x, (round(d * SR) - len(x), 0))


def flutter(x, f0, f1, k=0.75):
    """Beating as something turning does, from so many times a second to so many."""
    f = np.linspace(f0, f1, len(x))
    return x * (1 - k * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)))


GLASS, SHARDS, ICE = 'bfh1_glass_breaking_03', 'bfh1_glass_falling_02', 'freeze'
SPLASH, WAVES, BUBBLES = 'splash_07', 'loop_water_02', 'loop_bubbles_1'
FLAME, FLARE = 'spell_fire_03', 'spell_fire_04'
ROAR, GROWL, DEEP = 'roar_05', 'monster_20', 'monster_04'
BLADE, CLANG, PLATE = 'metal_08', 'bfh1_metal_hit_05', 'metal_slam_01'
CHAIN, GONG, TOLL = 'chain_03', 'gong_01', 'bell_03'
TIMBER, CRACKS = 'bfh1_breaking_01', 'bfh1_rock_breaking_01'

# ------------------------------------------------------------------ a blast, by element

BLASTS = {
    'fire': lambda: mix((rec(BANG, 0.8), 0.8), (boom(1.8, 2600), 0.7), (sub(0.9, 100, 38), 0.8), (rec(FLAME, 0.8, 0.3), 0.45)),
    'frost': lambda: mix((rec(GLASS, 0.7), 0.8), (rec(SHARDS, 0.8), 0.5, 0.05), (boom(1.1, 3800), 0.5), (sub(0.7, 110, 45), 0.7), (bell(hz(43), 1.2), 0.25)),
    'storm': lambda: mix((rec(THUNDER, 1.25, 0.75), 0.9), (crack(0.2, 2200), 0.8), (sparks(0.9, 40), 0.4), (sub(0.7, 120, 44), 0.7)),
    'shadow': lambda: mix((rec(BIG, 0.55, 0.04), 0.7), (sub(1.4, 75, 28, 3), 1), (choir(notes(0, 0, 1, 6), 1.2) * fall(1.2, 3), 0.35), (rec(GROWL, 0.5), 0.35)),
    'light': lambda: mix((boom(1.2, 5000), 0.5), (sub(0.7, 110, 55), 0.6), (bell(hz(36), 1.8), 0.5), (bell(hz(43), 1.6), 0.35, 0.03), (glints(1.4, notes(48, 0, 4, 7), 14), 0.4)),
    'earth': lambda: mix((rec(CRACKS, 0.6), 0.8), (rec(ROCKS, 1.0, 1.9), 0.6, 0.05), (sub(1.1, 80, 34), 1), (rec('slam_02', 0.6), 0.7)),
    'wind': lambda: mix((wind(0.9, 3500, 300, 0.7) * fall(0.9, 3), 0.9), (boom(0.9, 3000), 0.5), (sub(0.6, 110, 50), 0.6), (rec('sfx100v2_air_01', 1.3), 0.4)),
    'arcane': lambda: mix((boom(1.2, 3200), 0.6), (sub(0.9, 130, 42), 0.8), (chord(notes(24, 0, 7, 12), 1.3, (5000, 300)) * fall(1.3, 4), 0.4), (rec('spell_01', 0.7), 0.5)),
}

# ------------------------------------------------------------------ the everyday ones that used to be all bass, which a phone's speaker can't play

EVERYDAY = {
    'slam': (1.5, lambda: mix((rec('slam_02', 0.6), 0.9), (rec('bfh1_hit_02', 0.6), 0.8), (rec(ROCKS, 1.2, 1.9, 0.9), 0.4, 0.04), (sub(1.0, 100, 38), 0.8))),
    'boom': (1.6, lambda: mix((rec(BANG, 0.7), 0.8), (boom(1.5, 1500), 0.7), (rec(FAR, 0.9), 0.5), (sub(1.1, 90, 36), 0.7))),
    'rumble': (2.6, lambda: mix((rec(ROCKS, 0.75, 0.3, 2.6) * swell(2.6, 0.5) * fall(2.6, 1.5), 0.8), (boom(2.6, 500, 2), 0.6), (rec(SKY, 0.7, 25, 2.6) * fall(2.6, 2), 0.5))),
    'finisher': (2.4, lambda: mix((rec(BANG, 0.6), 0.9), (rec('bfh1_hit_02', 0.5), 0.8), (sub(1.8, 120, 32), 0.9), (chord(notes(12, *OPEN), 2.2, (5000, 250)) * fall(2.2, 3), 0.4))),
    'thunder': (3.0, lambda: mix((rec(THUNDER, 0.95, 0.8), 1), (crack(0.18, 1800), 0.5), (rec(SKY, 0.9, 22.4, 2.8) * fall(2.8, 2.5), 0.5), (sub(1.0, 90, 40), 0.4))),
    'clang_big': (1.7, lambda: mix((rec(PLATE, 0.6), 0.8), (rec(BLADE, 0.7), 0.7), (rec(CLANG, 0.6), 0.8), (bell(hz(26), 1.6, 1.4, 0.05), 0.35))),
    'chain': (1.0, lambda: mix((rec(CHAIN, 0.9), 1), (rec(CHAIN, 1.3), 0.4, 0.12), (sub(0.4, 120, 60), 0.3))),
    'ringthrow': (0.8, lambda: mix((flutter(wind(0.7, 900, 3600, 0.5) * fall(0.7, 2.2), 26, 13), 1), (rec('sfx100v2_air_01', 1.1), 0.5), (sub(0.3, 130, 70), 0.3))),
    'ringcatch': (0.6, lambda: mix((rec('bfh1_hit_02', 1.5), 0.8), (rec(TIMBER, 1.7, 0, 0.12) * fall(0.12, 2), 0.6), (bell(hz(28), 0.4, 1.3) * fall(0.4, 3), 0.35), (sub(0.22, 170, 90), 0.5))),
    'rootcreak': (1.1, lambda: mix((flutter(rec(TIMBER, 0.55, 0, 1.0) * fall(1.0, 1.6), 17, 11, 0.5), 1), (rec(ROCKS, 1.3, 1.9, 0.6), 0.35), (sub(0.5, 100, 48), 0.6))),
    'drum': (1.3, lambda: mix((rec('bfh1_hit_02', 0.55), 1), (sub(0.9, 110, 46), 0.9), (rec('slam_02', 0.6), 0.4))),
    'dive': (1.3, lambda: mix((wind(1.2, 500, 3200, 0.5) * swell(1.2, 1.2), 0.9), (rec('sfx100v2_air_02', 0.9), 0.4), (chord(notes(12, 0, 7), 1.2, (300, 2500), up=0.5) * swell(1.2), 0.3))),
    # (In the water Tidewyrm leaves: a leg through it, three ways; and somebody coming down in it.)
    'wade1': (0.45, lambda: mix((rec('splash_10', 0.85), 1), (rec('splash_09', 0.6) * 0.5, 0.5, 0.05))),
    'wade2': (0.45, lambda: mix((rec('splash_09', 0.8), 1), (rec('splash_10', 0.65) * 0.5, 0.5, 0.04))),
    'wade3': (0.5, lambda: mix((rec('splash_15', 0.95), 0.9), (rec('splash_10', 1.1), 0.4))),
    'splash': (1.2, lambda: mix((rec('splash_04', 0.85), 1), (rec('splash_02', 0.7), 0.6, 0.03), (sub(0.35, 120, 55), 0.5))),
    # (The judge of Scales of Truth, stopping dead over the ground: one blow, everything in it at once, and a bell left ringing.)
    'arrive': (2.8, lambda: mix((rec('bfh1_hit_02', 0.5), 1), (sub(1.6, 105, 30, 3.5), 1), (boom(2.0, 900, 3.5), 0.7), (bell(hz(14), 2.8, 0.8, 0.03) * fall(2.8, 1.6), 0.5), (bell(hz(21), 2.4, 0.6) * fall(2.4, 2), 0.22), (choir(notes(14, 0, 7, 12), 2.8) * fall(2.8, 2), 0.3))),
    # (And its wings, opening: a great deal of air, and light. No blow in it, or it'd have come down twice.)
    'unfurl': (2.4, lambda: mix((wind(1.5, 350, 2600, 0.8) * swell(1.5, 0.35) * fall(1.5, 2.2), 1), (flutter(wind(1.6, 1800, 500, 0.5) * fall(1.6, 2.6), 11, 4, 0.7), 0.7, 0.12), (chord(notes(26, 0, 7, 12, 16), 2.3, (900, 5200), up=0.15) * fall(2.3, 1.6), 0.4, 0.05), (glints(2.0, notes(50, 0, 4, 7), 16), 0.28, 0.15))),
    'charge': (1.2, lambda: mix((chord(notes(12, 0, 7, 12), 1.15, (400, 6000), up=0.6) * swell(1.15, 1.5), 0.8), (wind(1.15, 400, 4500, 0.4) * swell(1.15, 1.4), 0.6))),
}

# ------------------------------------------------------------------ the moves: how long it rises, the rise, the blow, how big a place

VOICES = {
    # Fire.
    'sunfall': (1.5, lambda d: mix((up(chord(notes(12, *MAJOR), d, (300, 6000), up=0.5)), 0.7), (up(lay(rec(FLAME, 0.7), d)), 0.6)),
                lambda: mix((rec(BIG, 0.8), 0.9), (sub(1.8, 95, 32), 1), (rec(FLARE, 0.55, 0.3), 0.6), (chord(notes(12, *MAJOR), 2.6, (6000, 300)) * fall(2.6, 3.5), 0.45)), 2.2),
    'blazetale': (2.6, lambda d: mix((glints(d, notes(36, 0, 4, 7, 11), 26, True), 0.5), (up(lay(rec(FLAME, 0.5), d)), 0.6), (up(choir(notes(12, *MAJOR), d, 0.3)), 0.6)),
                  lambda: mix((rec(BANG, 0.6), 0.9), (sub(1.6, 90, 34), 0.9), (bell(hz(24), 3.5), 0.5), (bell(hz(31), 3), 0.35, 0.08), (rec(FLARE, 0.6), 0.6), (rec('book_04', 0.6), 0.4)), 2.4),
    'barrage': (1.0, lambda d: mix((beats('slam_02', run(9, d), 0.8, [0.3 + 0.08 * i for i in range(9)]), 0.8), (up(wind(d, 200, 2500)), 0.6)),
                lambda: mix((rec('slam_02', 0.45), 1), (rec(BANG, 0.75), 0.8), (sub(1.6, 110, 30), 1), (rec(CRACKS, 0.6), 0.6), (rec(ROCKS, 0.9, 1.9), 0.4, 0.15)), 1.8),
    'pyrebeast': (3.0, lambda d: mix((up(lay(rec(FLAME, 0.4), d)), 0.6), (last(rec(ROAR, 0.35), d), 0.7), (up(chord(notes(0, *MINOR), d, (150, 3500), up=0.4)), 0.7)),
                  lambda: mix((rec(BIG, 0.6), 1), (rec(BANG, 0.45), 0.7), (sub(2.6, 85, 27, 3), 1), (rec(ROAR, 0.45), 0.55, 0.1), (rec(FLARE, 0.4, 0.3), 0.6), (choir(notes(12, *MINOR), 3.5) * fall(3.5, 3), 0.4)), 3),
    # The arcane.
    'beginnersluck': (1.8, lambda d: mix((glints(d, notes(36, 0, 2, 4, 7, 9), 30, True), 0.8), (up(chord(notes(24, 0, 4, 7), d, (500, 5000), up=1)), 0.5)),
                      lambda: mix((rec('fw_04', 0.9, 0.3), 0.9), (rec(BANG, 0.9), 0.7), (sub(1.1, 130, 45), 0.8), (glints(2.6, notes(36, 0, 4, 7, 12), 34), 0.7), (bell(hz(36), 2.5), 0.5)), 1.8),
    'elderwood': (2.6, lambda d: mix((beats(TIMBER, run(6, d, 1.5), 0.55, [0.3, 0.4, 0.5, 0.65, 0.8, 1]), 0.7), (up(lay(rec('Earth_Element_Magic_Spell_0', 0.6), d)), 0.6), (up(chord(notes(0, *OPEN), d, (150, 1800))), 0.6)),
                  lambda: mix((rec(TIMBER, 0.4), 0.9), (rec('bfh1_falling_04', 0.6), 0.5, 0.1), (sub(2, 80, 32), 1), (rec(ROCKS, 0.9, 1.8), 0.5), (chord(notes(12, *OPEN), 3, (2500, 250)) * fall(3, 3), 0.45)), 2.2),
    'fullstop': (2.4, lambda d: mix((beats('switch_02', run(16, d, 2.4), 1.0), 0.5), (up(wind(d, 6000, 400), 3), 0.7)),
                 lambda: mix((sub(2.6, 60, 26, 2.6), 1), (rec('bfh1_hit_02', 0.5), 1), (rec(FAR, 0.8), 0.9), (bell(hz(0), 4, 0.4), 0.35)), 3.2),
    'unwritten': (2.8, lambda d: mix((up(chord(notes(12, *DREAD), d, (300, 5000), up=-0.6, trem=9)), 0.8), (beats('book_03', run(7, d), 1.1), 0.5), (up(lay(rec(CHOIR, 0.8, 50), d)), 0.4)),
                  lambda: mix((rec(BIG, 0.5, back=True, long=0.7), 0.6), (sub(2.6, 120, 25, 3), 1, 0.65), (rec(FAR, 0.6), 1, 0.65), (rec('book_01', 0.4), 0.5, 0.65), (choir(notes(0, *DREAD), 3) * fall(3, 3), 0.5, 0.65)), 2.8),
    'severance': (1.5, lambda d: mix((up(chord(notes(24, 0, 7), d, (600, 9000), up=0.6)), 0.7), (up(rec(BLADE, 0.25, back=True)[-round(d * SR):]), 0.6)),
                  lambda: mix((rec(BLADE, 0.6), 0.8), (wind(0.5, 9000, 700, 0.6) * fall(0.5, 3), 0.8), (sub(1.4, 140, 36), 0.9), (boom(1.6, 4200), 0.6), (bell(hz(31), 2.6), 0.35)), 2),
    'ninekings': (3.2, lambda d: mix((beats(GONG, [d * i / 9 for i in range(9)], 0.5, [0.25 + 0.08 * i for i in range(9)]), 0.7), (up(choir(notes(0, *MINOR), d, 0.17), 1.4), 0.8), (up(chord(notes(-12, 0, 7, 12), d, (120, 2500)), 1.5), 0.6)),
                  lambda: mix((rec(PLATE, 0.35), 0.9), (rec(BIG, 0.5), 0.9), (rec(BLADE, 0.4), 0.6), (sub(3, 80, 25, 2.6), 1), (choir(notes(0, *MINOR), 4.5) * fall(4.5, 2.4), 0.6), (rec(GONG, 0.35), 0.7)), 3.4),
    'fetters': (2.4, lambda d: mix((beats(CHAIN, run(9, d), 0.8, [0.4 + 0.07 * i for i in range(9)]), 0.8), (up(choir(notes(24, 0, 7, 12), d, 0.17)), 0.6)),
                lambda: mix((beats(CHAIN, [0, 0.05, 0.13, 0.24], 0.55), 0.7), (rec('metal_07', 0.5), 0.6), (sub(1.8, 95, 34), 1), (rec(BANG, 0.6), 0.7), (choir(notes(24, *OPEN), 3) * fall(3, 3), 0.45), (rec(TOLL, 0.6), 0.4)), 2.6),
    'starbreaker': (2.0, lambda d: mix((up(hum(d, 65, 2.0)), 0.7), (up(chord(notes(12, 0, 7, 12), d, (300, 9000), up=1.2, trem=14)), 0.6)),
                    lambda: mix((rec('cannon_01', 0.5), 0.9), (rec(BIG, 0.7), 0.8), (sub(2.2, 160, 28), 1), (chord(notes(24, *OPEN), 2.6, (9000, 200), up=-1) * fall(2.6, 3), 0.5), (glints(2.4, notes(48, 0, 7), 16), 0.25)), 2.6),
    'hundredpalms': (2.0, lambda d: mix((beats('swish-9', run(30, d, 1.8), 0.7), 0.7), (beats('bfh1_hit_08', run(22, d, 1.8), 0.9), 0.5), (up(chord(notes(12, 0, 7, 12), d, (300, 4000), up=0.4)), 0.5)),
                     lambda: mix((rec('bfh1_hit_02', 0.6), 1), (wind(0.9, 2500, 150, 0.8) * fall(0.9, 3), 0.8), (sub(2, 120, 32), 1), (rec(GONG, 0.45), 0.6), (rec(BANG, 0.6), 0.6)), 2.4),
    # Storms.
    'verdict': (1.5, lambda d: mix((up(sparks(d, 60, 2500, -1)), 0.7), (up(hum(d, 60, 1.2)), 0.6), (up(lay(rec(SKY, 0.8, 18), d)), 0.6)),
                lambda: mix((rec(THUNDER, 0.8, 0.8), 1), (crack(0.35, 1500), 0.9), (rec(SKY, 0.8, 22.3, 4), 0.8), (sub(1.8, 110, 30), 0.9), (rec(GONG, 0.5), 0.35)), 2.8),
    'wordunbound': (2.6, lambda d: mix((up(choir(notes(5, *DREAD), d, 0.5)), 0.8), (up(sparks(d, 50, 3000, -1)), 0.5), (beats('book_04', run(5, d), 0.9), 0.35)),
                    lambda: mix((choir(notes(17, *OPEN), 3.2) * fall(3.2, 2.6), 0.8), (rec(THUNDER, 0.7, 0.8), 0.9), (sub(2, 130, 32), 0.9), (crack(0.25), 0.6)), 3),
    'heavenfall': (1.0, lambda d: mix((up(wind(d, 6000, 500, 0.4), 1.6), 0.9), (up(sparks(d, 30, 3000, -1)), 0.5)),
                   lambda: mix((rec(BLADE, 0.5), 0.6), (rec(THUNDER, 0.9, 0.8), 0.9), (rec(CRACKS, 0.5), 0.7), (sub(1.9, 120, 30), 1), (rec(ROCKS, 0.9, 1.8), 0.4, 0.15)), 2.2),
    'stormdrake': (3.2, lambda d: mix((last(rec(GROWL, 0.4), d), 0.7), (up(rec(SKY, 0.7, 17.5, d)[:round(d * SR)]), 0.7), (up(chord(notes(3, *MINOR), d, (150, 4500), up=0.4)), 0.6), (up(sparks(d, 60, 2500, -1)), 0.4)),
                   lambda: mix((rec(SKY, 0.7, 22.3, 5), 1), (rec(THUNDER, 0.6, 0.8), 0.9), (crack(0.4, 1200), 0.8), (rec(ROAR, 0.5), 0.6, 0.12), (sub(2.8, 90, 26, 3), 1)), 3.4),
    'abyssorbs': (2.8, lambda d: mix((up(hum(d, 41, 1.0)), 0.6), (up(chord(notes(-2, *DREAD), d, (120, 3000), up=0.5, trem=6)), 0.8), (up(lay(rec('sfx100v2_loop_ambient_02', 0.7), d)), 0.4)),
                  lambda: mix((rec(FAR, 0.55), 1), (sub(3, 140, 24, 2.6), 1), (sparks(2, 60), 0.5), (chord(notes(-2, *DREAD), 3, (4000, 120), up=-0.8) * fall(3, 2.6), 0.6), (rec(BIG, 0.6), 0.6)), 3),
    'thunderfang': (2.6, lambda d: mix((last(rec(ROAR, 0.55), d), 0.6), (last(rec(GROWL, 0.55), d - 0.4), 0.6), (up(sparks(d, 80, 2200, -1)), 0.6), (up(hum(d, 73, 1.0)), 0.4)),
                    lambda: mix((rec(THUNDER, 1.0, 0.8), 0.9), (rec(THUNDER, 0.75, 0.8), 0.9, 0.14), (crack(0.2), 0.7), (rec(ROAR, 0.7), 0.5, 0.1), (sub(1.9, 110, 32), 0.9)), 2.6),
    # Ice and water.
    'zero': (1.5, lambda d: mix((up(lay(rec(ICE, 0.8), d)), 0.8), (up(chord(notes(36, 0, 7, 14), d, (1500, 9000), up=0.3)), 0.5)),
             lambda: mix((rec(GLASS, 0.5), 1), (rec('bfh1_glass_breaking_04', 0.6), 0.6, 0.05), (rec(SHARDS, 0.6), 0.6, 0.2), (sub(1.7, 100, 34), 0.9), (bell(hz(36), 3), 0.4), (bell(hz(43.3), 2.6), 0.3)), 2.6),
    'ironremembers': (3.0, lambda d: mix((beats(CHAIN, run(8, d, 1.6), 0.8, [0.3 + 0.08 * i for i in range(8)]), 0.7), (up(chord(notes(0, *MINOR), d, (120, 2600), up=0.3)), 0.7), (up(wind(d, 200, 3200, 0.4)), 0.6), (last(rec(FAR, 0.5), d), 0.4)),
                      lambda: mix((rec(PLATE, 0.32), 1), (rec(BANG, 0.42), 0.9), (rec('slam_02', 0.4), 1), (rec(ROCKS, 0.7, 1.9), 0.6, 0.12), (sub(3.2, 78, 23, 2.4), 1), (bell(hz(7), 5, 1.2), 0.6), (rec(CLANG, 0.5), 0.6, 0.25), (rec(BLADE, 0.6), 0.45, 0.55), (rec(CLANG, 0.75), 0.4, 0.9)), 3.4),
    'winterkeeps': (3.0, lambda d: mix((up(choir(notes(0, 0, 7, 12), d, 0.4), 1.4), 0.8), (up(lay(rec(ICE, 0.6), d)), 0.6), (up(wind(d, 300, 3600, 0.4)), 0.5), (beats('slam_02', [0.0, 0.8, 1.6, 2.4], 0.4), 0.6)),
                    lambda: mix((rec(GLASS, 0.36), 1), (rec(FAR, 0.45), 0.9), (rec('bfh1_glass_breaking_04', 0.45), 0.8, 0.06), (rec(SHARDS, 0.5), 0.7, 0.2), (sub(3.2, 80, 23, 2.4), 1), (bell(hz(12), 5), 0.6), (choir(notes(0, 0, 7, 12), 4.4) * fall(4.4, 2.3), 0.6)), 3.8),
    'manyroots': (2.6, lambda d: mix((up(flutter(lay(rec(TIMBER, 0.42), d), 9, 24, 0.55), 1.5), 0.9), (beats(TIMBER, run(6, d, 1.5), 0.6, [0.3, 0.4, 0.5, 0.65, 0.8, 1]), 0.7), (up(wind(d, 180, 2600, 0.45)), 0.7), (up(chord(notes(-5, *OPEN), d, (120, 2400), up=-0.3)), 0.5)),
                  lambda: mix((rec(TIMBER, 0.34), 1), (rec('bfh1_falling_04', 0.5), 0.7, 0.08), (rec(FAR, 0.5), 0.9), (rec('slam_02', 0.4), 1), (sub(3.2, 76, 23, 2.4), 1), (rec(CRACKS, 0.55), 0.6, 0.1), (wind(2.6, 4200, 500, 0.6) * fall(2.6, 1.8), 0.5, 0.15), (chord(notes(7, *OPEN), 4, (3000, 200)) * fall(4, 2.4), 0.35)), 3.4),
    'moonread': (2.8, lambda d: mix((glints(d, notes(36, 0, 3, 7, 10), 18, True), 0.6), (up(choir(notes(24, *MINOR), d)), 0.7), (up(wind(d, 400, 3000, 0.35)), 0.4)),
                 lambda: mix((bell(hz(24), 4.5), 0.8), (bell(hz(39), 3.5), 0.4, 0.06), (rec(GLASS, 0.55), 0.6), (sub(2.2, 80, 34), 0.9), (choir(notes(24, *MINOR), 3.8) * fall(3.8, 2.6), 0.5)), 3.2),
    'stormfang': (1.6, lambda d: mix((beats('blade_03', run(12, d), 0.8), 0.6), (up(lay(rec(ICE, 0.9), d)), 0.6), (up(sparks(d, 40, 3000, -1)), 0.5)),
                  lambda: mix((rec(GLASS, 0.6), 0.9), (rec(THUNDER, 1.1, 0.8), 0.8), (rec('blade_01', 0.5), 0.6), (rec('metal_02', 0.5), 0.4), (sub(1.5, 130, 36), 0.9), (rec(SHARDS, 0.7), 0.5, 0.18)), 2.2),
    'tidewyrm': (2.6, lambda d: mix((up(lay(rec(WAVES, 0.5), d)), 0.8), (last(rec(DEEP, 0.55), d), 0.7), (up(chord(notes(0, *MINOR), d, (120, 2200), up=0.3)), 0.6)),
                 lambda: mix((rec(SPLASH, 0.4), 1), (rec('splash_04', 0.35), 0.8), (boom(2.6, 2600, 3.5), 0.8), (sub(2.6, 85, 27, 3), 1), (rec(ROAR, 0.4), 0.45, 0.1), (rec(WAVES, 0.6, 1, 3) * fall(3, 2.5), 0.5, 0.2)), 3),
    # Earth.
    'colossus': (3.0, lambda d: mix((up(lay(rec(ROCKS, 0.8), d)), 0.6), (beats('slam_02', [0.1, 1.0, 1.9, 2.6], 0.4), 0.7), (up(choir(notes(-12, 0, 7, 12), d, 0.2)), 0.8)),
                 lambda: mix((rec(BIG, 0.42), 1), (rec(ROCKS, 0.6, 1.8), 0.7, 0.05), (rec(CRACKS, 0.4), 0.8), (sub(3.2, 70, 23, 2.4), 1), (rec('slam_02', 0.35), 0.9), (choir(notes(-12, 0, 7, 12, 19), 4) * fall(4, 2.6), 0.4)), 3.4),
    'mountainfall': (0.95, lambda d: mix((up(wind(d, 3000, 180, 0.5), 1.4), 1), (up(chord(notes(-7, 0, 7), d, (200, 2500), up=-0.4)), 0.5)),
                     lambda: mix((rec(CRACKS, 0.45), 1), (rec(ROCKS, 0.75, 1.8), 0.8, 0.05), (rec(PLATE, 0.45), 0.7), (sub(2.3, 85, 26), 1), (rec(BANG, 0.5), 0.6)), 2.4),
    # (Light, stacking up; and the ten thuds the ground goes down in.)
    'mindthestep': (2.2, lambda d: mix((up(chord(notes(12, *MAJOR), d, (300, 7000), up=0.5)), 0.8), (up(wind(d, 400, 6500, 0.5), 1.8), 0.8), (glints(d, notes(43, 0, 4, 7, 9), 34, True), 0.5), (up(choir(notes(12, 0, 7, 12), d, 0.15)), 0.4)),
                    lambda: mix((rec(PLATE, 0.45), 0.7), (rec(BIG, 0.55), 0.9), (beats('slam_02', [0.02 + 0.0906 * i for i in range(10)], 0.6, [0.9 - 0.05 * i for i in range(10)]), 0.9), (sub(2.6, 90, 27, 2.6), 1), (rec(ROCKS, 0.8, 1.8), 0.5, 0.1), (bell(hz(31), 3.2), 0.4), (glints(2.6, notes(43, 0, 4, 7), 26), 0.3)), 2.8),
    'earthdrum': (0.85, lambda d: mix((beats('bfh1_hit_02', run(10, d, 1.6), 0.8, [0.4 + 0.06 * i for i in range(10)]), 1), (up(chord(notes(0, 0, 7), d, (200, 1800))), 0.4)),
                  lambda: mix((rec('bfh1_hit_02', 0.4), 1), (sub(2.6, 75, 29, 2.8), 1), (rec('slam_02', 0.4), 0.8), (rec(ROCKS, 0.9, 1.8), 0.5, 0.08), (rec(GONG, 0.4), 0.45)), 2.4),
    'gravemoon': (3.0, lambda d: mix((up(chord(notes(-12, *DREAD), d, (90, 2600), up=0.4)), 0.8), (up(lay(rec(ROCKS, 0.7), d)), 0.5), (up(wind(d, 150, 1800, 0.5)), 0.5), (up(lay(rec(CHOIR, 0.7, 52), d)), 0.5)),
                  lambda: mix((rec(FAR, 0.45), 1), (rec(BIG, 0.38), 1), (rec(ROCKS, 0.55, 1.7), 0.7, 0.1), (sub(3.6, 75, 22, 2.2), 1), (rec(THUNDER, 0.6, 0.8), 0.6)), 3.8),
    # The dark.
    'bloodeclipse': (0.55, lambda d: mix((up(chord(notes(-2, *DREAD), d, (300, 6000), up=0.6), 1.4), 0.9), (up(sparks(d, 14, 2500, -1), 1.2), 0.4)),
                     lambda: mix((rec(BLADE, 0.4), 0.7), (rec(BIG, 0.6), 0.9), (sub(2.8, 100, 25, 3), 1), (choir(notes(-2, *DREAD), 4) * fall(4, 2.6), 0.6), (wind(0.6, 7000, 300, 0.6) * fall(0.6, 3), 0.6)), 3.2),
    'afraidofthedark': (2.8, lambda d: mix((up(choir(notes(-5, *DREAD), d, 0.12), 1.6), 0.8), (up(chord(notes(-17, *DREAD), d, (90, 1800), up=0.3)), 0.7), (up(rec(DEEP, 0.55, 0, d, True)), 0.4), (up(wind(d, 200, 2600, 0.5)), 0.5)),
                        lambda: mix((rec(BIG, 0.42), 1), (rec(BLADE, 0.32), 0.7), (sub(3.2, 85, 23, 2.4), 1), (rec(FAR, 0.5), 0.7), (choir(notes(-5, *DREAD), 4) * fall(4, 2.4), 0.55), (rec(ROCKS, 0.8, 1.8), 0.4, 0.08)), 3.4),
    'ninefold': (1.8, lambda d: mix((beats('item_wood_01', [d * i / 9 for i in range(9)], 0.7, [0.4 + 0.07 * i for i in range(9)]), 0.8), (up(choir(notes(5, 0, 1, 7), d, 0.2)), 0.7)),
                 lambda: mix((rec(GONG, 0.4), 0.9), (sub(2.2, 90, 30), 1), (rec(FAR, 0.7), 0.9), (beats('book_01', [0, 0.06, 0.13], 0.8), 0.4), (choir(notes(5, 0, 1, 7), 3) * fall(3, 3), 0.5)), 2.8),
    'harvest': (2.6, lambda d: mix((beats('swish-9', run(8, d), 0.35), 0.8), (up(chord(notes(-4, *MINOR), d, (200, 3500), up=0.25, trem=5)), 0.7), (up(beats('bfh1_hit_02', [i * 0.52 for i in range(5)], 0.9)[: round(d * SR)]), 0.6)),
                lambda: mix((rec('swish-9', 0.22), 0.8), (rec(BLADE, 0.5), 0.8), (sub(2.1, 100, 29), 1), (rec('slime_09', 0.4), 0.5), (rec(BIG, 0.65), 0.7), (chord(notes(-4, *MINOR), 3, (4500, 150)) * fall(3, 3), 0.45)), 2.6),
    'curtaincall': (2.4, lambda d: mix((beats('spring_04', run(9, d), 1.2, [0.4 + 0.06 * i for i in range(9)]), 0.5), (glints(d, notes(36, 0, 3, 6, 9), 22, True), 0.6), (up(chord(notes(12, 0, 3, 6, 9), d, (300, 5000), up=0.5)), 0.6)),
                    lambda: mix((rec('bfh1_wood_falling_01', 0.5), 0.7), (rec('sfx100v2_wood_hit_01', 0.45), 0.9), (sub(1.8, 90, 32), 1), (chord(notes(12, 0, 3, 6, 9), 2.4, (6000, 200)) * fall(2.4, 3), 0.7), (rec('fw_03', 0.8), 0.4, 0.2)), 2.4),
    'blackpyre': (3.2, lambda d: mix((up(rec(CHOIR, 0.62, 52, d), 1.5), 0.8), (up(chord(notes(-9, *DREAD), d, (100, 3000), up=0.5)), 0.8), (up(lay(rec(FLAME, 0.35), d)), 0.5)),
                  lambda: mix((rec(BIG, 0.4), 1), (rec(FAR, 0.45), 1), (sub(3.6, 80, 21, 2.2), 1), (choir(notes(-9, *DREAD), 4.6) * fall(4.6, 2.2), 0.7), (rec(FLARE, 0.35, 0.3), 0.5, 0.1)), 3.8),
    # (Something breathing, close to; and all of them at once.)
    'nightmother': (1.9, lambda d: mix((up(lay(rec('monster_19', 0.3), d), 1.4), 0.8), (beats('bfh1_hit_02', [i * 0.38 for i in range(5)], 0.42, [0.5 + 0.12 * i for i in range(5)]), 0.9), (up(chord(notes(-14, *DREAD), d, (80, 2200), up=0.4)), 0.8)),
                    lambda: mix((rec(BIG, 0.36), 1), (rec(FAR, 0.4), 1), (sub(4, 85, 19, 2), 1), (rec(ROAR, 0.3), 0.7, 0.05), (choir(notes(-14, *DREAD), 5) * fall(5, 2), 0.7), (rec(FLARE, 0.32, 0.3), 0.5, 0.1)), 4.2),
    # (Two at once: the sea with a storm in it; ice, all that way up; a fire with the wind behind it; eight moons and one; and glass, with
    # all that wind let go through it.)
    'thunderdeep': (1.6, lambda d: mix((up(sparks(d, 90, 2500, -1), 1.4), 0.6), (up(lay(rec(WAVES, 0.42), d)), 0.7), (up(chord(notes(-9, *MINOR), d, (90, 5200), up=0.7)), 0.9)),
                    lambda: mix((rec(THUNDER, 0.62, 0.8), 1), (rec(SPLASH, 0.36), 0.9, 0.04), (rec(BIG, 0.4), 0.9), (sub(3.6, 90, 22, 2.2), 1), (rec(WAVES, 0.7) * 1, 0.4, 0.3), (crack(0.3, 2200), 0.6)), 3.8),
    'wyrmglass': (1.1, lambda d: mix((up(glints(d, notes(41, 0, 3, 7, 10), 34, True)), 0.6), (beats('bfh1_glass_hit_01', run(9, d), 0.5), 0.6), (up(wind(d, 3200, 300, 0.4)), 0.6)),
                  lambda: mix((rec(GLASS, 0.34), 1), (rec(SHARDS, 0.42), 0.8, 0.2), (rec('bfh1_glass_breaking_04', 0.36), 0.8, 0.05), (rec(BIG, 0.42), 0.9), (sub(3.2, 95, 24, 2.4), 1), (glints(3, notes(41, 0, 3, 7), 26), 0.3, 0.3)), 3.8),
    'cinderspire': (1.8, lambda d: mix((up(wind(d, 260, 6500, 0.4), 1.8), 1), (up(lay(rec(FLAME, 0.5), d)), 0.6), (up(chord(notes(2, *MINOR), d, (200, 6500), up=1.0)), 0.8)),
                    lambda: mix((rec(FLARE, 0.34, 0.3), 0.9), (rec(BIG, 0.38), 1), (rec(FAR, 0.45), 0.9), (sub(3.6, 88, 22, 2.2), 1), (last(rec(ROAR, 0.36), 2.4), 0.6), (wind(2.6, 5200, 240, 0.4) * fall(2.6, 2), 0.7)), 3.8),
    'crownofmoons': (1.2, lambda d: mix((up(chord(notes(-5, *MAJOR), d, (90, 8000), 7, 0.6), 1.6), 1), (up(lay(rec(ROCKS, 0.6), d)), 0.5), (up(choir(notes(7, 0, 4, 7, 12), d, 0.2)), 0.6)),
                     lambda: mix((rec(BIG, 0.34), 1), (rec(FAR, 0.38), 1), (rec(ROCKS, 0.55, 1.7), 0.6, 0.1), (sub(4, 78, 20, 2), 1), (choir(notes(-5, 0, 4, 7, 12, 16), 5) * fall(5, 2), 0.8), (bell(hz(26), 4.5), 0.45), (glints(3.4, notes(43, 0, 4, 7, 11), 30), 0.3, 0.2)), 4.2),
    'skyshear': (1.4, lambda d: mix((up(chord(notes(1, 0, 7, 14), d, (250, 7500), up=0.6)), 0.8), (beats('bfh1_glass_hit_01', run(10, d), 0.42), 0.5), (last(rec(DEEP, 0.6), d), 0.4)),
                 lambda: mix((rec(GLASS, 0.3), 1), (rec(BLADE, 0.4), 0.8), (wind(2.2, 7500, 260, 0.6) * fall(2.2, 2.2), 0.9), (rec(BIG, 0.44), 0.9), (sub(3.2, 105, 24, 2.4), 1), (rec(SHARDS, 0.42), 0.6, 0.3), (choir(notes(7, 0, 7, 12), 4) * fall(4, 2.4), 0.5, 0.1)), 3.6),
    'titanfold': (0.9, lambda d: mix((up(wind(d, 4200, 260, 0.5), 1.5), 1), (up(chord(notes(-5, *DREAD), d, (140, 4200), up=0.5)), 0.6), (last(rec(DEEP, 0.55), d), 0.5)),
                  lambda: mix((rec('slam_02', 0.34), 1), (rec(BIG, 0.42), 1), (rec(BANG, 0.36), 0.9), (wind(1.8, 3600, 130, 0.8) * fall(1.8, 2.4), 0.9), (sub(3.4, 92, 22, 2.2), 1), (rec(GONG, 0.32), 0.7), (rec(ROCKS, 0.6, 1.8), 0.5, 0.15), (choir(notes(-5, *DREAD), 4) * fall(4, 2.6), 0.4)), 3.8),
    # (There's next to nothing before it: that's the point of it. A breath in.)
    'quietharvest': (0.4, lambda d: mix((up(wind(d, 1800, 6500, 0.4), 1.6), 0.7), (up(rec(BLADE, 0.35, back=True)[-round(d * SR):], 1.4), 0.5)),
                     lambda: mix((rec(BLADE, 0.3), 1), (rec(PLATE, 0.32), 0.7), (wind(2.4, 7800, 170, 0.7) * fall(2.4, 2.1), 1), (rec(BIG, 0.4), 0.9, 0.05), (sub(3.6, 98, 21, 2.2), 1), (rec(TOLL, 0.3), 0.9), (choir(notes(9, *MINOR), 5) * fall(5, 2.2), 0.7, 0.1)), 4.2),
    'stormcage': (2.8, lambda d: mix((up(sparks(d, 110, 2600, -1), 1.3), 0.7), (up(hum(d, 55, 2.4), 1.6), 0.8), (up(chord(notes(3, 0, 7, 12), d, (200, 8500), up=1.4, trem=22), 1.6), 0.7)),
                  lambda: mix((rec(THUNDER, 0.62, 0.8), 1), (crack(0.4, 1400), 1), (rec(BIG, 0.38), 1), (rec(SKY, 0.7, 22.3, 4), 0.9), (sub(3.6, 108, 22, 2.2), 1), (sparks(2.4, 60, 2400) * fall(2.4, 2), 0.5, 0.1), (rec(GONG, 0.4), 0.4)), 4),
    # (Everything's been stopped: it's only let go of.)
    'longsecond': (0.26, lambda d: mix((up(sparks(d, 160, 3000, -1), 1.2), 0.8), (up(wind(d, 700, 7000, 0.4), 1.4), 0.9)),
                   lambda: mix((rec(CLANG, 0.4), 0.7), (rec(THUNDER, 0.62, 0.8), 1), (crack(0.4, 1500), 1), (rec(BIG, 0.4), 1, 0.03), (rec(TOLL, 0.36), 0.8), (sub(3.5, 104, 22, 2.2), 1), (sparks(2.6, 70, 2600) * fall(2.6, 2), 0.5, 0.1), (rec(GONG, 0.36), 0.5)), 4),
    'starsnow': (0.8, lambda d: mix((up(chord(notes(9, *MAJOR), d, (500, 9500), up=1.2, trem=9), 1.5), 0.8), (up(wind(d, 1200, 6000, 0.4), 1.6), 0.4)),
                 lambda: mix((rec(BIG, 0.42), 0.9), (rec(GLASS, 0.4), 0.5), (sub(3.2, 98, 24, 2.3), 1), (wind(2.2, 5200, 240, 0.8) * fall(2.2, 2.2), 0.8), (chord(notes(9, *MAJOR), 4, (9000, 400), up=-0.5) * fall(4, 1.8), 0.7), (choir(notes(9, *MAJOR), 5) * fall(5, 1.9), 0.8, 0.05), (rec(SHARDS, 0.5), 0.4, 0.3)), 4.2),
    'blackhalo': (2.4, lambda d: mix((up(chord(notes(-8, *DREAD), d, (120, 5200), up=0.8), 1.6), 0.9), (up(hum(d, 49, 2), 1.4), 0.7), (up(rec(PLATE, 0.3, back=True)[-round(d * SR):], 1.6), 0.4)),
                  lambda: mix((rec(PLATE, 0.32), 0.8), (rec(BIG, 0.4), 1), (rec(BANG, 0.4), 0.8), (rec(GONG, 0.3), 1), (sub(3.8, 96, 20, 2.1), 1), (chord(notes(4, *MAJOR), 4, (300, 8000), up=0.4) * fall(4, 1.8), 0.6, 0.25), (choir(notes(4, *MAJOR), 5) * fall(5, 2), 0.7, 0.2)), 4.2),
    'moonpitch': (1.4, lambda d: mix((up(wind(d, 160, 3800, 0.5), 1.6), 1), (last(rec(DEEP, 0.5), d), 0.7), (up(chord(notes(-7, *DREAD), d, (90, 3000), up=0.6)), 0.5)),
                  lambda: mix((rec('slam_02', 0.3), 1), (rec(BIG, 0.36), 1), (rec(BANG, 0.32), 1), (rec(FLARE, 0.4), 0.5), (sub(4, 86, 18, 2), 1), (rec(ROCKS, 0.6, 1.8), 0.8, 0.12), (rec(CRACKS, 0.42), 0.7, 0.04), (wind(2.4, 2800, 90, 0.8) * fall(2.4, 2), 0.8)), 4),
    # (The ones a spell makes of a weapon's own move.) A page turned, and turned, and the book shut on it.
    'happilynever': (2.4, lambda d: mix((up(lay(rec(FLAME, 0.4), d), 1.4), 0.8), (beats('book_03', run(6, d), 0.9), 0.6), (up(chord(notes(12, 0, 4, 7, 11), d, (260, 6500), up=0.5)), 0.6), (last(rec(ROAR, 0.5), d), 0.35)),
                     lambda: mix((rec('book_04', 0.36), 1), (rec(BIG, 0.45), 0.9), (rec(FLARE, 0.4, 0.3), 0.7), (sub(2.6, 100, 27, 2.6), 1), (bell(hz(24), 4), 0.55), (bell(hz(31), 3.6), 0.4, 0.1), (choir(notes(12, *MAJOR), 4) * fall(4, 2.4), 0.6)), 3),
    # A musical box, winding down; and then it's dropped.
    'littlesnow': (2.8, lambda d: mix(*[(bell(hz(k), 0.9, 1.6) * fall(0.9, 3), 0.55, at) for k, at in zip((43, 47, 50, 48, 47, 43, 45, 38), (0, 0.2, 0.42, 0.68, 0.98, 1.32, 1.7, 2.14))], (up(wind(d, 900, 4200, 0.3)), 0.5), (up(glints(d, notes(43, 0, 4, 7), 14, True)), 0.3)),
                   lambda: mix((rec(GLASS, 0.36), 1), (rec('bfh1_glass_breaking_04', 0.5), 0.7, 0.04), (rec(ICE, 0.7), 0.5), (rec(BIG, 0.5), 0.8), (wind(2.6, 6500, 220, 0.7) * fall(2.6, 2.3), 0.9), (sub(2.6, 100, 27, 2.6), 1), (rec(SHARDS, 0.5), 0.6, 0.25), (bell(hz(43), 3), 0.3, 0.4)), 3.2),
    # A heart, and something with a great many teeth, breathing in.
    'shadowplay': (1.9, lambda d: mix((beats('bfh1_hit_02', [0, 0.22, 0.75, 0.97, 1.4], 0.42, [0.6, 0.45, 0.8, 0.6, 1]), 0.9), (up(rec(GROWL, 0.36, 0, d)), 0.6), (up(chord(notes(-9, *DREAD), d, (90, 2600), up=0.5)), 0.8)),
                   lambda: mix((rec(ROAR, 0.38), 0.7), (rec(BIG, 0.38), 1), (rec('book_03', 0.4), 0.8), (rec(TIMBER, 0.4), 0.5, 0.05), (sub(3.2, 88, 22, 2.3), 1), (rec(FLARE, 0.45, 0.3), 0.5, 0.05), (choir(notes(-9, *DREAD), 4) * fall(4, 2.4), 0.5)), 3.4),
    # (They're gone, and it's quiet. Then there's one more, on its way down.)
    'runninghills': (0.9, lambda d: mix((up(wind(d, 3800, 420, 0.35), 1.6), 1), (up(chord(notes(24, 0, 7), d, (3000, 500), up=-1.2), 1.4), 0.4)),
                     lambda: mix((rec('slam_02', 0.32), 1), (rec(CRACKS, 0.42), 0.9), (rec(BIG, 0.4), 1), (rec(ROCKS, 0.55, 1.8), 0.7, 0.08), (rec(ROCKS, 0.8, 1.8), 0.4, 0.5), (sub(3.6, 80, 21, 2.2), 1), (rec(GONG, 0.36), 0.5), (rec('roar_01', 0.42), 0.3, 0.25)), 3.4),
    # Round and round and round, till it's one note; and a snap.
    'bottomless': (2.6, lambda d: mix((up(flutter(wind(d, 500, 5200, 0.4), 3, 34, 0.9), 1.3), 1), (up(flutter(chord(notes(9, 0, 7, 12), d, (250, 8500), up=1.3), 3, 34, 0.6), 1.4), 0.8), (up(hum(d, 55, 2.2), 1.6), 0.5)),
                   lambda: mix((rec('switch_02', 0.8), 0.6), (rec(BIG, 0.36), 1), (rec(FAR, 0.42), 0.9, 0.03), (sub(3.8, 120, 20, 2), 1), (chord(notes(21, 0, 7, 12), 3.2, (8000, 140), up=-1.6) * fall(3.2, 2.4), 0.7), (rec(ROCKS, 0.7, 1.8), 0.4, 0.2), (bell(hz(21), 4), 0.4)), 3.8),
    # One two three, one two three, onetwothree; and stop.
    'stormwaltz': (3.0, lambda d: lay(mix((up(wind(d - 0.28, 260, 4600, 0.4), 1.4), 0.9), *[(chord(notes(19 + (0 if i % 3 else -12), *((4, 7, 12) if i % 3 else (0, 7, 12))), 0.34, (2600, 500)) * fall(0.34, 3), (0.55 if i % 3 else 0.9) * (0.5 + 0.03 * i), at) for i, at in enumerate(run(15, d - 0.4, 1.5))], (up(glints(d - 0.28, notes(43, 0, 4, 7, 11), 24, True)), 0.4)), d),
                   lambda: mix((rec('book_04', 0.5), 0.6), (wind(2.8, 6200, 150, 0.8) * fall(2.8, 2.4), 1), (rec('sfx100v2_air_01', 0.5), 0.7), (rec(BIG, 0.44), 0.9), (sub(2.8, 115, 26, 2.6), 1), (chord(notes(7, 0, 4, 7, 12), 3.6, (7000, 260)) * fall(3.6, 2.4), 0.6), (bell(hz(31), 3.8), 0.45), (glints(2.6, notes(43, 0, 4, 7), 22), 0.4, 0.3)), 3.4),
    'heavenbreak': (2.4, lambda d: mix((beats('bfh1_glass_hit_01', run(12, d), 0.5), 0.5), (up(chord(notes(1, *DREAD), d, (200, 7000), up=0.8)), 0.8), (up(lay(rec('monster_19', 0.5), d)), 0.4)),
                    lambda: mix((rec(GLASS, 0.32), 1), (rec('bfh1_glass_breaking_04', 0.4), 0.7, 0.06), (rec(BIG, 0.5), 0.9), (sub(3, 110, 24, 2.6), 1), (rec(THUNDER, 0.6, 0.8), 0.6), (rec(SHARDS, 0.45), 0.6, 0.35)), 3.4),
    'riftrend': (2.6, lambda d: mix((up(chord(notes(-5, *DREAD), d, (200, 5500), up=0.7, trem=7)), 0.8), (last(rec('scream_01', 0.45), d), 0.35), (up(wind(d, 300, 5000, 0.35)), 0.5)),
                 lambda: mix((rec('bfh1_breaking_01', 0.45), 0.7), (rec(BLADE, 0.45), 0.7), (sub(2.8, 130, 25, 2.8), 1), (rec(BIG, 0.5), 0.8), (chord(notes(-5, *DREAD), 3, (7000, 150), up=-1) * fall(3, 2.8), 0.6)), 3),
    'blood.scythes': (2.0, lambda d: mix((beats('swish-9', run(13, d), 0.4), 0.8), (up(chord(notes(-3, *MINOR), d, (200, 4500), up=0.3)), 0.7)),
                      lambda: mix((beats(BLADE, [0, 0.05, 0.12], 0.55), 0.8), (sub(2, 110, 30), 1), (rec('slime_09', 0.4), 0.6), (rec(BANG, 0.55), 0.7)), 2.4),
    'blood.tree': (2.8, lambda d: mix((beats('bfh1_hit_02', [i * 0.4 for i in range(7)], 0.8, [0.4 + 0.08 * i for i in range(7)]), 0.8), (beats(TIMBER, run(5, d), 0.6), 0.5), (up(chord(notes(-8, *MINOR), d, (120, 2600), up=0.3)), 0.7)),
                   lambda: mix((rec(TIMBER, 0.42), 0.9), (rec('slime_10', 0.35), 0.8), (sub(2.4, 85, 28), 1), (rec(BIG, 0.6), 0.8), (rec('splash_04', 0.45), 0.5, 0.1)), 2.6),
    'blood.undertow': (2.6, lambda d: mix((up(lay(rec(BUBBLES, 0.45), d)), 0.7), (up(lay(rec(WAVES, 0.4), d)), 0.6), (up(chord(notes(-10, *DREAD), d, (100, 2400), up=0.4)), 0.8)),
                       lambda: mix((rec('splash_04', 0.3), 1), (rec(SPLASH, 0.4), 0.7), (sub(2.8, 90, 25, 2.8), 1), (rec(GROWL, 0.4), 0.5), (rec(FAR, 0.6), 0.8)), 3),
    'blood.last': (3.2, lambda d: mix((up(choir(notes(-7, *MINOR), d, 0.5), 1.6), 0.9), (beats('bfh1_hit_02', run(12, d, 1.8), 0.6), 0.7), (up(rec(CHOIR, 0.7, 54, d)), 0.6)),
                   lambda: mix((rec(BIG, 0.36), 1), (rec(FAR, 0.42), 1), (sub(4, 95, 21, 2), 1), (choir(notes(-7, *MINOR), 5) * fall(5, 2), 0.8), (rec(ROAR, 0.35), 0.5, 0.1), (rec(TOLL, 0.35), 0.4)), 4),
    # What gets up out of the snow: bells and a tumble for the snowman, a howl for the wolf, a chest beaten for the yeti,
    # and the mammoth's trumpet.
    'whiteout.snowman': (1.6, lambda d: mix((up(glints(d, notes(41, 0, 4, 7), 22, True)), 0.6), (up(wind(d, 2600, 500, 0.4)), 0.8)),
                         lambda: mix((rec('bfh1_hit_02', 0.55), 0.9), (rec(SHARDS, 0.7), 0.7, 0.05), (wind(1.1, 5000, 500, 0.7) * fall(1.1, 4), 0.8), (sub(1.6, 95, 36), 0.9), (glints(1.6, notes(41, 0, 4, 7), 14), 0.45, 0.25)), 2.2),
    'whiteout.snowwolf': (2.2, lambda d: mix((up(wind(d, 500, 4200, 0.35)), 0.8), (last(rec('howl', 0.62), d), 0.8), (up(chord(notes(2, 0, 7, 14), d, (300, 4000), up=0.3)), 0.4)),
                          lambda: mix((rec('roar_02', 0.6), 0.6), (rec(GLASS, 0.5), 0.8), (rec(BIG, 0.65), 0.8), (wind(1.4, 6000, 350, 0.7) * fall(1.4, 3.5), 0.8), (sub(2, 105, 32), 1), (rec(SHARDS, 0.6), 0.5, 0.2)), 2.6),
    'whiteout.yeti': (2.2, lambda d: mix((beats('bfh1_hit_02', run(10, d), 0.7, [0.4 + 0.06 * i for i in range(10)]), 0.9), (up(wind(d, 3500, 260, 0.4)), 0.7), (last(rec('troll_02', 0.55), d), 0.45)),
                      lambda: mix((rec(BIG, 0.5), 1), (rec(ROCKS, 0.7, 1.8), 0.6, 0.05), (rec(ROAR, 0.55), 0.45, 0.15), (wind(1.8, 5000, 220, 0.7) * fall(1.8, 3), 0.8), (sub(2.6, 90, 27, 2.8), 1), (rec(SHARDS, 0.5), 0.4, 0.25)), 2.8),
    'whiteout.mammoth': (3.0, lambda d: mix((up(chord(notes(-5, 0, 7, 12), d, (300, 5200), up=0.5), 1.3), 0.6), (last(rec('roar_01', 0.38), d), 0.6), (beats('slam_02', [0.1, 1.0, 1.9, 2.6], 0.4), 0.7), (up(wind(d, 400, 3800, 0.4)), 0.5)),
                         lambda: mix((rec(BIG, 0.38), 1), (rec(FAR, 0.45), 1), (rec(GLASS, 0.35), 0.7, 0.05), (rec(ROCKS, 0.55, 1.8), 0.6, 0.08), (sub(3.4, 72, 22, 2.3), 1), (wind(2.6, 4500, 160, 0.7) * fall(2.6, 2.4), 0.7), (choir(notes(-5, 0, 7, 12), 4) * fall(4, 2.6), 0.4)), 3.6),
    # Krampus: bells, closer and closer together, and a growl under them; and they all go off at once.
    'whiteout.krampus': (1.6, lambda d: mix((beats('bfh1_hit_02', run(7, d), 0.5), 0.6), (up(rec(GROWL, 0.42, 0, d)), 0.7), (up(wind(d, 300, 5200, 0.4), 1.6), 0.9), (up(glints(d, notes(38, 0, 1, 6, 7), 26, True)), 0.55)),
                         lambda: mix((rec(BIG, 0.36), 1), (rec(FAR, 0.4), 0.9), (rec(ROAR, 0.42), 0.55, 0.05), (rec(GLASS, 0.4), 0.7, 0.03), (rec(ROCKS, 0.55, 1.8), 0.5, 0.08), (sub(3.6, 88, 22, 2.4), 1), (rec(TOLL, 0.5), 0.55), (glints(2.6, notes(38, 0, 1, 6, 7), 30), 0.5), (wind(2.4, 5000, 160, 0.7) * fall(2.4, 2.6), 0.8)), 3.4),
    # The wind.
    'tempest': (2.4, lambda d: mix((up(wind(d, 250, 3800, 0.4), 1.6), 1), (up(wind(d, 500, 1600, 0.12), 1.6), 0.5), (beats('swish-9', run(14, d), 0.6), 0.5)),
                lambda: mix((wind(2.2, 3000, 160, 0.8) * fall(2.2, 3), 1), (rec('sfx100v2_air_01', 0.7), 0.6), (sub(1.8, 110, 34), 0.9), (rec(BANG, 0.7), 0.5), (chord(notes(19, *OPEN), 2.4, (5000, 300)) * fall(2.4, 3), 0.35)), 2.4),
    'stillwind': (2.0, lambda d: mix((up(wind(d, 220, 5200, 0.35), 2.4), 1), (up(wind(d, 900, 2400, 0.1), 2.8), 0.45), (up(choir(notes(7, 0, 7, 12), d, 0.5), 2.6), 0.5), (beats('swish-9', run(9, d, 1.8), 0.8), 0.4)),
                  lambda: mix((beats('swish-9', [0, 0.05, 0.1], 0.3), 0.7), (wind(3, 5200, 140, 0.9) * fall(3, 2.6), 1), (rec('sfx100v2_air_01', 0.5), 0.8), (sub(2.8, 130, 26, 2.8), 1), (rec(BIG, 0.55), 0.7), (choir(notes(7, 0, 7, 12, 16), 4) * fall(4, 2.4), 0.6), (bell(hz(31), 3.2), 0.3)), 3.4),
    # And the light.
    'heavenpiercer': (0.5, lambda d: mix((up(chord(notes(24, *MAJOR), d, (800, 9000), up=0.4), 1.2), 0.8), (up(rec('spring_05', 0.5, back=True)[-round(d * SR):], 1.2), 0.5)),
                      lambda: mix((rec('swish-9', 0.3), 0.6), (rec('spring_03', 0.4), 0.7), (rec(BIG, 0.6), 0.9), (sub(2.6, 150, 27, 3), 1), (choir(notes(24, *MAJOR), 4) * fall(4, 2.6), 0.6), (bell(hz(36), 3.4), 0.4)), 3.2),
    'thousanddawns': (2.6, lambda d: mix((up(choir(notes(21, *MAJOR), d, 0.17), 1.6), 0.8), (glints(d, notes(45, 0, 4, 7, 9), 40, True), 0.6), (up(chord(notes(9, *MAJOR), d, (300, 7000))), 0.5)),
                      lambda: mix((rec('bfh1_glass_breaking_04', 0.8, 0.28), 0.5), (sub(1.8, 100, 41), 0.8), (choir(notes(21, *MAJOR), 4) * fall(4, 2.4), 0.8), (bell(hz(33), 4), 0.6), (glints(3.4, notes(45, 0, 4, 7), 40), 0.5), (boom(1.8, 6000), 0.5)), 3),
    'genesis': (3.4, lambda d: mix((up(rec(CHOIR, 1.0, 55, d), 1.4), 0.6), (up(chord(notes(-5, *MAJOR), d, (90, 9000), 7, 0.58), 1.7), 1), (up(wind(d, 100, 5000, 0.5), 2), 0.5), (glints(d, notes(43, 0, 4, 7, 11), 40, True), 0.3)),
                lambda: mix((rec(BIG, 0.34), 1), (rec(FAR, 0.4), 1), (sub(4.4, 110, 20, 1.9), 1), (choir(notes(7, *MAJOR), 6) * fall(6, 1.8), 0.8), (chord(notes(-5, *MAJOR), 5, (9000, 120), 7) * fall(5, 2.2), 0.6), (glints(5, notes(43, 0, 4, 7), 50), 0.35)), 4.4),
    'scales.for': (0.32, lambda d: mix((up(wind(d, 1500, 7000, 0.5), 1.2), 0.8), (up(rec(BLADE, 0.6, back=True)[-round(d * SR):], 1.2), 0.6)),
                   lambda: mix((rec(TOLL, 0.42), 0.8), (rec(BLADE, 0.45), 0.8), (sub(2.4, 100, 30), 1), (choir(notes(19, *MAJOR), 4) * fall(4, 2.5), 0.7), (rec(BIG, 0.65), 0.7), (bell(hz(19), 4), 0.5)), 3.2),
    'scales.against': (0.32, lambda d: mix((up(wind(d, 1500, 5000, 0.5), 1.2), 0.8), (up(chord(notes(7, 0, 6), d, (500, 4000)), 1.2), 0.5)),
                       lambda: mix((rec(TOLL, 0.3), 0.9), (sub(2, 80, 27), 1), (rec(PLATE, 0.5), 0.7), (choir(notes(7, *DREAD), 3) * fall(3, 3), 0.6)), 2.8),
}

# ------------------------------------------------------------------ out


def save(name, x, long, loud, kbps):
    x = x[: int(long * SR)]
    n = min(len(x) // 2, int(0.5 * SR)) if not name.startswith('rise') else int(0.012 * SR)
    x[-n:] *= np.linspace(1, 0, n) ** 1.5
    x = soundkit.shaped(x, lambda t, f: (0.3 + 0.7 / (1 + (130 / f) ** 3)) / (1 + (30 / f) ** 4) / (1 + (f / 14500) ** 4))
    x = x / (np.abs(x).max() + 1e-9)
    # Pushed till it's as loud as the rest: its loudest third of a second, and only what's high enough for a phone to play.
    # (The deep end is turned down, not pushed: it'd use up all the room there is, and a phone can't play it.)
    w = SR // 3
    for _ in range(5):
        c = np.cumsum(np.pad(band(x, 220), (0, w)) ** 2)
        r = np.sqrt((c[w:] - c[:-w]).max() / w)
        if r >= loud:
            break
        x = np.tanh(x * 1.2) / np.tanh(1.2)
    x *= 0.93
    os.makedirs(OUT, exist_ok=True)
    f = os.path.join(OUT, name.replace('.', '_') + '.m4a')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', f'{kbps}k', f], input=x.astype(np.float32).tobytes(), check=True)
    return f'{name} {len(x) / SR:.1f}s'


def make(what):
    soundkit.seed(what)
    kind, _, id = what.partition(' ')
    if kind == 'blast':
        return save(f'blast_{id}', hall(BLASTS[id](), 1.2, 0.25), 1.9, 0.25, 64)
    if kind == 'say':
        long, it = EVERYDAY[id]
        return save(id, hall(it(), 1.0, 0.2), long, 0.2, 64)
    long, rise, hit, room = VOICES[id]
    if kind == 'rise':
        return save(f'rise_{id}', rise(long), long, 0.2, 56)
    return save(f'hit_{id}', hall(hit(), room, 0.4), 1.6 + room, 0.27, 64)


if __name__ == '__main__':
    only = sys.argv[2:]
    todo = [f'say {e}' for e in EVERYDAY] + [f'blast {b}' for b in BLASTS] + [f'{k} {v}' for v in VOICES for k in ('rise', 'hit')]
    todo = [t for t in todo if not only or t.split()[1] in only]
    with ProcessPoolExecutor(3) as pool:
        for line in pool.map(make, todo):
            print(line)
