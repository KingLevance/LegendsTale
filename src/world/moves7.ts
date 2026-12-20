/* The scythe's Crimson Requiem and the Demon Sword's three moves (Blood Eclipse, Rend Reality, Heavenbreak), each a
   scene of this game's own making with the caster in it throughout. See moves.ts for how a move reads. */
import { act, apart, AX, AZ, beats, blaze, bolt, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, tumble, up, vanish, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, gy, hitFx, onMe, shock, wham } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Gravewind Scythe: Crimson Requiem.

const CRIMSON = '#ff2a4a';
const CRIMSON_CORE = '#ffd6de';
const WINE = '#16020a';

/** Petals of red thrown off a point. */
const petals = (x: number, y: number, z: number, n: number, speed: number, life = 1.2) => sparks(x, y, z, n, speed, { life, size: 0.28, color: CRIMSON_CORE, fadeTo: CRIMSON, gravity: 3, drag: 1.4 });

/**
 * Crimson Requiem. The scythe's point is drawn along the ground, slowly, and stood upright; a toll goes out from it
 * like a bell's and the light turns to wine. Three more tolls: on each the reaper is simply somewhere else, beside
 * one of the foe, the stroke already made, a red arc hanging where it passed and whoever it passed through held still
 * in the air. Then up, high, turning over and over with the blade out, a wheel; and down through the middle of them.
 * Only when the scythe is in the ground do the three arcs open.
 */
