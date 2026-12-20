/* The great spells, second telling (see spellcuts3.ts): Pyre Beast and Hundredfold Palms, each a scene of this game's
   own making. The lion of fire is ridden, not stood before; the palms are counted out and paid all at once. */
import { act, apart, AX, AZ, beats, camAt, card, chip, clamp01, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, scorch, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, gather, gy, hitFx, onMe, shock, wham } from './moves';
import { fires, floor } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Pyre Beast (fire).

const GOLD = '#ffb02a';
const GOLD_CORE = '#fff2c0';
const EMBER = '#ff5a14';
const ASH = '#1c0805';

const embers = (x: number, y: number, z: number, n: number, speed = 4) => sparks(x, y, z, n, speed, { life: 1.1, size: 0.26, color: GOLD_CORE, fadeTo: EMBER, gravity: -2.5, drag: 1 });

/**
 * Pyre Beast. A hand to the ground, and a ring of fire draws itself round the caster; out of the ring behind them a
 * lion of flame stands up. It lowers its head and they're on its back. It roars; then it runs, and every bound leaves
 * the ground burning. It goes over the foe in one leap, raking them as it passes; the caster leaves its back at the
 * top of that leap and hangs there while it circles them below, faster and faster, its fire drawn up after it into a
 * whirl. The caster comes down the eye of the whirl staff first. Afterward, what's left of the lion is small enough
 * to put its head under their hand before it goes out.
 */
