/* The great spells: cutaways of their own (see cutaway.ts and moves.ts), not the spell stage's scripts. When one is
   cast the world stops as it does for a weapon's special move, the camera is placed shot by shot, and the spell is
   shown close to and whole: a dragon's jaws coming down the lens, a moon filling the sky. What each is worth is its
   spell's own potency (sim.ts: castSpell), and its mana and cooldown are the spell's.

   Every script reads the same way: the beats (T1, T2...), the caster, the props, what lands when, and last the camera,
   shot by shot. Times are real seconds from the cast. */
import { act, AX, AZ, beats, bolt, cam, camAt, card, chip, clamp01, crater, CutVictim, during, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, lerp, light, lines, midY, on, pin, prop, propTo, punch, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, dusk, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { fires, floor, jolt, strike } from './spells';

const TAU = Math.PI * 2;
/** The i-th of those caught, round and round. */
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];
/** The world all but stopped until the blow lands at `at`, then let go. */
const held = (at: number) => slow(st.t < at ? 0.03 : lerp(0.12, 0.55, seg(at + 0.3, st.c.dur)));
/** The caster's leading hand. */
const fist = () => ({ x: X(0.6), y: up(0.62), z: Z(0.6) });

// ---------------------------------------------------------------------------------------------------------------------
// Tidewyrm (frost, in water's blue).

const WATER = '#2fa8ff';
const FOAM = '#e8fbff';

/**
 * Tidewyrm. Both hands go to the ground and the ground answers with a geyser; the water doesn't fall back, it spreads
 * and turns, and the field under the foe is a whirlpool carrying them round. Out of its middle a dragon of water
 * climbs, looks down, and comes down on them jaws first.
 */