function harvest() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = CRIMSON;
  c.core = CRIMSON_CORE;
  const Q1 = 1.0; // the scythe stood upright: the first toll
  const Q2 = 1.7; // three tolls, three strokes
  const TOLL = 0.62;
  const Q3 = Q2 + 3 * TOLL; // up: the wheel
  const Q4 = Q3 + 1.2; // down through them
  const Q5 = Q4 + 0.35; // the arcs open
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  dark(t < Q5 ? 0.75 * sm(seg(Q1, Q1 + 0.4)) : 0.75 * (1 - seg(Q5 + 0.4, Q5 + 1.2)), WINE);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  // Where each stroke is made: beside one of those caught, a third of the way round from the last.
  const a0 = Math.atan2(c.px - c.ax, c.pz - c.az);
  const spot = (i: number) => {
    const v = V(i);
    const a = a0 + 1 + i * 2.1;
    const x = v ? v.hx : c.ax;
    const z = v ? v.hz : c.az;
    return { x: x + Math.sin(a) * 1.7, z: z + Math.cos(a) * 1.7, vx: x, vz: z, a };
  };
  const n = Math.max(0, Math.min(2, Math.floor((t - Q2) / TOLL)));
  const HIGH = 11;
  if (t < Q2) stand(X(1.6 * sm(seg(0.1, Q1 - 0.1))), Z(1.6 * sm(seg(0.1, Q1 - 0.1))), c.yaw);
  else if (t < Q3) {
    const s = spot(n);
    stand(s.x, s.z, s.a + Math.PI);
    if (t - (Q2 + n * TOLL) < 0.05) vanish();
  } else if (t < Q4) {
    const k = seg(Q3, Q4);
    const s = spot(2);
    stand(lerp(s.x, c.ax, sm(k)), lerp(s.z, c.az, sm(k)), c.yaw, HIGH * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5) * (1 - easeIn(seg(Q4 - 0.3, Q4))));
    tumble(easeIn(seg(Q3 + 0.15, Q4)) * TAU * 4);
  } else stand(c.ax, c.az, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  blaze(t > Q1 ? 1 : seg(0, Q1));
  if (on(0)) {
    act('Walking_A', Q1 - 0.15, true);
    sound('swing', c.px, c.pz, 60, 0.7);
  }
  // The point drawn along the ground.
  if (t < Q1 - 0.1 && Math.floor(t * 30) % 2 === 0) {
    sparks(px + sx * 0.9 + cz * 0.5, g0 + 0.1, pz + cz * 0.9 - sx * 0.5, 3, 3, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: CRIMSON, gravity: 8, drag: 1 });
    floor('trace', px + sx * 0.9 + cz * 0.5, pz + cz * 0.9 - sx * 0.5, 0.9, Q5 - t, { color: CRIMSON, hot: 0.8, rot: -c.yaw });
  }
  const toll = (x: number, z: number, k: number) => {
    shock(x, z, 30 * k, 0.9, 0, CRIMSON_CORE, 'ring');
    shock(x, z, 44 * k, 1.2, 0.1, CRIMSON, 'ring');
    shake(0.4 * k);
    sound('clang_big', x, z, 120, 0.8 * k);
  };
  if (on(Q1 - 0.1)) act('2H_Melee_Idle', Q2 - Q1 + 0.1, true);
  if (on(Q1)) {
    toll(px, pz, 1);
    petals(px, up(0.6), pz, 40, 6);
    sound('cast_dark', px, pz, 90, 1);
  }
  // The three strokes.
  for (let i = 0; i < 3; i++) {
    const at = Q2 + i * TOLL;
    if (t < at) continue;
    const s = spot(i);
    const open = seg(Q5, Q5 + 0.3);
    const lay = i * 0.5 - 0.5;
    ribbon(3 + i, s.vx, g + 1.4, s.vz, s.vx + Math.sin(s.a + 2.6) * 2.6, g + 1.4 + lay * 0.6, s.vz + Math.cos(s.a + 2.6) * 2.6, -4.6 * easeOut(seg(at, at + 0.14)), 0.5 + 1.6 * open, 1 - seg(Q5 + 0.15, Q5 + 0.45), i === 1 ? CRIMSON_CORE : CRIMSON, lay * 0.5, 1, 0);
    if (on(at)) {
      act(i % 2 ? '2H_Melee_Attack_Spin' : '2H_Melee_Attack_Slice', TOLL, true);
      toll(s.x, s.z, 0.6);
      petals(s.vx, g + 1.4, s.vz, 30, 9);
      card({ tile: 'flare', x: s.vx, y: g + 1.4, z: s.vz, size: 5, life: 0.16, hot: 1, color: CRIMSON_CORE });
      const v = V(i);
      if (v && i < c.victims.length) chip(v, 0.12);
      lines(0.6);
      sound('swing_heavy', s.x, s.z, 100, 1);
      sound('hit', s.vx, s.vz, 100, 1);
    }
  }
  // Those caught: once the stroke's been through them, held still a little off the ground.
  each((v, i) => {
    const at = Q2 + (i % 3) * TOLL;
    if (t < Q5) hold(v, v.hx, v.hy + (t > at ? 1.1 * easeOut(seg(at, at + 0.2)) : 0), v.hz, false, t > at ? 0.4 + i : 0);
  });
  // The wheel.
  if (on(Q3)) {
    act('2H_Melee_Attack_Spinning', Q4 - Q3, true);
    shock(px, pz, 10, 0.4, 0, CRIMSON, 'ring');
    sound('cast_whoosh', px, pz, 90, 1);
  }
  if (t > Q3 + 0.15 && t < Q4) {
    const spin = easeIn(seg(Q3 + 0.15, Q4)) * TAU * 4;
    ribbon(6, px, up(0.5), pz, px + sx * 2.3 * Math.cos(spin), up(0.5) + 2.3 * Math.sin(spin), pz + cz * 2.3 * Math.cos(spin), -5.4, 0.9, 1, CRIMSON_CORE, cz, 0, -sx);
    if (Math.floor(t * 30) % 2 === 0) petals(px, up(0.5), pz, 4, 5, 0.8);
  }
  if (on(Q4 - 0.3)) {
    lines(1);
    sound('dive', c.ax, c.az, 120, 1);
  }
  if (on(Q4)) {
    act('2H_Melee_Attack_Chop', 0.6, true);
    wham(1.1, CRIMSON_CORE);
    crater(c.ax, c.az, 5);
    shock(c.ax, c.az, 22, 0.5, 0, CRIMSON_CORE, 'ring');
    petals(c.ax, g + 0.5, c.az, 70, 12);
    for (let i = -3; i <= 3; i++) card({ tile: 'column', x: c.ax + sx * i * 2, y: g, z: c.az + cz * i * 2, size: 2.2, tall: 3.5, life: 0.45, delay: Math.abs(i) * 0.04, face: 'stand', hot: 1, color: i % 2 ? CRIMSON : CRIMSON_CORE });
    each((v) => chip(v, 0.12));
    sound('slam', c.ax, c.az, 120, 1);
  }
  if (on(Q5)) {
    wham(1.8, CRIMSON_CORE);
    flash(0.9);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, CRIMSON_CORE);
      card({ tile: 'cross', x: vx(v), y: midY(v), z: vz(v), size: 7, life: 0.4, hot: 1, color: CRIMSON_CORE, rot: i });
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 8 + (i % 2) * 3, 0.1);
    });
    toll(c.ax, c.az, 1.2);
    card({ tile: 'flare', x: c.ax, y: g + 2, z: c.az, size: 40, grow: 1.3, life: 0.45, hot: 1, color: CRIMSON_CORE, hold: 0.4 });
    petals(c.ax, g + 2, c.az, 130, 16, 2.2);
    light(c.ax, g + 3, c.az, 16, 45, 1.2, CRIMSON);
    sound('explosion', c.ax, c.az, 130, 0.9);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (on(Q5 + 0.7)) act('2H_Melee_Idle', 1.5, true);
  // Petals, coming down like snow.
  if (t > Q5 + 0.2) beats(Q5 + 0.2, c.dur, 12, (i) => sparks(c.ax + (rnd(i, 1) - 0.5) * 16, g + 7 + rnd(i, 2) * 4, c.az + (rnd(i, 3) - 0.5) * 16, 10, 1, { life: 2, size: 0.26, color: CRIMSON_CORE, fadeTo: CRIMSON, gravity: 2.5, drag: 1.5 }));
  slow(t < Q5 ? 0.03 : lerp(0.12, 0.6, seg(Q5 + 0.3, c.dur)));

  // At the ground, on the point as it's drawn; low before the reaper as the toll goes out; a cut to each stroke (beside
  // it, before it, above it); under the wheel; beside the fall; and close, behind the scythe in the ground.
  if (t < Q1 - 0.1) {
    camAt(px + sx * 2.6 + cz * 2, g0 + 0.3, pz + cz * 2.6 - sx * 2, px + sx * 0.7, g0 + 0.5, pz + cz * 0.7, 6, 0.04);
    key(3.5, '#ffe0e6');
  } else if (t < Q2) {
    onMe(0.25, 4.4 + (t - Q1) * 1.2, 0.02, 6, -0.03, 0.55);
    key(4, '#ffe0e6');
  } else if (t < Q3) {
    const s = spot(n);
    if (n === 0) camAt(s.vx + Math.sin(s.a + 1.6) * 5.5, g + 1.2, s.vz + Math.cos(s.a + 1.6) * 5.5, s.vx, g + 1.4, s.vz, 10, 0.06);
    else if (n === 1) camAt(s.x + Math.sin(s.a) * 3.4, g + 0.6, s.z + Math.cos(s.a) * 3.4, s.vx, g + 1.6, s.vz, 12, -0.08);
    else camAt(c.ax + sx * 3, g + 12, c.az + cz * 3, c.ax, g + 1, c.az, 12, 0.3);
    key(4, '#ffe0e6', 12);
  } else if (t < Q4 - 0.3) {
    camAt(AX(-7, 3.5), g + 0.7, AZ(-7, 3.5), px, up(0.5), pz, 14, 0.06);
    key(4, '#ffe0e6', 16);
  } else if (t < Q5) camAt(AX(-2, 11), g + 1.6, AZ(-2, 11), c.ax, g + 2.2, c.az, 14, -0.04);
  else if (t < Q5 + 0.7) camAt(AX(-12, 8), g + 2, AZ(-12, 8), c.ax, g + 3, c.az, 14, 0.04);
  else {
    camAt(px + sx * 3 + cz * 1.6, g + 0.8, pz + cz * 3 - sx * 1.6, px, up(0.6), pz, 6, -0.03);
    key(4, '#ffe0e6');
  }
}
defineMove('harvest', 'Crimson Requiem', harvest, 7.6, 16, 7);