function pyrebeast() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = GOLD;
  c.core = GOLD_CORE;
  const L1 = 0.9; // the ring of fire
  const L2 = 1.2; // the lion stands up
  const L3 = 2.1; // mounted; the roar
  const L4 = 2.9; // the run
  const L5 = 4.5; // the leap over them
  const L6 = 5.2; // it circles; the whirl
  const L7 = 6.6; // the caster comes down
  const L8 = 7.4; // the small flame
  const R = 4.6;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  dark(t < L7 ? 0.7 * sm(seg(0, 0.6)) : 0.7 * (1 - seg(L7 + 0.4, L7 + 1.2)), ASH);
  if (t > 0.25 && t < c.dur - 0.4) apart();

  // The lion: where it is, where it looks, how high its back is.
  let lx: number, lz: number, ly: number, fx: number, fz: number;
  let jaws = 0;
  let rear = 0;
  let shown = 1;
  if (t < L4) {
    lx = X(-3.2);
    lz = Z(-3.2);
    ly = ground(lx, lz) - R * 1.6 * (1 - easeOut(seg(L2, L2 + 0.6)));
    fx = c.ax;
    fz = c.az;
    shown = clamp01(seg(L2, L2 + 0.25));
    jaws = t > L3 ? Math.sin(seg(L3, L4) * Math.PI) : 0;
    rear = t > L3 ? Math.sin(seg(L3, L4) * Math.PI) : 0;
  } else if (t < L5) {
    const k = seg(L4, L5);
    const d = lerp(-3.2, D - 5.5, k * k * 0.4 + k * 0.6);
    lx = X(d);
    lz = Z(d);
    ly = ground(lx, lz) + 1.5 * Math.abs(Math.sin(k * Math.PI * 4));
    fx = c.ax;
    fz = c.az;
  } else if (t < L6) {
    const k = seg(L5, L6);
    lx = X(lerp(D - 5.5, D + 6, k));
    lz = Z(lerp(D - 5.5, D + 6, k));
    ly = ground(lx, lz) + 7 * Math.sin(k * Math.PI);
    fx = X(D + 20);
    fz = Z(D + 20);
    jaws = 0.6;
  } else {
    const k = seg(L6, L7);
    const a = c.yaw + k * k * TAU * 2.2 + k * 1.2;
    const rr = lerp(6, 4.2, k);
    lx = c.ax + Math.sin(a) * rr;
    lz = c.az + Math.cos(a) * rr;
    ly = ground(lx, lz) + 0.6 * Math.abs(Math.sin(k * 30));
    fx = c.ax + Math.sin(a + 1.2) * rr;
    fz = c.az + Math.cos(a + 1.2) * rr;
    shown = 1 - seg(L7 - 0.25, L7);
    jaws = 0.5;
  }
  if (t >= L2 && t < L7) {
    const pr = propTo(0, 'lion', lx, ly, lz, fx, ly, fz, R, shown, GOLD);
    pr.h = jaws;
    pr.k = rear;
    light(lx, ly + R, lz, 7, 22, 0.08, GOLD);
    if (Math.floor(t * 30) % 2 === 0) embers(lx, ly + R * 0.8, lz, 3, 3);
  }
  // The caster: kneeling; up onto its back; riding; off at the top of the leap, hanging; down.
  const HANG = 13;
  if (t < L2 + 0.5) stand(c.px, c.pz, c.yaw);
  else if (t < L3) {
    const k = sm(seg(L2 + 0.5, L3));
    stand(lerp(c.px, lx, k), lerp(c.pz, lz, k), c.yaw, R * 1.02 * k + 2.2 * Math.sin(k * Math.PI));
  } else if (t < L5 + 0.35) stand(lx, lz, c.yaw, ly + R * 1.02 - ground(lx, lz));
  else if (t < L7) {
    const k = easeOut(seg(L5 + 0.35, L6 + 0.2));
    const x = lerp(X(D - 1.5), c.ax, k);
    const z = lerp(Z(D - 1.5), c.az, k);
    stand(x, z, c.yaw, lerp(R + 5.5, HANG, k) + 0.3 * Math.sin(t * 3));
  } else stand(c.ax, c.az, c.yaw, HANG * (1 - easeIn(seg(L7, L7 + 0.28))));
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('Interact', L2 + 0.5, true);
    sound('cast_fire', c.px, c.pz, 70, 1);
  }
  if (t < L1) gather(X(0.5), g0 + 0.4, Z(0.5), 2.5, 2, 0.3, Math.floor(t * 30), GOLD);
  if (t > 0.3 && t < L3) beats(0.3, L3, 34, (i) => {
    const a = c.yaw + Math.PI + (rnd(i, 1) * 2 - 1) * Math.PI * seg(0.3, L1);
    fires(c.px + Math.sin(a) * 2.6, c.pz + Math.cos(a) * 2.6, 0.3, 1, i, 1.1, 0.7, i % 2 ? GOLD : EMBER);
  });
  if (on(L1)) {
    shock(c.px, c.pz, 9, 0.4, 0, GOLD, 'ring');
    sound('gather', c.px, c.pz, 80, 1);
  }
  if (on(L2)) {
    boom(X(-3.2), g0 + 1, Z(-3.2), 7, GOLD, '#3a2218');
    shock(c.px, c.pz, 22, 0.6, 0, EMBER, 'puffRing');
    shake(0.8);
    sound('appear', c.px, c.pz, 120, 1);
    sound('boom', c.px, c.pz, 120, 0.8);
  }
  if (on(L2 + 0.5)) {
    act('Jump_Idle', L3 - L2 - 0.5, true);
    sound('cast_whoosh', c.px, c.pz, 70, 1);
  }
  if (on(L3)) {
    act('Spellcast_Raise', L4 - L3, true);
    shock(lx, lz, 30, 0.7, 0, GOLD_CORE, 'ring');
    shock(lx, lz, 40, 0.9, 0.1, EMBER, 'puffRing');
    embers(lx + sx * 3, ly + R * 1.1, lz + cz * 3, 60, 14);
    shake(1);
    punch(0.6);
    lines(0.7);
    sound('rumble', lx, lz, 130, 1);
    sound('hurt', lx, lz, 130, 0.01);
  }
  if (on(L4)) {
    act('Idle', L5 - L4, true);
    sound('dive', lx, lz, 110, 1);
  }
  // The run: every bound leaves the ground burning.
  if (t > L4 && t < L5) beats(L4, L5, 8, (i) => {
    fires(lx, lz, 1.6, 5, i * 3, 2, 1.6, i % 2 ? GOLD : EMBER);
    scorch(lx, lz, 2.4);
    shock(lx, lz, 9, 0.35, 0, EMBER, 'puffRing');
    embers(lx, ly + 0.5, lz, 14, 6);
    shake(0.5);
    sound('slam', lx, lz, 100, 0.8);
  });
  // The leap: three claws through them as it passes over.
  if (on(L5)) {
    act('Jump_Idle', 2.2, true);
    lines(1);
    sound('swing_heavy', c.ax, c.az, 110, 1);
  }
  if (t > L5 + 0.2 && t < L5 + 0.75) {
    const k = seg(L5 + 0.2, L5 + 0.55);
    for (let i = 0; i < 3; i++) {
      const o = (i - 1) * 1.5;
      ribbon(3 + i, c.ax + cz * o - sx * 5, g + 2.2, c.az - sx * o - cz * 5, c.ax + cz * o - sx * 5 + sx * 10 * k, g + 2.2 - 1.2 * Math.sin(k * Math.PI), c.az - sx * o - cz * 5 + cz * 10 * k, -1.8 * k, 1.1, 1 - seg(L5 + 0.5, L5 + 0.75), i === 1 ? GOLD_CORE : GOLD, cz, 0.25, -sx);
    }
  }
  if (on(L5 + 0.38)) {
    wham(0.9, GOLD_CORE);
    each((v) => {
      chip(v, 0.22);
      hitFx(vx(v), midY(v), vz(v), 2.4, GOLD_CORE);
    });
    fires(c.ax, c.az, 4, 12, 71, 2.4, 2, GOLD);
    sound('hit_heavy', c.ax, c.az, 120, 1);
  }
  // It circles: its fire drawn up after it into a whirl, and those inside lifted.
  if (on(L6)) {
    act('2H_Melee_Idle', 1.4, true);
    sound('cast_wind', c.ax, c.az, 120, 1);
    sound('rumble', c.ax, c.az, 120, 0.8);
  }
  const whirl = easeOut(seg(L6, L7 - 0.2));
  if (t > L6 && t < L7 + 0.2) {
    prop(6, 'twister', c.ax, g, c.az, 4 + 7 * whirl, (1 - seg(L7, L7 + 0.2)) * Math.min(1, whirl * 3), EMBER).h = 4 + 15 * whirl;
    if (Math.floor(t * 30) % 2 === 0) {
      fires(lx, lz, 1.2, 3, Math.floor(t * 30), 2.2, 1.1, GOLD);
      embers(c.ax + (rnd(Math.floor(t * 30), 3) - 0.5) * 7, g + rnd(Math.floor(t * 30), 4) * 12, c.az + (rnd(Math.floor(t * 30), 5) - 0.5) * 7, 4, 5);
    }
    each((v) => chip(v, 0.0025));
  }
  if (t < L6) pin();
  else if (t < L7 + 0.28) each((v, i) => {
    const k = sm(seg(L6, L6 + 0.8));
    const a = (i / Math.max(1, c.victims.length)) * TAU + (t - L6) * (2 + 3 * whirl);
    const d = lerp(Math.hypot(v.hx - c.ax, v.hz - c.az), 2.2 + (i % 2), k);
    hold(v, c.ax + Math.sin(a) * d, lerp(v.hy, g + 2.5 + (i % 3) * 1.4, k), c.az + Math.cos(a) * d, false, (t - L6) * 5 + i);
  });
  if (on(L7)) {
    act('2H_Melee_Attack_Chop', 0.5, true);
    lines(1);
    sound('dive', c.ax, c.az, 130, 1);
  }
  if (on(L7 + 0.28)) {
    wham(1.9, GOLD_CORE);
    flash(1);
    crater(c.ax, c.az, 8);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, GOLD_CORE);
      fling(v, c.ax, c.az, 8 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.1);
    });
    boom(c.ax, g + 2, c.az, 20, GOLD, '#3a2218');
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 50, grow: 1.4, life: 0.5, hot: 1, color: GOLD_CORE, hold: 0.4 });
    shock(c.ax, c.az, 44, 0.7, 0, GOLD_CORE);
    shock(c.ax, c.az, 60, 1, 0.08, EMBER, 'puffRing');
    fires(c.ax, c.az, 9, 22, 91, 2.6, 2.4, GOLD);
    embers(c.ax, g + 2, c.az, 130, 16);
    light(c.ax, g + 5, c.az, 18, 60, 1.2, GOLD);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
    act('Jump_Land', 0.6, true);
  }
  if (t > L7 + 0.28 && t < L7 + 1.4) prop(7, 'pillar', c.ax, g, c.az, 9 * (1 - 0.6 * seg(L7 + 0.28, L7 + 1.4)), 1 - seg(L7 + 0.28, L7 + 1.4), GOLD).h = 34;
  // What's left of it.
  if (on(L8)) act('Interact', c.dur - L8, true);
  if (t > L8 && t < c.dur - 0.1) {
    const k = seg(L8, c.dur - 0.1);
    const pr = propTo(8, 'lion', px + cz * 1.3 + sx * 0.9, g + 0.05, pz - sx * 1.3 + cz * 0.9, px, g, pz, 1.05 * (1 - 0.3 * k), Math.min(1, k * 4) * (1 - seg(0.75, 1) * 1) * (k < 0.75 ? 1 : 1 - (k - 0.75) * 4), GOLD);
    pr.h = 0;
    pr.k = 0.3 * Math.sin(k * Math.PI);
    if (Math.floor(t * 30) % 3 === 0) embers(px + cz * 1.3, g + 0.8, pz - sx * 1.3, 1, 1);
  }
  slow(t < L7 + 0.28 ? 0.03 : lerp(0.12, 0.6, seg(L7 + 0.5, c.dur)));

  // Low on the hand and the ring; before them as it stands up behind; its face, the rider on its mane; beside the
  // run; then in the foe's place as it comes; under the leap; above the circling; up the whirl's eye at the caster
  // coming down; wide; and close, the small flame under their hand.
  if (t < L2) {
    onMe(0.5 - t * 0.25, 3.6, 0.1, 2, 0.03, 0.3);
    key(4, '#ffe2a0');
  } else if (t < L3) camAt(X(7.5, 2.5), g0 + 0.6, Z(7.5, 2.5), X(-1.5), g0 + 2.6 + 1.6 * seg(L2, L3), Z(-1.5), 16, 0.04);
  else if (t < L4) {
    camAt(lx + sx * 9 + cz * 3.5, ly + R * 0.75, lz + cz * 9 - sx * 3.5, lx + sx * 2, ly + R * 0.95, lz + cz * 2, 10, -0.05);
    key(5, '#ffe2a0', 16);
  } else if (t < L4 + 0.85) camAt(lx + cz * 11 + sx * 3, g0 + 1.1, lz - sx * 11 + cz * 3, lx + sx * 2, ly + R * 0.6, lz + cz * 2, 14, 0.04);
  else if (t < L5) camAt(AX(-1.5, 1.2), g + 1.0, AZ(-1.5, 1.2), lx, ly + R * 0.7, lz, 18, -0.06);
  else if (t < L6) camAt(AX(-1, 15), g + 0.9, AZ(-1, 15), c.ax, g + 5.5, c.az, 16, 0.06);
  else if (t < L7 - 0.5) camAt(c.ax - sx * 15, g + 21, c.az - cz * 15, c.ax, g + 2, c.az, 10, (t - L6) * 0.2);
  else if (t < L7 + 0.28) {
    camAt(c.ax + cz * 1.2, g + 0.8, c.az - sx * 1.2, px, up(0.4), pz, 20, 0.1);
    key(4, '#ffe2a0', 16);
  } else if (t < L8) camAt(AX(-14, 10), g + 2, AZ(-14, 10), c.ax, g + 5, c.az, 14, 0.04);
  else {
    camAt(px + sx * 3 + cz * 2.6, g + 0.9, pz + cz * 3 - sx * 2.6, px + cz * 0.6, g + 0.9, pz - sx * 0.6, 3, -0.03);
    key(4, '#ffe2a0');
  }
}
defineMove('pyrebeast', 'Pyre Beast', pyrebeast, 9.0, 20, 9);