function tidewyrm() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = WATER;
  c.core = FOAM;
  const T1 = 0.55; // hands to the ground
  const T2 = 1.15; // the geyser; the water spreads
  const T3 = 2.3; // the dragon
  const T4 = 3.4; // it turns and dives
  const T5 = 3.85; // lands
  const R = 13;
  dusk(0.6, T5 + 0.5, 0.4, '#03101e');
  stand(c.px, c.pz, c.yaw);
  const h = fist();
  if (on(0)) {
    act('Spellcast_Long', T1, true);
    sound('cast_ice', c.px, c.pz, 70, 1);
  }
  if (t < T1) gather(h.x, h.y, h.z, 3, 2, 0.3, Math.floor(t * 30), WATER);
  if (on(T1)) {
    act('Spellcast_Shoot', 0.5, true);
    floor('ripples', c.px, c.pz, 2, 0.7, { grow: 5, color: FOAM, hot: 0.8 });
    shock(c.px, c.pz, 14, 0.5, 0, FOAM, 'ring');
    sparks(h.x, ground(c.px, c.pz) + 0.3, h.z, 30, 7, { life: 0.7, size: 0.3, color: FOAM, fadeTo: WATER, gravity: 14, drag: 0.6 });
    shake(0.5);
    sound('slam', c.px, c.pz, 80, 1);
  }
  // The geyser, out of the ground where they stand.
  if (during(T1 + 0.15, T3)) {
    const k = easeOut(seg(T1 + 0.15, T1 + 0.5));
    const out = seg(T2 + 0.3, T2 + 0.9);
    prop(0, 'pillar', c.ax, g, c.az, 4.5 * (1 - 0.6 * out), 1 - out, WATER).h = 26 * k;
  }
  if (on(T1 + 0.15)) {
    for (let i = 0; i < 6; i++) card({ tile: 'column', x: c.ax + (rnd(i, 3) - 0.5) * 3, y: g, z: c.az + (rnd(i, 4) - 0.5) * 3, size: 5, tall: 3.5, grow: 1.4, life: 0.8, delay: i * 0.04, face: 'stand', color: i % 2 ? FOAM : WATER, hot: 0.8 });
    shock(c.ax, c.az, 22, 0.6, 0, FOAM, 'puffRing');
    sparks(c.ax, g + 1, c.az, 70, 16, { life: 1.3, size: 0.34, color: FOAM, fadeTo: WATER, gravity: 16, drag: 0.4 });
    each((v) => chip(v, 0.06));
    wham(0.8, FOAM);
    sound('boom', c.ax, c.az, 100, 1);
  }
  // The whirlpool: dark water under them, foam turning on it, rings running in.
  if (on(T2)) sound('cast_wind', c.ax, c.az, 100, 1);
  if (t >= T2 && t < T5 + 0.4) prop(3, 'pool', c.ax, g, c.az, lerp(3, R * 1.7, easeOut(seg(T2, T2 + 0.6))), 1 - seg(T5 + 0.1, T5 + 0.4), WATER).h = 1;
  if (during(T2, T5)) beats(T2, T5, 12, (i) => {
    const a = rnd(i, 21) * TAU;
    const x = c.ax + Math.sin(a) * R * (0.5 + rnd(i, 22));
    const z = c.az + Math.cos(a) * R * (0.5 + rnd(i, 22));
    card({ tile: 'column', x, y: ground(x, z), z, size: 2.6, tall: 2.4, life: 0.6, face: 'stand', color: FOAM, hot: 0.7 });
    sparks(x, ground(x, z) + 0.4, z, 8, 5, { life: 0.7, size: 0.26, color: FOAM, fadeTo: WATER, gravity: 14, drag: 0.6 });
    each((v) => chip(v, 0.012));
  });
  // Carried round, and drawn in.
  if (t >= T2 && t < T5) each((v, i) => {
    const k = seg(T2, T4);
    const a0 = Math.atan2(v.hx - c.ax, v.hz - c.az);
    const d0 = Math.max(2.5, Math.hypot(v.hx - c.ax, v.hz - c.az));
    const a = a0 + sm(k) * 5 + i * 0.3 * k;
    const d = lerp(d0, 2 + (i % 3) * 0.9, sm(k));
    hold(v, c.ax + Math.sin(a) * d, g + 0.25 + 0.25 * Math.sin(t * 7 + i), c.az + Math.cos(a) * d, false, t * 5 + i);
  });
  else if (t < T2) pin();
  // The dragon: out of the middle of the pool, up, over, and down on them.
  const top = g + 19;
  if (t >= T3 && t < T5 + 0.25) {
    const climb = easeOut(seg(T3, T3 + 0.75));
    const dive = easeIn(seg(T4, T5));
    const turn = t * 2.2;
    const ox = Math.sin(turn) * 4.5 * (1 - dive);
    const oz = Math.cos(turn) * 4.5 * (1 - dive);
    const hx = c.ax + ox + Math.sin(c.yaw) * -5 * Math.sin(dive * Math.PI);
    const hz = c.az + oz + Math.cos(c.yaw) * -5 * Math.sin(dive * Math.PI);
    const hy = lerp(lerp(g + 1, top, climb), g + 1.4, dive);
    const pr = propTo(1, 'serpent', c.ax, g - 1.5, c.az, hx, hy, hz, 1.7, clamp01(seg(T3, T3 + 0.15) * (1 - seg(T5, T5 + 0.25))), WATER);
    pr.h = 4 + 8 * Math.sin(dive * Math.PI);
    if (Math.floor(t * 24) % 2 === 0) sparks(hx, hy, hz, 4, 5, { life: 0.6, size: 0.3, color: FOAM, fadeTo: WATER, gravity: 12, drag: 0.6 });
  }
  if (on(T3)) {
    for (let i = 0; i < 8; i++) card({ tile: 'column', x: c.ax + (rnd(i, 31) - 0.5) * 5, y: g, z: c.az + (rnd(i, 32) - 0.5) * 5, size: 6, tall: 3.2, grow: 1.3, life: 0.8, delay: i * 0.03, face: 'stand', color: i % 2 ? FOAM : WATER, hot: 0.8 });
    sparks(c.ax, g + 1, c.az, 60, 18, { life: 1.3, size: 0.36, color: FOAM, fadeTo: WATER, gravity: 16, drag: 0.4 });
    shake(0.9);
    punch(0.6);
    sound('appear', c.ax, c.az, 120, 1);
    sound('boom', c.ax, c.az, 120, 0.8);
  }
  if (on(T4)) {
    lines(1);
    sound('dive', c.ax, c.az, 120, 1);
  }
  if (on(T5)) {
    crater(c.ax, c.az, 7);
    wham(1.6, FOAM);
    flash(0.9);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, FOAM);
      fling(v, c.ax, c.az, 5 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.08);
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const d = i % 2 ? 4 : 8;
      card({ tile: 'column', x: c.ax + Math.sin(a) * d, y: g, z: c.az + Math.cos(a) * d, size: 9, tall: 3.4, grow: 1.5, life: 1.1, delay: i * 0.02, face: 'stand', color: i % 2 ? FOAM : WATER, hot: 0.8 });
    }
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 44, grow: 1.3, life: 0.45, hot: 1, color: '#ffffff', hold: 0.4 });
    shock(c.ax, c.az, 40, 0.7, 0, FOAM);
    shock(c.ax, c.az, 52, 1, 0.08, WATER, 'puffRing');
    sparks(c.ax, g + 2, c.az, 110, 24, { life: 1.6, size: 0.4, color: FOAM, fadeTo: WATER, gravity: 18, drag: 0.35 });
    light(c.ax, g + 4, c.az, 14, 50, 1.2, WATER);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (during(T5, T5 + 1.2)) {
    const k = seg(T5, T5 + 1.2);
    prop(2, 'dome', c.ax, g, c.az, 14 + 10 * easeOut(k), 1 - k, WATER);
    prop(0, 'pillar', c.ax, g, c.az, 8 * (1 - 0.5 * k), 1 - k, FOAM).h = 34;
  }
  // What went up comes down: rain.
  if (t > T5 + 0.2) beats(T5 + 0.2, c.dur, 8, (i) => {
    const a = rnd(i, 41) * TAU;
    sparks(c.ax + Math.sin(a) * 9, g + 16, c.az + Math.cos(a) * 9, 22, 6, { life: 1.1, size: 0.26, color: FOAM, fadeTo: WATER, gravity: 30, drag: 0.2 });
  });
  held(T5);

  // Close on the hands going down; from the side as the geyser goes up; straight down on the whirlpool, turning; from
  // the ground looking up the dragon; from where they stand as its jaws come down; wide as it lands.
  if (t < T1 + 0.15) onMe(0.45 - t * 0.2, 3.6, 0.1, 2, 0.04, 0.4);
  else if (t < T2) camAt(AX(-3, 13), g + 2, AZ(-3, 13), c.ax, g + 8, c.az, 14, 0.04);
  else if (t < T3) cam(c.ax, g, c.az, Math.PI + (t - T2) * 0.25, lerp(30, 24, seg(T2, T3)), 1.42, 6, (t - T2) * 0.2);
  else if (t < T4) camAt(AX(-11, 5), g + 0.9, AZ(-11, 5), c.ax, lerp(g + 4, g + 12, easeOut(seg(T3, T3 + 0.7))), c.az, 18, 0.06);
  else if (t < T5) camAt(c.ax + Math.sin(c.yaw) * 10, g + 0.8, c.az + Math.cos(c.yaw) * 10, c.ax - Math.sin(c.yaw) * 2, g + 8, c.az - Math.cos(c.yaw) * 2, 22, 0.1);
  else cam(c.ax, g + 3, c.az, Math.PI * 0.72, lerp(18, 30, easeOut(seg(T5, c.dur))), 0.26, 8, -0.04);
}
defineMove('tidewyrm', 'Tidewyrm', tidewyrm, 5.2, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Black Pyre (shadow).

const PYRE = '#a64dff';
const PYRE_CORE = '#f0d8ff';
const PYRE_DEEP = '#5a1aa8';
const SOOT = '#0c0214';

/** A flame that gives no light: black at its heart, a violet edge behind it. */
function blackFlame(x: number, y: number, z: number, size: number, life: number, salt = 0) {
  card({ book: 'fire', loop: 26, phase: rnd(salt, 2) * 32, x, y, z, size: size * 1.35, tall: 1.5, life, face: 'stand', color: PYRE, hot: 0.6, alpha: 0.95, body: 0.3, delay: rnd(salt, 1) * 0.05 });
  card({ tile: 'flame', x, y, z, size, tall: 1.6, life, face: 'stand', color: SOOT, smoke: true, alpha: 0.95, delay: rnd(salt, 1) * 0.05 });
}

/**
 * Black Pyre. A warrior of violet fire stands up round the caster and thrusts out a hand; where it points, a black
 * flame takes hold of the foe. Then the whole field goes up: towers of violet fire among them, climbing. The fire
 * turns black and runs inward in a ring, is pressed into one ball over their heads, and the ball goes off.
 */
function blackpyre() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PYRE;
  c.core = PYRE_CORE;
  const T1 = 0.75; // the warrior stands
  const T2 = 1.35; // its hand goes out: black flame on the foe
  const T3 = 2.05; // the field goes up
  const T4 = 3.25; // the fire turns black, runs in
  const T5 = 4.1; // the ball goes off
  const H = 13;
  dusk(0.85, T5 + 0.5, 0.35, '#0a0312');
  stand(c.px, c.pz, c.yaw);
  if (on(0)) {
    act('Spellcast_Raise', T1, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (on(T1 + 0.25)) act('Spellcast_Shoot', 0.5, true);
  // The warrior of fire, round the caster.
  if (t < T3 + 0.4) {
    const rise = easeOut(seg(0.1, T1));
    const out = seg(T3, T3 + 0.4);
    propTo(0, 'giant', c.px, ground(c.px, c.pz) - H * 0.45 * (1 - rise), c.pz, c.ax, 0, c.az, H, rise * (1 - out), PYRE).h = t < T1 + 0.25 ? 0 : 5;
    beats(0, T3, 12, (i) => {
      const a = rnd(i, 51) * TAU;
      card({ tile: 'flame', x: c.px + Math.sin(a) * 2.2, y: ground(c.px, c.pz), z: c.pz + Math.cos(a) * 2.2, size: 3.4, tall: 2.6, life: 0.55, face: 'stand', hot: 0.8, color: i % 2 ? PYRE : PYRE_DEEP });
    });
  }
  if (on(0.1)) sound('appear', c.px, c.pz, 90, 1);
  // Its hand goes out: a lance of dark fire to the foe.
  if (during(T1 + 0.4, T2)) {
    const k = easeIn(seg(T1 + 0.4, T2));
    const sx = X(H * 0.3);
    const sz = Z(H * 0.3);
    const sy = up(0) + H * 0.6;
    propTo(1, 'beam', sx, sy, sz, lerp(sx, c.ax, k), lerp(sy, g + 1.2, k), lerp(sz, c.az, k), 1.1, 0.9, PYRE_DEEP);
  }
  if (t < T3) pin();
  if (on(T2)) {
    each((v) => {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 2.4, PYRE_CORE);
    });
    wham(0.9, PYRE);
    sound('cast_fire', c.ax, c.az, 100, 1);
    sound('hit_heavy', c.ax, c.az, 100, 1);
  }
  // Black flame on each of them, and it doesn't go out.
  if (t >= T2 && t < T5) beats(T2, T5, 16, (i) => {
    const v = V(i);
    if (!v) return;
    blackFlame(vx(v) + (rnd(i, 61) - 0.5) * 1.2, (v.held ? v.y : v.u.y) - 0.1, vz(v) + (rnd(i, 62) - 0.5) * 1.2, 2.6 + rnd(i, 63), 0.6, i);
    chip(v, 0.012);
  });
  // The field goes up: towers of violet fire among them.
  const TOWERS = 7;
  for (let i = 0; i < TOWERS; i++) {
    const t0 = T3 + i * 0.1;
    if (t < t0 || t > T4 + 0.5) continue;
    const a = (i / TOWERS) * TAU + 0.6;
    const d = i === 0 ? 0 : 4 + rnd(i, 71) * 6;
    const x = c.ax + Math.sin(a) * d;
    const z = c.az + Math.cos(a) * d;
    const out = seg(T4, T4 + 0.5);
    prop(2 + i, 'pillar', x, ground(x, z), z, (2.6 + rnd(i, 72) * 1.6) * (1 - 0.5 * out), 1 - out, i % 3 ? PYRE : PYRE_CORE).h = (14 + rnd(i, 73) * 10) * easeOut(seg(t0, t0 + 0.25));
    if (on(t0)) {
      shock(x, z, 12, 0.5, 0, PYRE);
      sparks(x, ground(x, z) + 0.5, z, 20, 9, { life: 1, size: 0.34, color: PYRE_CORE, fadeTo: PYRE_DEEP, gravity: -3, drag: 1.2 });
      shake(0.5);
      sound('cast_fire', x, z, 100, 0.7);
      each((v) => chip(v, 0.015));
    }
  }
  if (during(T3, T4)) {
    beats(T3, T4, 10, (i) => fires(c.ax, c.az, 12, 3, i * 7, 3.4, 0.8, i % 2 ? PYRE : PYRE_DEEP));
    each((v, i) => hold(v, v.hx, v.hy + 1.6 * sm(seg(T3, T3 + 0.5)) + 0.15 * Math.sin(t * 9 + i), v.hz, false, 0));
  }
  if (on(T3)) {
    wham(1.1, PYRE_CORE);
    sound('explosion', c.ax, c.az, 120, 0.9);
    sound('rumble', c.ax, c.az, 120, 1);
  }
  // The fire turns black and runs inward; pressed into one ball over them.
  const by = g + 6;
  if (during(T4, T5)) {
    const k = seg(T4, T5);
    beats(T4, T5, 9, (i) => {
      const r = lerp(15, 3, i / 9);
      for (let j = 0; j < 7; j++) {
        const a = (j / 7) * TAU + i * 0.7;
        blackFlame(c.ax + Math.sin(a) * r, g - 0.1, c.az + Math.cos(a) * r, 4.2, 0.55, i * 7 + j);
      }
      floor('swirl', c.ax, c.az, r * 2.4, 0.5, { grow: 0.6, spin: -6, color: SOOT, smoke: true, alpha: 0.8 });
    });
    prop(1, 'orb', c.ax, by, c.az, lerp(6.5, 1.3, easeIn(k)), 1, PYRE);
    prop(9, 'pool', c.ax, g, c.az, lerp(17, 5, k), 0.9, PYRE_DEEP).h = -1.8;
    gather(c.ax, by, c.az, 10, 2, 0.3, Math.floor(t * 30), PYRE_CORE);
    each((v, i) => {
      const a = (i / Math.max(1, c.victims.length)) * TAU + t * 3;
      hold(v, lerp(v.hx, c.ax + Math.sin(a) * 1.4, sm(k)), lerp(v.hy + 1.6, by - 1.5, sm(k)), lerp(v.hz, c.az + Math.cos(a) * 1.4, sm(k)), false, t * 4);
    });
  }
  if (on(T4)) sound('charge', c.ax, c.az, 120, 1);
  if (on(T5)) {
    crater(c.ax, c.az, 7);
    frame(0.09, '#ffffff');
    wham(1.7, PYRE_CORE);
    flash(1);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, PYRE_CORE);
      fling(v, c.ax, c.az, 5 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.06);
    });
    card({ tile: 'flare', x: c.ax, y: by, z: c.az, size: 50, grow: 1.3, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    card({ tile: 'cross', x: c.ax, y: by, z: c.az, size: 34, grow: 1.3, life: 0.35, hot: 1, color: PYRE_CORE });
    for (let i = 0; i < 3; i++) card({ tile: 'thickRing', x: c.ax, y: by - i, z: c.az, size: 6, grow: 8, life: 0.7, delay: i * 0.07, face: 'yaw', yaw: c.yaw + i * 1.1, rot: i, hot: 1, color: i % 2 ? PYRE_CORE : PYRE });
    boom(c.ax, g, c.az, 12, PYRE, SOOT);
    shock(c.ax, c.az, 44, 0.7, 0, PYRE);
    shock(c.ax, c.az, 56, 1.1, 0.08, PYRE_DEEP, 'ring');
    sparks(c.ax, by, c.az, 90, 22, { life: 1.4, size: 0.36, color: '#ffffff', fadeTo: PYRE, gravity: 5, drag: 0.6 });
    light(c.ax, g + 4, c.az, 18, 56, 1.3, PYRE);
    sound('explosion', c.ax, c.az, 140, 1);
    sound('finisher', c.ax, c.az, 140, 1);
  }
  if (during(T5, T5 + 1.1)) prop(1, 'dome', c.ax, g, c.az, 16 + 10 * easeOut(seg(T5, T5 + 1.1)), 1 - seg(T5 + 0.3, T5 + 1.1), PYRE);
  // What's left burning is black.
  if (t > T5) beats(T5, c.dur - 0.3, 9, (i) => {
    const a = rnd(i, 81) * TAU;
    const d = 2 + rnd(i, 82) * 11;
    blackFlame(c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d) - 0.1, c.az + Math.cos(a) * d, 4 + rnd(i, 83) * 3, 1.1, i);
  });
  held(T5);

  // From the ground before the caster, looking up as the warrior stands; out from inside it along its arm; close on
  // the foe as the black fire takes; low among the towers as they go up, then high over the burning field; close under
  // the ball; wide as it goes off.
  if (t < T1 + 0.3) camAt(X(7.5, 3), up(0.12), Z(7.5, 3), c.px, up(0) + H * lerp(0.3, 0.55, seg(0, T1)), c.pz, 16, 0.05);
  else if (t < T2) camAt(X(c.dist * 0.5, 16), up(0) + 6.5, Z(c.dist * 0.5, 16), X(c.dist * 0.4), g + 5, Z(c.dist * 0.4), 16, 0.04);
  else if (t < T3) cam(c.ax, g + 1.4, c.az, 0.7 + (t - T2) * 0.5, 6.5, 0.1, 2, -0.05);
  else if (t < T3 + 0.65) camAt(AX(-5, 12), g + 0.7, AZ(-5, 12), c.ax, g + 8, c.az, 18, 0.07);
  else if (t < T4) cam(c.ax, g, c.az, Math.PI * 0.85 + (t - T3) * 0.2, 27, 0.85, 8, 0.04);
  else if (t < T5) cam(c.ax, by - 1, c.az, Math.PI * 0.9 - (t - T4) * 0.5, lerp(17, 9, seg(T4, T5)), 0.06, 6, -0.05);
  else cam(c.ax, g + 3, c.az, Math.PI * 0.68, lerp(18, 31, easeOut(seg(T5, c.dur))), 0.28, 8, 0.04);
}
defineMove('blackpyre', 'Black Pyre', blackpyre, 5.4, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Gravemoon (earth).

const MOONLIGHT = '#ffb050';
const MOLTEN = '#ff6a18';
const STONE = '#8a7058';

/**
 * Gravemoon. A blow to the ground throws the foe into the sky, and the ground goes after them: rock by rock it closes
 * round them until a moon hangs over the field with them inside it. The caster fills a hand with light and throws it;
 * the moon cracks, glows through its cracks, and comes apart over everything.
 */
function gravemoon() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = MOONLIGHT;
  c.core = '#fff2c8';
  const T1 = 0.5; // the blow: they're thrown up
  const T2 = 1.25; // the ground follows
  const T3 = 2.75; // the moon is whole
  const T4 = 3.35; // the light is thrown
  const T5 = 3.65; // it strikes: the moon cracks
  const T6 = 4.25; // and comes apart
  const SKY = 17;
  const R = 9;
  const my = g + SKY;
  dusk(0.7, T6 + 0.5, 0.4, '#140c04');
  stand(c.px, c.pz, c.yaw);
  const h = fist();
  if (on(0)) {
    act('2H_Melee_Attack_Chop', T1 + 0.25, true);
    sound('swing_heavy', c.px, c.pz, 70, 1);
  }
  if (on(T1)) {
    shock(c.ax, c.az, 26, 0.6, 0, STONE, 'puffRing');
    floor('crackle', c.ax, c.az, 9, 1.6, { grow: 1.6, color: MOONLIGHT, hot: 0.8 });
    sparks(c.ax, g + 0.5, c.az, 80, 15, { life: 1.4, size: 0.5, color: STONE, fadeTo: '#3a2a1a', gravity: 9, drag: 0.5, glow: false });
    each((v) => {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 2.2);
    });
    wham(1, '#fff2c8');
    sound('slam', c.ax, c.az, 110, 1);
    sound('rumble', c.ax, c.az, 110, 1);
  }
  // Thrown up, turning over; then shut inside.
  if (t < T1) pin();
  else if (t < T6) each((v, i) => {
    const k = easeOut(seg(T1, T2 + 0.3));
    const a = (i / Math.max(1, c.victims.length)) * TAU;
    hold(v, lerp(v.hx, c.ax + Math.sin(a) * 1.2, k), lerp(v.hy, my - 1 + Math.sin(a * 2) * 0.8, k), lerp(v.hz, c.az + Math.cos(a) * 1.2, k), true, t * 6 + i, Math.max(0.02, 1 - seg(T2 + 0.6, T3 - 0.4)));
  });
  // The moon: the ground comes up to it piece by piece.
  if (t >= T2 && t < T6) {
    const k = seg(T2, T3);
    const hot = seg(T5, T6);
    const pr = prop(0, 'planet', c.ax, my + 0.3 * Math.sin(t * 2), c.az, R * (1 + 0.12 * hot * Math.sin(t * 50)), 1, hot > 0 ? MOLTEN : MOONLIGHT);
    pr.h = k;
    pr.ty = g;
    if (hot > 0) {
      card({ tile: 'crackle', x: c.ax, y: my, z: c.az, size: R * 2.2, life: 0.12, rot: Math.floor(t * 20), hot: 1, color: MOLTEN, alpha: 0.5 + 0.5 * hot });
      card({ tile: 'light', x: c.ax, y: my, z: c.az, size: R * (2.4 + 2 * hot), life: 0.1, hot: 0.6, color: MOLTEN, alpha: 0.4 + 0.4 * hot });
    }
  }
  if (during(T2, T3)) beats(T2, T3, 12, (i) => {
    const a = rnd(i, 91) * TAU;
    const d = 3 + rnd(i, 92) * 9;
    const x = c.ax + Math.sin(a) * d;
    const z = c.az + Math.cos(a) * d;
    floor('crackle', x, z, 4, 1, { rot: a, color: MOONLIGHT, hot: 0.7 });
    sparks(x, ground(x, z) + 0.3, z, 9, 3, { life: 1.5, size: 0.6, color: STONE, fadeTo: '#3a2a1a', gravity: -9, drag: 0.3, glow: false });
    shake(0.25);
    each((v) => chip(v, 0.012));
  });
  if (on(T2)) sound('rumble', c.ax, c.az, 130, 1);
  if (on(T3)) {
    card({ tile: 'ripples', x: c.ax, y: my, z: c.az, size: R * 1.5, grow: 2.4, life: 0.6, hot: 0.7, color: '#fff2c8' });
    shake(0.8);
    sound('clang_big', c.ax, c.az, 130, 1);
    act('Spellcast_Long', T4 - T3, true);
  }
  // The hand fills with light, and it's thrown.
  if (during(T3, T4)) {
    gather(h.x, h.y, h.z, 3.5, 2, 0.25, Math.floor(t * 30), '#fff2c8');
    card({ tile: 'flare', x: h.x, y: h.y, z: h.z, size: 1.2 + 2.4 * seg(T3, T4), life: 0.08, hot: 1, color: '#fff2c8' });
    if (Math.floor(t * 20) % 2 === 0) jolt(h.x, h.y, h.z, 0.6, Math.floor(t * 20));
  }
  if (on(T3)) sound('charge', c.px, c.pz, 80, 1);
  if (on(T4)) {
    act('Throw', 0.45, true);
    lines(1);
    sound('dive', c.px, c.pz, 100, 1);
  }
  if (during(T4, T5 + 0.25)) {
    const k = easeIn(seg(T4, T5));
    propTo(1, 'beam', h.x, h.y, h.z, lerp(h.x, c.ax, k), lerp(h.y, my - R * 0.5, k), lerp(h.z, c.az, k), 1.2 * (1 - seg(T5, T5 + 0.25)), 1, '#fff2c8');
  }
  if (on(T5)) {
    bolt(h.x, h.y, h.z, c.ax, my, c.az, 1.4, 0.4, '#ffffff');
    wham(1.1, MOLTEN);
    card({ tile: 'impact', x: c.ax, y: my - R * 0.5, z: c.az, size: 10, grow: 2, life: 0.4, hot: 1, color: '#ffffff' });
    each((v) => chip(v, 0.1));
    sound('hit_heavy', c.ax, c.az, 140, 1);
    sound('charge', c.ax, c.az, 140, 1);
  }
  // It comes apart: fire where it hung, and its pieces down all over the field.
  const SHARDS = 7;
  if (on(T6)) {
    frame(0.1, '#ffffff');
    wham(1.8, '#ffffff');
    flash(1);
    card({ tile: 'flare', x: c.ax, y: my, z: c.az, size: 70, grow: 1.25, life: 0.6, hot: 1, color: '#ffffff', hold: 0.45 });
    for (let i = 0; i < 4; i++) card({ book: i % 2 ? 'boom' : 'blast', x: c.ax + (rnd(i, 95) - 0.5) * R, y: my + (rnd(i, 96) - 0.5) * R, z: c.az + (rnd(i, 97) - 0.5) * R, size: R * 2.6, grow: 1.5, life: 1, delay: i * 0.05, hot: 0.9, color: i % 2 ? MOLTEN : MOONLIGHT, rot: i * 1.7 });
    card({ tile: 'thickRing', x: c.ax, y: my, z: c.az, size: 8, grow: 9, life: 0.8, face: 'ground', hot: 1, color: MOLTEN });
    sparks(c.ax, my, c.az, 120, 26, { life: 1.7, size: 0.6, color: '#ffd9a0', fadeTo: '#4a1a08', gravity: 16, drag: 0.3 });
    light(c.ax, my, c.az, 22, 70, 1.4, MOLTEN);
    each((v, i) => {
      finish(v, 0.65);
      fling(v, c.ax, c.az, 6 + (i % 3) * 2, -4, 0);
    });
    sound('explosion', c.ax, c.az, 150, 1);
    sound('finisher', c.ax, c.az, 150, 1);
  }
  for (let i = 0; i < SHARDS; i++) {
    const t0 = T6 + 0.05 + i * 0.06;
    const land = t0 + 0.55;
    const a = (i / SHARDS) * TAU + 0.4;
    const d = i === 0 ? 0 : 5 + rnd(i, 98) * 7;
    const x = c.ax + Math.sin(a) * d;
    const z = c.az + Math.cos(a) * d;
    const gy2 = ground(x, z);
    if (t >= t0 && t < land) {
      const k = easeIn((t - t0) / (land - t0));
      propTo(2 + i, 'rock', lerp(c.ax, x, k), lerp(my, gy2, k), lerp(c.az, z, k), x, gy2, z, i === 0 ? 3.2 : 1.4 + rnd(i, 99), 1, MOLTEN);
    }
    if (on(land)) {
      if (i === 0) crater(c.ax, c.az, 7);
      boom(x, gy2, z, i === 0 ? 9 : 5, MOLTEN, '#3a2a1a');
      shock(x, z, i === 0 ? 34 : 16, 0.6, 0, MOONLIGHT);
      shake(i === 0 ? 1.2 : 0.6);
      sound('explosion', x, z, 130, i === 0 ? 1 : 0.6);
    }
  }
  held(T6);

  // Low on the caster as the blow lands; after them as they go up; from the ground under the moon as it's built, then
  // from far off to see the size of it; close on the hand; up along the throw; under the moon as it burns; far and
  // wide as it comes down.
  if (t < T1 + 0.1) onMe(0.45, 4.2, 0.08, 6, 0.04, 0.45);
  else if (t < T2) camAt(AX(-7, 4), g + 1, AZ(-7, 4), c.ax, lerp(g + 1, my, easeOut(seg(T1, T2 + 0.3))), c.az, 12, 0.05);
  else if (t < T2 + 0.85) camAt(AX(-11, -4), g + 0.6, AZ(-11, -4), c.ax, my - 2, c.az, 20, 0.06);
  else if (t < T3) cam(c.ax, g + 9, c.az, Math.PI * 0.86 + (t - T2) * 0.1, 40, 0.03, 4, 0);
  else if (t < T4) onMe(-0.5 + (t - T3) * 0.3, 3, 0.02, -2, -0.05, 0.62);
  else if (t < T5) shoulder(1.8, 3.6, 1.2, c.ax, my, c.az, 12, 0.06);
  else if (t < T6) cam(c.ax, my, c.az, Math.PI * 0.9, lerp(26, 21, seg(T5, T6)), -0.42, 8, -0.04);
  else cam(c.ax, g + 7, c.az, Math.PI * 0.72, lerp(34, 40, easeOut(seg(T6, c.dur))), 0.16, 8, 0.03);
}
defineMove('gravemoon', 'Gravemoon', gravemoon, 5.6, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Skyfang Drake (storm, in the blue of a clear bolt).

const SKY_BLUE = '#4fc8ff';
const SKY_CORE = '#eafaff';

/**
 * Skyfang Drake. A spark goes up from the caster's hand, and over the foe the sky winds itself into a ball of
 * lightning. Two dragons of lightning come out of the cloud and circle it. The hand comes down; so do they, the ball
 * between them, and where they land there is a sphere of blue, then white, then a rain of bolts.
 */
function stormdrake() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = SKY_BLUE;
  c.core = SKY_CORE;
  const T1 = 0.55; // the spark goes up
  const T2 = 1.3; // the ball is wound
  const T3 = 2.5; // the dragons circle
  const T4 = 3.35; // the hand comes down
  const T5 = 3.8; // they land
  const SKY = 16;
  const by0 = g + SKY;
  dusk(0.85, T5 + 0.5, 0.35, '#040818');
  stand(c.px, c.pz, c.yaw);
  const h = { x: X(0.3), y: up(1.05), z: Z(0.3) };
  if (on(0)) {
    act('Spellcast_Raise', T4, true);
    sound('cast_lightning', c.px, c.pz, 70, 1);
  }
  if (t < T1) {
    gather(h.x, h.y, h.z, 2.5, 2, 0.25, Math.floor(t * 30), SKY_CORE);
    if (Math.floor(t * 20) % 2 === 0) jolt(h.x, h.y, h.z, 0.5, Math.floor(t * 20));
  }
  if (on(T1)) {
    bolt(h.x, h.y, h.z, c.ax, by0, c.az, 0.9, 0.35, '#ffffff');
    streak(h.x, h.y, h.z, c.ax, by0, c.az, 0.5, 0.3, SKY_BLUE);
    flash(0.4);
    shake(0.5);
    sound('thunder', c.px, c.pz, 110, 0.9);
  }
  if (t < T4) pin();
  // The ball: the sky wound up over them, lashing the ground while it waits.
  const dive = easeIn(seg(T4, T5));
  const bx = c.ax;
  const bz = c.az;
  const by = lerp(by0, g + 2, dive);
  if (t >= T1 && t < T5) {
    const k = easeOut(seg(T1, T2));
    prop(0, 'cloud', c.ax, by0 + 9, c.az, 30, (t >= T3 - 0.55 && t < T3 ? 0.5 : 0.85) * k, SKY_BLUE).h = 0.4 + 0.6 * Math.abs(Math.sin(t * 17));
    prop(1, 'orb', bx, by, bz, 0.8 + 3 * k, 1, SKY_BLUE);
    // (Not while the lens is on a dragon's head: they'd white it out.)
    if (Math.floor(t * 18) % 2 === 0 && !(t >= T3 - 0.55 && t < T3)) {
      const s = Math.floor(t * 18);
      card({ tile: 'arcs', x: bx, y: by, z: bz, size: 9 + 7 * k, life: 0.14, rot: rnd(s, 3) * TAU, hot: 1, color: SKY_BLUE });
      card({ tile: 'crackle', x: bx, y: by, z: bz, size: 7 + 6 * k, life: 0.12, rot: rnd(s, 4) * TAU, hot: 1, color: SKY_CORE });
    }
  }
  if (during(T2, T4)) beats(T2, T4, 9, (i) => {
    const v = V(i);
    const a = rnd(i, 111) * TAU;
    const x = v ? vx(v) : c.ax + Math.sin(a) * 4;
    const z = v ? vz(v) : c.az + Math.cos(a) * 4;
    bolt(bx, by, bz, x, ground(x, z), z, 0.5, 0.22, '#ffffff');
    jolt(x, ground(x, z) + 1, z, 1.2, i);
    floor('crackle', x, z, 3.4, 0.7, { rot: a, hot: 1, color: SKY_BLUE });
    if (v) chip(v, 0.03);
    shake(0.25);
    sound('thunder', x, z, 100, 0.5);
  });
  // The dragons: out of the cloud to either side, round and round the ball, and down with it.
  const heads: { x: number; y: number; z: number; a: number; ring: number }[] = [];
  if (t >= T2 && t < T5 + 0.2) {
    const inn = easeOut(seg(T2, T2 + 0.5));
    for (let i = 0; i < 2; i++) {
      const a = t * 2.7 + i * Math.PI;
      const ring = lerp(18, lerp(8.5, 1.5, dive), inn);
      const hx = bx + Math.sin(a) * ring;
      const hz = bz + Math.cos(a) * ring;
      const hy = by + Math.sin(t * 3.1 + i * 2) * 2 * (1 - dive) + 1.2;
      const ta = a - 1.9;
      const pr = propTo(2 + i, 'serpent', bx + Math.sin(ta) * 20, by0 + 8, bz + Math.cos(ta) * 20, hx, hy, hz, 1.15, clamp01(seg(T2, T2 + 0.2) * (1 - seg(T5, T5 + 0.2))), '#3f8cff');
      pr.h = 2.5;
      heads.push({ x: hx, y: hy, z: hz, a, ring });
      if (Math.floor(t * 22) % 2 === i) jolt(hx, hy, hz, 0.9, Math.floor(t * 22) + i);
    }
  }
  if (on(T2)) {
    sound('appear', c.ax, c.az, 130, 1);
    sound('boom', c.ax, c.az, 130, 0.8);
    shake(0.7);
  }
  if (on(T3)) act('Spellcast_Long', T4 - T3, true);
  if (on(T4)) {
    act('2H_Melee_Attack_Chop', 0.5, true);
    lines(1);
    frame(0.04, SKY_CORE);
    sound('dive', c.ax, c.az, 130, 1);
  }
  if (on(T5)) {
    crater(c.ax, c.az, 8);
    frame(0.12, '#ffffff');
    wham(1.8, '#ffffff');
    flash(1);
    each((v, i) => {
      finish(v, 0.68);
      hitFx(vx(v), midY(v), vz(v), 3, SKY_CORE);
      fling(v, c.ax, c.az, 5 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.08);
    });
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 60, grow: 1.3, life: 0.6, hot: 1, color: '#ffffff', hold: 0.5 });
    for (let i = 0; i < 3; i++) card({ tile: 'thickRing', x: c.ax, y: g + 3, z: c.az, size: 6, grow: 9, life: 0.7, delay: i * 0.06, face: 'yaw', yaw: c.yaw + i * 1.05, hot: 1, color: i % 2 ? SKY_CORE : SKY_BLUE });
    card({ tile: 'arcs', x: c.ax, y: g + 4, z: c.az, size: 40, grow: 1.4, life: 0.5, hot: 1, color: SKY_BLUE });
    shock(c.ax, c.az, 46, 0.7, 0, SKY_BLUE);
    shock(c.ax, c.az, 58, 1.1, 0.08, SKY_CORE, 'ring');
    sparks(c.ax, g + 2, c.az, 100, 26, { life: 1.1, size: 0.34, color: '#ffffff', fadeTo: SKY_BLUE, gravity: 4, drag: 0.8 });
    light(c.ax, g + 4, c.az, 22, 64, 1.3, SKY_BLUE);
    sound('explosion', c.ax, c.az, 150, 1);
    sound('thunder', c.ax, c.az, 150, 1);
    sound('finisher', c.ax, c.az, 150, 1);
  }
  if (during(T5, T5 + 1.3)) prop(1, 'dome', c.ax, g, c.az, 8 + 20 * easeOut(seg(T5, T5 + 0.7)), 1 - seg(T5 + 0.4, T5 + 1.3), SKY_BLUE);
  // Then the rain of bolts.
  if (t > T5) beats(T5 + 0.1, c.dur - 0.4, 12, (i) => {
    const a = rnd(i, 121) * TAU;
    const d = 3 + rnd(i, 122) * 13;
    const x = c.ax + Math.sin(a) * d;
    const z = c.az + Math.cos(a) * d;
    strike(x, ground(x, z), z, 30, 0.45 + rnd(i, 123) * 0.3, 0.4, i);
    floor('crackle', x, z, 5, 0.9, { rot: a, hot: 1, color: SKY_BLUE });
    shake(0.3);
    if (i % 3 === 0) sound('thunder', x, z, 120, 0.6);
  });
  held(T5);

  // From the ground at the caster's feet as the arm goes up; far back as the ball winds; turning under it as the
  // dragons circle, then right in one's face; close on the caster as the hand comes down; from the ground where they
  // stand, looking up as it all comes down; far and wide after.
  const lead = heads[0];
  if (t < T1 + 0.15) camAt(X(3.4, 1.7), up(0.12), Z(3.4, 1.7), c.px, up(0.8), c.pz, 8, 0.05);
  else if (t < T2) cam(c.ax, g + 8, c.az, Math.PI * 0.86, lerp(34, 30, seg(T1, T2)), 0.02, 6, 0.03);
  else if (t < T3 - 0.55 || !lead) cam(c.ax, by0 - 1, c.az, Math.PI * 0.9 + (t - T2) * 0.5, 36, -0.3, 10, 0.04);
  else if (t < T3) camAt(bx + Math.sin(lead.a + 0.7) * (lead.ring + 12), lead.y - 2.5, bz + Math.cos(lead.a + 0.7) * (lead.ring + 12), lead.x, lead.y, lead.z, -16, 0.08);
  else if (t < T4) onMe(-0.4 + (t - T3) * 0.25, 3.1, -0.02, -2, -0.05, 0.66);
  else if (t < T5) camAt(c.ax + Math.sin(c.yaw) * 2 + Math.cos(c.yaw) * 3, g + 0.6, c.az + Math.cos(c.yaw) * 2 - Math.sin(c.yaw) * 3, bx, by + 1, bz, 22, 0.09);
  else cam(c.ax, g + 4, c.az, Math.PI * 0.7, lerp(26, 38, easeOut(seg(T5, c.dur))), 0.2, 8, -0.03);
}
defineMove('stormdrake', 'Skyfang Drake', stormdrake, 5.6, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Abyss Orbs (storm).

const ABYSS = '#6a8cff';
const EMBER = '#ff4a20';

/**
 * Abyss Orbs. Six black orbs turn behind the caster like a halo. One by one they're thrown, and where each lands a
 * spike of black rock stands up under the foe. Then the caster's open hand fills with blue lightning and is thrust
 * out: from the middle of them the lightning goes out along the ground in every direction, and the ground it crossed
 * is left cracked and glowing.
 */
function abyssorbs() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = ABYSS;
  c.core = '#e8f0ff';
  const T1 = 0.7; // the halo turns
  const T2 = 1.9; // the last is thrown: the spikes
  const T3 = 2.55; // the hand fills
  const T4 = 3.2; // thrust
  const T5 = 3.45; // the lightning goes out
  const N = 6;
  dusk(0.62, T5 + 0.5, 0.35, '#05050f');
  stand(c.px, c.pz, c.yaw);
  const h = fist();
  if (on(0)) {
    act('Spellcast_Raise', T1, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (t < T4) pin();
  // The halo, and each orb thrown in its turn.
  for (let i = 0; i < N; i++) {
    const t0 = T1 + (i / N) * (T2 - T1 - 0.2);
    const land = t0 + 0.2;
    const v = V(i);
    const la = (i / N) * TAU;
    const lx = v && i < c.victims.length ? vx(v) : c.ax + Math.sin(la) * 3.5;
    const lz = v && i < c.victims.length ? vz(v) : c.az + Math.cos(la) * 3.5;
    const ly = ground(lx, lz);
    if (t < t0) {
      const a = (i / N) * TAU + t * 2.4;
      const show = easeOut(seg(0.05 + i * 0.05, 0.3 + i * 0.05));
      const sx = Math.cos(c.yaw);
      const sz = -Math.sin(c.yaw);
      prop(i, 'void', X(-0.9) + sx * Math.cos(a) * 1.7 * show, up(0.75) + Math.sin(a) * 1.7 * show, Z(-0.9) + sz * Math.cos(a) * 1.7 * show, 0.42 * show, 1, ABYSS);
    } else if (t < land) {
      const k = (t - t0) / (land - t0);
      prop(i, 'void', lerp(h.x, lx, k), lerp(h.y, ly + 1, k) + Math.sin(k * Math.PI) * 2, lerp(h.z, lz, k), 0.5, 1, ABYSS);
    }
    if (on(t0)) {
      act(i % 2 ? 'Spellcast_Shoot' : 'Throw', 0.2, true);
      streak(h.x, h.y, h.z, lx, ly + 1, lz, 0.5, 0.25, ABYSS);
      sound('cast_whoosh', c.px, c.pz, 70, 0.8);
    }
    if (on(land)) {
      card({ tile: 'impact', x: lx, y: ly + 1, z: lz, size: 5, grow: 1.8, life: 0.3, hot: 1, color: ABYSS });
      card({ tile: 'puff', x: lx, y: ly + 1, z: lz, size: 4, grow: 2, life: 0.5, smoke: true, color: '#05030a', alpha: 0.9 });
      floor('shock', lx, lz, 3, 0.4, { grow: 3, color: ABYSS });
      if (v) chip(v, 0.04);
      shake(0.4);
      sound('hit_heavy', lx, lz, 90, 0.8);
    }
    // A spike of black rock where it went in.
    if (t >= land && t < T5 + 0.6) {
      const up2 = easeOut(seg(land, land + 0.18));
      propTo(6 + i, 'crag', lx, ly, lz, lx + Math.sin(la), 0, lz + Math.cos(la), 1.3, 1 - seg(T5 + 0.3, T5 + 0.6), '#6a5a9a').h = (5 + rnd(i, 131) * 4) * up2;
    }
  }
  // The hand fills with lightning.
  if (on(T2 + 0.1)) act('Spellcast_Long', T4 - T2 - 0.1, true);
  if (during(T3, T4)) {
    const k = seg(T3, T4);
    gather(h.x, h.y, h.z, 3, 2, 0.22, Math.floor(t * 30), '#ffffff');
    card({ tile: 'flare', x: h.x, y: h.y, z: h.z, size: 1 + 2.6 * k, life: 0.08, hot: 1, color: ABYSS });
    card({ tile: 'arcs', x: h.x, y: h.y, z: h.z, size: 2 + 3 * k, life: 0.1, rot: rnd(Math.floor(t * 30), 5) * TAU, hot: 1, color: '#ffffff' });
    light(h.x, h.y, h.z, 6 * k, 10, 0.1, ABYSS);
  }
  if (on(T3)) sound('charge', c.px, c.pz, 80, 1);
  if (on(T4)) {
    act('Spellcast_Shoot', 0.5, true);
    bolt(h.x, h.y, h.z, c.ax, g + 1, c.az, 0.45, 0.3, '#ffffff');
    streak(h.x, h.y, h.z, c.ax, g + 1, c.az, 0.3, 0.3, ABYSS);
    frame(0.04, '#e8f0ff');
    lines(1);
    sound('cast_lightning', c.px, c.pz, 110, 1);
  }
  // Out along the ground in every direction.
  if (on(T5)) {
    crater(c.ax, c.az, 7);
    frame(0.1, '#ffffff');
    wham(1.7, '#ffffff');
    flash(1);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, '#ffffff');
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 8 + (i % 2) * 3, 0.06);
    });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + rnd(i, 141) * 0.3;
      const d = 16 + rnd(i, 142) * 8;
      bolt(c.ax, g + 0.6, c.az, c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d) + 0.4, c.az + Math.cos(a) * d, 0.4, 0.45 + rnd(i, 143) * 0.3, i % 3 ? '#ffffff' : ABYSS);
    }
    floor('arcs', c.ax, c.az, 12, 0.6, { grow: 3.4, hot: 1, color: ABYSS });
    floor('crackle', c.ax, c.az, 10, 0.7, { grow: 4, hot: 1, color: '#ffffff', rot: 1 });
    card({ tile: 'flare', x: c.ax, y: g + 2, z: c.az, size: 56, grow: 1.3, life: 0.5, hot: 1, color: '#ffffff', hold: 0.45 });
    shock(c.ax, c.az, 46, 0.6, 0, ABYSS);
    shock(c.ax, c.az, 58, 1, 0.08, '#ffffff', 'ring');
    sparks(c.ax, g + 1, c.az, 100, 28, { life: 0.9, size: 0.32, color: '#ffffff', fadeTo: ABYSS, gravity: 3, drag: 1 });
    light(c.ax, g + 3, c.az, 22, 60, 1.2, ABYSS);
    sound('explosion', c.ax, c.az, 150, 1);
    sound('thunder', c.ax, c.az, 150, 1);
    sound('finisher', c.ax, c.az, 150, 1);
    // The ground it crossed: cracked, and glowing through the cracks.
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const d = Math.sqrt(i / 22) * 14;
      floor('crackle', c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d, 6 + rnd(i, 152) * 2.5, c.dur - T5 + 0.5, { rot: a * 3, hot: 0.5, color: EMBER, delay: 0.15, alpha: 0.95 });
      if (i % 2) floor('arcs', c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d, 5, 0.5, { grow: 1.6, rot: a, hot: 1, color: ABYSS });
    }
  }
  if (t > T5 + 0.2) beats(T5 + 0.2, c.dur, 8, (i) => {
    const a = rnd(i, 161) * TAU;
    const d = rnd(i, 162) * 13;
    sparks(c.ax + Math.sin(a) * d, g + 0.3, c.az + Math.cos(a) * d, 8, 2.5, { life: 1.4, size: 0.3, color: '#ffb070', fadeTo: '#5a1408', gravity: -3, drag: 1 });
    fires(c.ax, c.az, 12, 2, i * 5, 2, 0.9, EMBER);
  });
  held(T5);

  // Close before the caster, the halo turning behind; from the side as they're thrown across; low among the spikes;
  // close on the hand; from the side as it's thrust; straight down as the lightning goes out; low and wide over
  // the burning cracks.
  if (t < T1) onMe(0.25 - t * 0.2, 3.6, 0.04, 2, 0.03, 0.62);
  else if (t < T2 - 0.45) camAt(X(c.dist * 0.5, 9), Math.max(g, up(0)) + 6, Z(c.dist * 0.5, 9), X(c.dist * 0.55), g + 1.2, Z(c.dist * 0.55), 10, 0.04);
  else if (t < T3) cam(c.ax, g + 2, c.az, 0.6 + (t - T2) * 0.4, 10, 0.06, 10, -0.06);
  else if (t < T4) onMe(-0.55 + (t - T3) * 0.3, 2.7, 0.02, -3, -0.06, 0.6);
  else if (t < T5) camAt(X(c.dist * 0.45, 9), Math.max(g, up(0)) + 2.6, Z(c.dist * 0.45, 9), X(c.dist * 0.5), g + 1.3, Z(c.dist * 0.5), 4, 0.06);
  else if (t < T5 + 0.75) cam(c.ax, g, c.az, Math.PI + (t - T5) * 0.3, lerp(26, 32, seg(T5, T5 + 0.75)), 1.42, 8, 0);
  else cam(c.ax, g + 2, c.az, Math.PI * 0.62, lerp(15, 24, easeOut(seg(T5 + 0.75, c.dur))), 0.34, 8, 0.04);
}
defineMove('abyssorbs', 'Abyss Orbs', abyssorbs, 5.0, 20, 7.5);