// ---------------------------------------------------------------------------------------------------------------------
// The Demon Sword.

const BLOOD = '#ff2438';
const BLOOD_CORE = '#ffd0d4';
const VOID = '#2a0006';
const SOOT = '#0c0406';

const cinders = (x: number, y: number, z: number, n: number, speed = 2.2) => sparks(x, y, z, n, speed, { life: 1.3, size: 0.26, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -1.6, drag: 1.2 });

/**
 * Blood Eclipse (the sword's special move). The wings open and the caster goes up, straight, until they're a small
 * dark shape against a sun that has gone black behind them. The sword is raised into it and the black runs down into
 * the blade, which grows to meet it: a blade longer than a tower, held in two hands. They fold the wings and fall
 * with it point first. It stands in the ground with the caster crouched on its hilt, and for a breath nothing else
 * happens. Then it breaks.
 */
function bloodeclipse() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const D1 = 0.7; // the wings; up
  const D2 = 2.3; // before the black sun: the blade raised
  const D3 = 3.9; // the fall
  const D4 = 4.5; // it stands in the ground
  const D5 = 5.5; // it breaks
  const HIGH = 17;
  const LEN = 15;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  dark(t < D5 ? 0.85 * sm(seg(D1, D2)) : 0.85 * (1 - seg(D5 + 0.4, D5 + 1.2)), VOID);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  const rise = easeOut(seg(D1, D2));
  const fall = easeIn(seg(D3, D4));
  const off = t < D5 ? 0 : sm(seg(D5, D5 + 0.9));
  if (t < D3) stand(lerp(c.px, lerp(c.px, c.ax, 0.45), rise), lerp(c.pz, lerp(c.pz, c.az, 0.45), rise), c.yaw, HIGH * rise);
  else if (t < D5) stand(lerp(lerp(c.px, c.ax, 0.45), c.ax, fall), lerp(lerp(c.pz, c.az, 0.45), c.az, fall), c.yaw, lerp(HIGH, LEN * 0.9, fall));
  else stand(lerp(c.ax, c.ax - sx * 5, off), lerp(c.az, c.az - cz * 5, off), c.yaw, LEN * 0.9 * (1 - off) + 2.5 * Math.sin(off * Math.PI));
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('2H_Melee_Idle', D1, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (t < D1) gather(c.px, up(0.6), c.pz, 3, 2, 0.3, Math.floor(t * 30), BLOOD);
  if (on(D1)) {
    act('Jump_Idle', D2 - D1, true);
    shock(c.px, c.pz, 16, 0.5, 0, BLOOD, 'puffRing');
    cinders(c.px, g0 + 0.5, c.pz, 40, 8);
    shake(0.6);
    lines(0.8);
    sound('cast_whoosh', c.px, c.pz, 90, 1);
  }
  if (t > D1 && t < D2 && Math.floor(t * 30) % 2 === 0) cinders(px, up(0.2), pz, 3, 2);
  // The black sun, behind them as seen from the field.
  if (t > D1 + 0.5 && t < D5) prop(0, 'eclipse', px - sx * 16, g0 + HIGH + 3, pz - cz * 16, 15, sm(seg(D1 + 0.5, D2)) * (1 - seg(D4, D4 + 0.5)), BLOOD);
  if (on(D2)) {
    act('Spellcast_Raise', D3 - D2, true);
    sound('charge', px, pz, 120, 1);
    sound('rumble', px, pz, 120, 0.8);
  }
  // The blade: grown up out of the sword toward the sun; then carried down point first; then standing in the ground.
  const grown = sm(seg(D2 + 0.1, D3 - 0.3));
  if (t > D2 + 0.1 && t < D5) {
    if (t < D3) propTo(1, 'greatblade', px + sx * 0.5, up(0.9), pz + cz * 0.5, px + sx * 0.5, up(0.9) + LEN * grown, pz + cz * 0.5, 1, Math.min(1, grown * 4), BLOOD).h = c.yaw + Math.PI / 2;
    else {
      const tip = lerp(up(0.5) - 2, g - 1.5, fall);
      propTo(1, 'greatblade', px, tip + LEN, pz, px, tip, pz, 1, 1, BLOOD).h = c.yaw + Math.PI / 2;
    }
    if (t < D3 && Math.floor(t * 30) % 2 === 0) bolt(px - sx * 16 + (rnd(Math.floor(t * 30), 1) - 0.5) * 8, g0 + HIGH + 3 + (rnd(Math.floor(t * 30), 2) - 0.5) * 8, pz - cz * 16, px + sx * 0.5, up(0.9) + LEN * grown, pz + cz * 0.5, 0.18, 0.12, BLOOD_CORE);
  }
  if (on(D3)) {
    act('2H_Melee_Attack_Chop', D4 - D3 + 0.2, true);
    lines(1);
    punch(0.6);
    sound('dive', c.ax, c.az, 130, 1);
  }
  if (t < D4) pin();
  else if (t < D5) each((v, i) => hold(v, v.hx, v.hy + 0.6 + 0.2 * Math.sin(t * 9 + i), v.hz, false, 0.3 * i));
  if (on(D4)) {
    act('Jump_Land', D5 - D4, true);
    wham(1.3, BLOOD_CORE);
    crater(c.ax, c.az, 6);
    shock(c.ax, c.az, 34, 0.6, 0, BLOOD_CORE);
    shock(c.ax, c.az, 46, 0.9, 0.08, BLOOD, 'puffRing');
    floor('ragged', c.ax, c.az, 12, D5 - D4 + 1.5, { grow: 1.3, color: BLOOD, hot: 0.9 });
    cinders(c.ax, g + 1, c.az, 80, 12);
    each((v) => {
      chip(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 2, BLOOD_CORE);
    });
    sound('slam', c.ax, c.az, 130, 1);
    sound('hit_heavy', c.ax, c.az, 130, 1);
  }
  if (t > D4 && t < D5) {
    beats(D4 + 0.2, D5, 8, (i) => {
      const a = rnd(i, 5) * TAU;
      bolt(c.ax, g + 1 + rnd(i, 6) * 8, c.az, c.ax + Math.sin(a) * 7, g + 0.2, c.az + Math.cos(a) * 7, 0.16, 0.14, BLOOD_CORE);
    });
    shake(0.25 + 0.5 * seg(D4, D5));
  }
  if (on(D5)) {
    act('Jump_Idle', 0.9, true);
    wham(1.9, BLOOD_CORE);
    flash(1);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, BLOOD_CORE);
      fling(v, c.ax, c.az, 8 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: g + 6, z: c.az, size: 50, grow: 1.4, life: 0.5, hot: 1, color: BLOOD_CORE, hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: g + 4, z: c.az, size: 26, life: 0.8, hot: 1, color: BLOOD });
    shock(c.ax, c.az, 48, 0.7, 0, BLOOD_CORE);
    shock(c.ax, c.az, 62, 1, 0.08, BLOOD, 'puffRing');
    cinders(c.ax, g + 6, c.az, 130, 14);
    light(c.ax, g + 6, c.az, 18, 60, 1.2, BLOOD);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t >= D5 && t < D5 + 1.1) prop(2, 'shards', c.ax, g + 6, c.az, 9, 1 - seg(D5 + 0.6, D5 + 1.1), BLOOD).h = easeOut(seg(D5, D5 + 1.1));
  if (on(D5 + 0.9)) act('Jump_Land', 0.6, true);
  slow(t < D5 ? 0.03 : lerp(0.12, 0.6, seg(D5 + 0.3, c.dur)));

  // Low before them as the wings open; from the field as they go up and the sun goes black; close, the raised sword;
  // from under the blade as it grows; beside the fall; the caster on the hilt, close; and wide as it breaks.
  if (t < D1) {
    onMe(0.3, 3.8, 0.05, 2, 0.03, 0.5);
    key(4, '#ffd8dc');
  } else if (t < D2) camAt(X(3, 8.5), g0 + 0.7, Z(3, 8.5), px, up(0.4), pz, 16, 0.05);
  else if (t < D2 + 0.7) {
    camAt(px + sx * 3.4 + cz * 1.4, up(0.4), pz + cz * 3.4 - sx * 1.4, px, up(0.75), pz, 4, -0.04);
    key(4.5, '#ffd8dc');
  } else if (t < D3) camAt(px + sx * 10 + cz * 4, up(0) - 6, pz + cz * 10 - sx * 4, px, up(0.9) + LEN * 0.45 * grown, pz, 18, 0.06);
  else if (t < D4) camAt(AX(-3, 17), g + 2, AZ(-3, 17), px, lerp(up(0.5) + 3, g + 6, fall), pz, 16, -0.05);
  else if (t < D5) {
    camAt(c.ax + sx * 5 + cz * 2.5, g + LEN * 0.9 + 1.5, c.az + cz * 5 - sx * 2.5, c.ax, g + LEN * 0.9 + 0.9, c.az, 6, 0.04);
    key(5, '#ffd8dc', 14);
  } else camAt(AX(-15, 9), g + 2, AZ(-15, 9), c.ax, g + 6, c.az, 14, 0.04);
}
defineMove('bloodeclipse', 'Blood Eclipse', bloodeclipse, 7.3, 18, 8);