// ---------------------------------------------------------------------------------------------------------------------
// Hundredfold Palms (arcane).

const PALM = '#4fc4ff';
const PALM_CORE = '#e8fbff';
const HUSH = '#050a14';

/** A handprint of light left hanging where a palm landed. */
const print = (x: number, y: number, z: number, life: number, salt: number) => {
  card({ tile: 'ring', x, y, z, size: 1 + rnd(salt, 3) * 0.5, life, hot: 1, color: salt % 3 ? PALM : PALM_CORE, alpha: 0.95, spin: 0.6 });
  card({ tile: 'glint', x, y, z, size: 0.7, life, hot: 1, color: PALM_CORE, alpha: 0.9 });
};

/**
 * Hundredfold Palms. A breath, the open hands turning over one another. Then the caster is among the foe: one palm,
 * and it leaves its print hanging in the air where it landed. Two more, round the other side. Four. Eight. They don't
 * strike harder, only more, and every one stays where it was put, until those caught stand inside a shell of a
 * hundred lit hands. The caster steps out of it, turns away, and brings their own two hands together. Every print
 * lands again at once.
 */
function hundredpalms() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PALM;
  c.core = PALM_CORE;
  const H1 = 0.9; // the breath
  const H2 = 1.15; // in: one
  const BEAT = 0.55;
  const H3 = H2 + 4 * BEAT + 0.2; // out of it, back turned
  const H4 = H3 + 1.15; // the hands together
  const SHELL = 3.4;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  dark(t < H4 ? 0.72 * sm(seg(0.1, 0.7)) : 0.72 * (1 - seg(H4 + 0.4, H4 + 1.2)), HUSH);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  // Where the caster stands for each count: a quarter turn further round them every time.
  const beat = Math.max(0, Math.min(3, Math.floor((t - H2) / BEAT)));
  const a0 = Math.atan2(c.px - c.ax, c.pz - c.az);
  const at = (b: number) => ({ x: c.ax + Math.sin(a0 + b * 1.9) * 2.3, z: c.az + Math.cos(a0 + b * 1.9) * 2.3 });
  const out = { x: c.ax + Math.sin(a0) * (SHELL + 3.2), z: c.az + Math.cos(a0) * (SHELL + 3.2) };
  if (t < H1) stand(c.px, c.pz, c.yaw);
  else if (t < H2) stand(lerp(c.px, at(0).x, easeOut(seg(H1, H2))), lerp(c.pz, at(0).z, easeOut(seg(H1, H2))), c.yaw);
  else if (t < H3 - 0.2) {
    const k = easeOut(seg(H2 + beat * BEAT, H2 + beat * BEAT + 0.12));
    const p = at(Math.max(0, beat - 1));
    const q = at(beat);
    const x = beat ? lerp(p.x, q.x, k) : q.x;
    const z = beat ? lerp(p.z, q.z, k) : q.z;
    stand(x, z, Math.atan2(c.ax - x, c.az - z));
  } else {
    const k = easeOut(seg(H3 - 0.2, H3 + 0.1));
    const p = at(3);
    stand(lerp(p.x, out.x, k), lerp(p.z, out.z, k), a0 + Math.PI * (1 - sm(seg(H3, H3 + 0.4))));
  }
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('Spellcasting', H1, true);
    sound('gather', c.px, c.pz, 70, 1);
  }
  if (t < H1) beats(0.15, H1, 3, (i) => floor('ring', c.px, c.pz, 1.6, 0.5, { grow: 3, color: i % 2 ? PALM_CORE : PALM, hot: 0.8 }));
  if (on(H1)) {
    lines(0.8);
    sound('cast_whoosh', c.px, c.pz, 80, 1);
  }
  // The count: 1, 2, 4, 8 palms to a beat, then the rest of the hundred in a rush as they step out.
  const where = (i: number) => {
    const u = rnd(i, 11) * 2 - 1;
    const a = rnd(i, 12) * TAU;
    const r = Math.sqrt(1 - u * u) * SHELL;
    return { x: c.ax + Math.sin(a) * r, y: g + 1.6 + u * SHELL * 0.55 + 1.2, z: c.az + Math.cos(a) * r };
  };
  let made = 0;
  for (let b = 0; b < 4; b++) {
    const n = 1 << b;
    const t0 = H2 + b * BEAT;
    if (t >= t0 + 0.1) beats(t0 + 0.1, t0 + BEAT - 0.05, n, (i) => {
      const w = where(made + i);
      print(w.x, w.y, w.z, H4 - st.t + 0.05, made + i);
      card({ tile: 'flare', x: w.x, y: w.y, z: w.z, size: 1.6, life: 0.14, hot: 1, color: PALM_CORE });
      const v = V(made + i);
      if (v) {
        chip(v, 0.03);
        if (i % 2 === 0) hitFx(vx(v), midY(v), vz(v), 1.2, PALM_CORE);
      }
      shake(0.25);
      sound('hit', c.ax, c.az, 90, 0.8);
    });
    if (on(t0)) act(b % 2 ? 'Unarmed_Melee_Attack_Punch_B' : 'Unarmed_Melee_Attack_Punch_A', BEAT, true);
    made += n;
  }
  if (t > H3 - 0.2 && t < H3 + 0.5) beats(H3 - 0.2, H3 + 0.5, 85, (i) => {
    const w = where(15 + i);
    print(w.x, w.y, w.z, H4 - st.t + 0.05, 15 + i);
    if (i % 6 === 0) sound('hit', c.ax, c.az, 90, 0.5);
    if (i % 8 === 0) each((v) => chip(v, 0.01));
  });
  if (on(H3 - 0.2)) lines(0.7);
  if (on(H3 + 0.1)) {
    act('Spellcasting', H4 - H3, true);
    sound('shimmer', c.ax, c.az, 100, 1);
  }
  if (t < H4) pin();
  if (on(H4)) {
    act('Blocking', 0.8, true);
    wham(1.8, PALM_CORE);
    flash(0.9);
    // Every print lands again: in from the shell to those at its heart.
    for (let i = 0; i < 100; i += 2) {
      const w = where(i);
      sparks(w.x, w.y, w.z, 3, 0.5, { life: 0.22, size: 0.3, color: PALM_CORE, fadeTo: PALM, drag: 0, vx: (c.ax - w.x) / 0.22, vy: (g + 2 - w.y) / 0.22, vz: (c.az - w.z) / 0.22 });
    }
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, PALM_CORE);
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 8 + (i % 2) * 3, 0.1);
    });
    for (let i = 0; i < 3; i++) card({ tile: 'ring', x: c.ax, y: g + 2.5, z: c.az, size: SHELL * 2, grow: 2.2 + i, life: 0.4 + i * 0.12, delay: i * 0.05, hot: 1, color: i % 2 ? PALM : PALM_CORE });
    card({ tile: 'flare', x: c.ax, y: g + 2.5, z: c.az, size: 36, grow: 1.3, life: 0.45, hot: 1, color: '#ffffff', hold: 0.4 });
    shock(c.ax, c.az, 36, 0.7, 0, PALM_CORE);
    shock(c.ax, c.az, 48, 1, 0.08, PALM, 'puffRing');
    crater(c.ax, c.az, 5);
    light(c.ax, g + 3, c.az, 16, 45, 1.2, PALM);
    sound('clang_big', px, pz, 90, 1);
    sound('explosion', c.ax, c.az, 130, 0.9);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > H4 && t < H4 + 1) prop(0, 'dome', c.ax, g, c.az, SHELL * 2 + 9 * easeOut(seg(H4, H4 + 1)), 0.8 * (1 - seg(H4, H4 + 1)), PALM);
  if (on(H4 + 0.9)) act('Idle', 1.2, true);
  slow(t < H4 ? 0.03 : lerp(0.12, 0.6, seg(H4 + 0.3, c.dur)));

  // In profile for the breath; then a cut to each count: tight behind the hand for one, across the foe for two, from
  // above for four, circling low for eight; out with them as the shell fills; the face over the joined hands; wide.
  if (t < H2) {
    camAt(px + cz * 3.4 + sx * 0.6, up(0.6), pz - sx * 3.4 + cz * 0.6, px, up(0.6), pz, 4, 0.03);
    key(4, '#dff0ff');
  } else if (t < H3 - 0.2) {
    const ox = Math.sin(st.p.yaw);
    const oz = Math.cos(st.p.yaw);
    if (beat === 0) {
      camAt(px - ox * 2.2 + oz * 1.3, up(0.85), pz - oz * 2.2 - ox * 1.3, c.ax, g + 1.5, c.az, 8, 0.05);
      key(4, '#dff0ff');
    } else if (beat === 1) camAt(c.ax + oz * 6.5, g + 1.3, c.az - ox * 6.5, c.ax, g + 1.6, c.az, 10, -0.05);
    else if (beat === 2) camAt(c.ax - sx * 3, g + 11, c.az - cz * 3, c.ax, g + 1, c.az, 10, (t - H2) * 0.3);
    else camAt(c.ax + Math.sin(a0 + 2.4 + (t - H2) * 1.2) * 8, g + 0.9, c.az + Math.cos(a0 + 2.4 + (t - H2) * 1.2) * 8, c.ax, g + 2.2, c.az, 14, 0.06);
  } else if (t < H3 + 0.5) camAt(out.x + Math.sin(a0) * 4 + Math.cos(a0) * 3, g + 1.1, out.z + Math.cos(a0) * 4 - Math.sin(a0) * 3, c.ax, g + 2.6, c.az, 14, -0.04);
  else if (t < H4) {
    camAt(px + Math.sin(a0) * 2.5 + Math.cos(a0) * 0.9, up(0.72), pz + Math.cos(a0) * 2.5 - Math.sin(a0) * 0.9, px, up(0.7), pz, lerp(8, 3, sm(seg(H3 + 0.5, H4))), 0.04);
    key(4.5, '#dff0ff');
  } else camAt(out.x + Math.sin(a0) * 4.5 - Math.cos(a0) * 2.5, g + 0.7, out.z + Math.cos(a0) * 4.5 + Math.sin(a0) * 2.5, lerp(px, c.ax, 0.6), g + 3, lerp(pz, c.az, 0.6), 16, 0.04);
}
defineMove('hundredpalms', 'Hundredfold Palms', hundredpalms, 6.7, 14, 6);