/**
 * Rend Reality (a spell). Three cuts, the caster stepping round the foe between them, each left hanging in the air as
 * a slit of red. The sword is turned point down and let go; it stops a hand above the ground. The slits open. Out of
 * each comes a hand of shadow, and each takes hold of whoever's nearest and begins to draw them in. The caster takes
 * the sword out of the air. The slits shut.
 */
function riftrend() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const R1 = 0.5; // three cuts
  const CUT = 0.5;
  const R2 = R1 + 3 * CUT; // the sword let go
  const R3 = R2 + 0.8; // the slits open; the hands
  const R4 = R3 + 2.0; // the sword taken back: they shut
  const RING = 6.5;
  const a0 = Math.atan2(c.px - c.ax, c.pz - c.az);
  dark(t < R4 ? 0.8 * sm(seg(0.1, R1 + 0.5)) : 0.8 * (1 - seg(R4 + 0.4, R4 + 1.2)), SOOT);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  // Where each cut is made, and where its slit hangs.
  const at = (i: number) => {
    const a = a0 + i * (TAU / 3);
    return { x: c.ax + Math.sin(a) * (RING + 1.8), z: c.az + Math.cos(a) * (RING + 1.8), sx: c.ax + Math.sin(a + 0.5) * RING, sz: c.az + Math.cos(a + 0.5) * RING, a };
  };
  const n = Math.max(0, Math.min(2, Math.floor((t - R1) / CUT)));
  const home = at(3);
  if (t < R1) stand(lerp(c.px, at(0).x, sm(seg(0, R1))), lerp(c.pz, at(0).z, sm(seg(0, R1))), c.yaw);
  else if (t < R2) {
    const k = easeOut(seg(R1 + n * CUT, R1 + n * CUT + 0.14));
    const p = at(Math.max(0, n - 1));
    const q = at(n);
    stand(n ? lerp(p.x, q.x, k) : q.x, n ? lerp(p.z, q.z, k) : q.z, Math.atan2(q.sx - q.x, q.sz - q.z));
  } else {
    const k = sm(seg(R2, R2 + 0.5));
    const p = at(2);
    stand(lerp(p.x, home.x, k), lerp(p.z, home.z, k), Math.atan2(c.ax - home.x, c.az - home.z));
  }
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('Running_B', R1, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  const open = t < R4 ? easeOut(seg(R3, R3 + 0.5)) : 1 - easeIn(seg(R4, R4 + 0.16));
  for (let i = 0; i < 3; i++) {
    const t0 = R1 + i * CUT;
    if (t < t0 + 0.08 || t > R4 + 0.3) continue;
    const s = at(i);
    const y = g + 3.2;
    const pr = prop(3 + i, 'tear', s.sx, y, s.sz, 5.2 * easeOut(seg(t0 + 0.08, t0 + 0.22)), 1 - seg(R4 + 0.16, R4 + 0.3), BLOOD);
    pr.h = open;
    pr.k = (i - 1) * 0.5;
    pr.m = 0.5 * open;
    if (on(t0 + 0.08)) {
      card({ tile: 'crescent', x: s.sx, y, z: s.sz, size: 6, stretch: 2, life: 0.2, hot: 1, color: BLOOD_CORE, rot: (i - 1) * 0.5 + Math.PI / 2 });
      cinders(s.sx, y, s.sz, 20, 5);
      shake(0.35);
      sound('swing_heavy', s.sx, s.sz, 100, 1);
    }
    // The hand out of it, and whoever it takes.
    if (t > R3 + 0.2 && t < R4 + 0.16) {
      const v = V(i);
      const reach = easeOut(seg(R3 + 0.2, R3 + 0.7));
      const hx = v && i < c.victims.length ? vx(v) : c.ax;
      const hz = v && i < c.victims.length ? vz(v) : c.az;
      const hy = v && i < c.victims.length ? midY(v) : g + 1.5;
      const cl = propTo(6 + i, 'claw', s.sx, y, s.sz, lerp(s.sx, hx, reach), lerp(y, hy, reach), lerp(s.sz, hz, reach), 2.2, 1, SOOT);
      cl.h = 2.2;
      cl.m = i % 2 ? 1 : -1;
      cl.k = seg(R3 + 0.7, R4);
      cl.nx = 0;
      cl.ny = -1;
      cl.nz = 0;
    }
    if (on(t0)) act(i % 2 ? '1H_Melee_Attack_Slice_Horizontal' : '1H_Melee_Attack_Stab', CUT, true);
  }
  if (on(R2)) {
    act('Idle', R3 - R2, true);
    sound('shimmer', px, pz, 90, 1);
  }
  // The sword, let go: point down, a hand over the ground (a short blade of light stands in for it).
  if (t > R2 + 0.3 && t < R4) {
    const bx = px + Math.sin(st.p.yaw) * 1.1;
    const bz = pz + Math.cos(st.p.yaw) * 1.1;
    propTo(9, 'blade', bx, ground(bx, bz) + 1.9 + 0.06 * Math.sin(t * 4), bz, bx, ground(bx, bz) + 0.25, bz, 0.3, 1, BLOOD);
    floor('ring', bx, bz, 1.4 + 0.3 * Math.sin(t * 6), 0.1, { color: BLOOD, hot: 0.8 });
  }
  if (on(R3)) {
    wham(0.7, BLOOD_CORE);
    act('Spellcast_Raise', R4 - R3 - 0.3, true);
    shock(c.ax, c.az, 30, 0.7, 0, BLOOD, 'ring');
    sound('appear', c.ax, c.az, 120, 1);
    sound('rumble', c.ax, c.az, 120, 0.9);
  }
  // Those caught: held; then drawn, each toward the slit whose hand has them.
  each((v, i) => {
    if (t < R3 + 0.7) hold(v, v.hx, v.hy, v.hz);
    else if (t < R4 + 0.16) {
      const s = at(i % 3);
      const k = easeIn(seg(R3 + 0.7, R4)) * 0.75;
      hold(v, lerp(v.hx, s.sx, k), lerp(v.hy, g + 2.2, k), lerp(v.hz, s.sz, k), false, k * 2, 1 - 0.3 * k);
    }
  });
  if (t > R3 + 0.7 && t < R4) {
    beats(R3 + 0.7, R4, 12, (i) => {
      each((v) => chip(v, 0.02));
      const v = V(i);
      if (v) cinders(vx(v), midY(v), vz(v), 6, 3);
    });
    shake(0.2 + 0.3 * seg(R3 + 0.7, R4));
  }
  if (on(R4 - 0.3)) act('Interact', 0.5, true);
  if (on(R4)) {
    lines(1);
    sound('block', px, pz, 90, 1);
  }
  if (on(R4 + 0.16)) {
    wham(1.9, BLOOD_CORE);
    flash(1);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, BLOOD_CORE);
      fling(v, at(i % 3).sx, at(i % 3).sz, 9 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.1);
    });
    for (let i = 0; i < 3; i++) {
      const s = at(i);
      card({ tile: 'flare', x: s.sx, y: g + 3.2, z: s.sz, size: 20, grow: 1.3, life: 0.4, hot: 1, color: BLOOD_CORE });
      card({ tile: 'lance', x: s.sx, y: g + 3.2, z: s.sz, size: 1.2, tall: 9, life: 0.35, hot: 1, color: BLOOD_CORE, rot: (i - 1) * 0.5 });
      cinders(s.sx, g + 3.2, s.sz, 50, 10);
    }
    shock(c.ax, c.az, 44, 0.7, 0, BLOOD_CORE);
    shock(c.ax, c.az, 58, 1, 0.08, BLOOD, 'puffRing');
    crater(c.ax, c.az, 6);
    light(c.ax, g + 3, c.az, 16, 50, 1.2, BLOOD);
    sound('clang_big', c.ax, c.az, 130, 1);
    sound('explosion', c.ax, c.az, 130, 0.9);
    sound('finisher', c.ax, c.az, 130, 1);
    act('Idle', 1.5, true);
  }
  slow(t < R4 + 0.16 ? 0.03 : lerp(0.12, 0.6, seg(R4 + 0.5, c.dur)));

  // Beside the first cut; beside the second, from the other hand; above the third; close on the sword hanging; wide as they open; on a
  // hand as it takes hold; the caster's hand going to the hilt; and wide as they shut.
  const s = at(n);
  if (t < R2) {
    if (n === 0) camAt(s.sx + Math.sin(s.a + 1.9) * 6, g + 1.2, s.sz + Math.cos(s.a + 1.9) * 6, s.sx, g + 2.6, s.sz, 12, 0.06);
    else if (n === 1) camAt(s.sx + Math.sin(s.a - 1.9) * 6, g + 2, s.sz + Math.cos(s.a - 1.9) * 6, s.sx, g + 2.6, s.sz, 12, -0.06);
    else camAt(c.ax + Math.sin(a0) * 4, g + 15, c.az + Math.cos(a0) * 4, c.ax, g + 1, c.az, 12, 0.2);
    key(3.5, '#ffd8dc', 12);
  } else if (t < R3) {
    camAt(px + Math.sin(st.p.yaw + 0.9) * 3.4, g + 0.6, pz + Math.cos(st.p.yaw + 0.9) * 3.4, px + Math.sin(st.p.yaw) * 0.8, g + 1.2, pz + Math.cos(st.p.yaw) * 0.8, 6, 0.04);
    key(4, '#ffd8dc');
  } else if (t < R3 + 0.7) camAt(home.x + Math.sin(a0) * 7 + Math.cos(a0) * 3, g + 1.4, home.z + Math.cos(a0) * 7 - Math.sin(a0) * 3, c.ax, g + 3, c.az, 16, -0.04);
  else if (t < R4 - 0.6) {
    const q = at(1);
    camAt(c.ax + Math.sin(q.a - 1.2) * 5, g + 1, c.az + Math.cos(q.a - 1.2) * 5, lerp(q.sx, c.ax, 0.5), g + 2.6, lerp(q.sz, c.az, 0.5), 14, 0.07);
  } else if (t < R4 + 0.16) {
    camAt(px + Math.sin(st.p.yaw + 0.7) * 2.8, up(0.7), pz + Math.cos(st.p.yaw + 0.7) * 2.8, px + Math.sin(st.p.yaw) * 0.6, up(0.6), pz + Math.cos(st.p.yaw) * 0.6, 3, -0.04);
    key(4.5, '#ffd8dc');
  } else camAt(home.x + Math.sin(a0) * 7 - Math.cos(a0) * 4, g + 1.2, home.z + Math.cos(a0) * 7 + Math.sin(a0) * 4, c.ax, g + 3, c.az, 16, 0.04);
}
defineMove('riftrend', 'Rend Reality', riftrend, 7.4, 20, 8);

/**
 * Heavenbreak (a spell). The sword goes into the ground to the hilt. Red runs out from it along the ground in cracks,
 * under the foe and past them, and then up: the air over them cracks too, as if the whole view were a pane. The
 * caster pulls the blade free and the pane lets go a little, every piece of it tilting its own way with someone in
 * it. They walk in among the hanging pieces, unhurried, and at the far side reach back and touch one with the point.
 */
function heavenbreak() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const B1 = 0.8; // the sword in the ground
  const B2 = 2.0; // the cracks reach them; the air cracks
  const B3 = 2.9; // pulled free: the pane lets go
  const B4 = 3.5; // the walk through it
  const B5 = 5.7; // the touch
  const B6 = 6.0; // it falls
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  dark(t < B6 ? 0.8 * sm(seg(0.1, B1 + 0.3)) : 0.8 * (1 - seg(B6 + 0.5, B6 + 1.3)), SOOT);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  const w = sm(seg(B4, B5 - 0.3)) * (D + 4.5);
  const side = Math.sin(sm(seg(B4, B5 - 0.3)) * Math.PI) * 2.2;
  stand(X(w, side), Z(w, side), t < B5 - 0.3 ? c.yaw : c.yaw + Math.PI * sm(seg(B5 - 0.3, B5)));
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('2H_Melee_Attack_Chop', B1 + 0.2, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (on(B1)) {
    wham(0.6, BLOOD_CORE);
    floor('ragged', X(0.9), Z(0.9), 3, B6 - B1, { grow: 1.5, color: BLOOD, hot: 0.9 });
    shock(c.px, c.pz, 14, 0.5, 0, BLOOD, 'ring');
    cinders(X(0.9), g0 + 0.3, Z(0.9), 30, 6);
    sound('slam', c.px, c.pz, 90, 1);
  }
  // The cracks: out along the ground, forking, to them and past.
  if (t > B1 && t < B2) beats(B1, B2, 26, (i) => {
    const k = (i + 1) / 26;
    const d = k * (D + 8);
    const o = (rnd(i, 1) - 0.5) * (2 + k * 14);
    const x = X(d, o);
    const z = Z(d, o);
    floor('crackle', x, z, 3 + rnd(i, 2) * 3, B6 - st.t, { color: BLOOD, hot: 1, rot: rnd(i, 3) * TAU });
    bolt(X(d - 2, o * 0.8), ground(X(d - 2, o * 0.8), Z(d - 2, o * 0.8)) + 0.15, Z(d - 2, o * 0.8), x, ground(x, z) + 0.15, z, 0.12, 0.25, BLOOD_CORE);
    if (i % 4 === 0) sound('hit', x, z, 90, 0.5);
  });
  // The air cracks: the pane, and then it lets go a little; then all the way.
  const loose = t < B6 ? 0.04 * seg(B2, B2 + 0.3) + 0.14 * easeOut(seg(B3, B3 + 0.5)) : lerp(0.18, 1, easeIn(seg(B6, B6 + 0.9)));
  if (t > B2 && t < B6 + 0.9) prop(0, 'shards', c.ax, g + 4, c.az, 11, 1 - seg(B6 + 0.5, B6 + 0.9), BLOOD).h = loose;
  if (on(B2)) {
    wham(0.9, BLOOD_CORE);
    each((v) => chip(v, 0.12));
    card({ tile: 'flare', x: c.ax, y: g + 4, z: c.az, size: 18, life: 0.25, hot: 1, color: BLOOD_CORE });
    sound('clang_big', c.ax, c.az, 120, 1);
  }
  if (on(B3 - 0.4)) act('2H_Melee_Attack_Spin', 0.8, true);
  if (on(B3)) {
    shake(0.7);
    lines(0.6);
    each((v) => chip(v, 0.08));
    sound('block', c.px, c.pz, 100, 1);
    sound('rumble', c.ax, c.az, 120, 0.7);
  }
  // Those caught: held; then each tilted its own way in its piece; then let fall.
  each((v, i) => {
    if (t < B3) hold(v, v.hx, v.hy, v.hz);
    else if (t < B6 + 0.25) {
      const k = easeOut(seg(B3, B3 + 0.5));
      hold(v, v.hx + (rnd(i, 7) - 0.5) * 1.6 * k, v.hy + (0.6 + rnd(i, 8) * 2.4) * k, v.hz + (rnd(i, 9) - 0.5) * 1.6 * k, i % 2 === 0, (rnd(i, 10) - 0.5) * 2.4 * k, 1);
    }
  });
  if (on(B4)) act('Walking_A', B5 - B4 - 0.3, true);
  if (t > B4 && t < B5 && Math.floor(t * 30) % 5 === 0) cinders(px, g0 + 0.2, pz, 2, 1);
  if (on(B5 - 0.3)) act('1H_Melee_Attack_Stab', 0.6, true);
  if (on(B5)) {
    card({ tile: 'glint', x: px + Math.sin(st.p.yaw) * 1.3, y: up(0.7), z: pz + Math.cos(st.p.yaw) * 1.3, size: 2.4, life: 0.3, hot: 1, color: '#ffffff' });
    sound('pickup', px, pz, 90, 1);
  }
  if (on(B6)) {
    wham(1.9, BLOOD_CORE);
    flash(0.9);
    act('Idle', 1.5, true);
    sound('explosion', c.ax, c.az, 130, 0.9);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (on(B6 + 0.25)) {
    crater(c.ax, c.az, 8);
    shake(1);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, BLOOD_CORE);
      fling(v, c.ax, c.az, 5 + (i % 3) * 1.5, 3 + (i % 2) * 2, 0.08);
    });
    shock(c.ax, c.az, 46, 0.7, 0, BLOOD_CORE);
    shock(c.ax, c.az, 60, 1, 0.08, BLOOD, 'puffRing');
    cinders(c.ax, g + 3, c.az, 130, 12);
    light(c.ax, g + 4, c.az, 16, 55, 1.2, BLOOD);
    sound('slam', c.ax, c.az, 130, 1);
  }
  slow(t < B6 ? 0.03 : lerp(0.12, 0.6, seg(B6 + 0.4, c.dur)));

  // Low on the blade going in; at the ground ahead of the cracks; before the foe as the air cracks; the blade pulled
  // free, close; then alongside the caster through the hanging pieces; the point's touch;
  // and wide as it all comes down behind them.
  if (t < B1 + 0.15) {
    onMe(0.5 - t * 0.2, 3.4, 0.04, 2, 0.03, 0.35);
    key(4, '#ffd8dc');
  } else if (t < B2) {
    const d = seg(B1, B2) * (D + 4);
    camAt(X(d + 4, 2.4), ground(X(d + 4), Z(d + 4)) + 0.5, Z(d + 4, 2.4), X(d - 3), g0 + 0.3, Z(d - 3), 14, 0.06);
  } else if (t < B3 - 0.4) camAt(AX(-10, 3), g + 1.2, AZ(-10, 3), c.ax, g + 4, c.az, 16, -0.04);
  else if (t < B4) {
    camAt(X(2.6, -1.3), g0 + 0.5, Z(2.6, -1.3), c.px, up(0.6), c.pz, 6, 0.05);
    key(4.5, '#ffd8dc');
  } else if (t < B5 - 0.3) {
    camAt(X(w + 2.2, side + 5.5), up(0.5), Z(w + 2.2, side + 5.5), px, up(0.62), pz, 10, 0.04);
    key(4, '#ffd8dc', 12);
  } else if (t < B6) {
    camAt(px + sx * 2.8 + cz * 1.6, up(0.75), pz + cz * 2.8 - sx * 1.6, px - sx * 0.6, up(0.65), pz - cz * 0.6, 6, -0.05);
    key(4.5, '#ffd8dc');
  } else {
    camAt(X(D + 11, -2.5), g + 0.8, Z(D + 11, -2.5), lerp(px, c.ax, 0.6), g + 3.5, lerp(pz, c.az, 0.6), 16, 0.04);
    key(3.5, '#ffd8dc', 14);
  }
}
defineMove('heavenbreak', 'Heavenbreak', heavenbreak, 7.8, 22, 9);
