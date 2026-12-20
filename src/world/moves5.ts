/* Two special moves told again at length, as scenes of this game's own making: Colossus (the Stoneheart Staff), in
   which the caster rides a titan's brow up out of the earth and brings a fist of rock down with a swing of the staff;
   and Heavenpiercer (the Dawnstring Bow), in which one arrow opens three rings in the sky and a second is sent
   through them. See moves.ts for how a move reads. */
import { act, apart, AX, AZ, beats, camAt, card, chip, crater, dark, each, easeIn, easeOut, finish, flash, fling, ground, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------------------------
// Stoneheart Staff: Colossus.

const AMBER = '#ffb347';
const AMBER_CORE = '#fff0c8';
const LOAM = '#140c04';

/** Dust and grit thrown up. */
const grit = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 1, size: 0.3, color: '#c9b08a', fadeTo: '#5a4630', gravity: 14, drag: 0.6 });
/** Rocks thrown out of a point. */
function rocks(x: number, y: number, z: number, n: number, speed: number, salt: number) {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, salt) * TAU;
    card({ tile: 'debris', x, y, z, size: 0.8 + rnd(i, salt + 1) * 1.4, life: 1.1, vx: Math.sin(a) * speed * (0.4 + rnd(i, salt + 2)), vz: Math.cos(a) * speed * (0.4 + rnd(i, salt + 2)), vy: 4 + rnd(i, salt + 3) * 7, spin: 5, rot: a, color: '#8a6a48', body: 1, hot: 0 });
  }
}

/**
 * Colossus. The staff strikes the ground and the ground under the caster's own feet stands up: a titan of stone,
 * rising with them on its brow until they're looking down on the field from the height of a tower. They raise the
 * staff. Round the foe a ring of crags comes up and pens them, and over their heads the field's loose rock flies
 * together into a fist as big as a house. The staff comes down; so does the fist. Then the titan sinks back into the
 * earth, and the caster rides it down and steps off.
 */
function colossus() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = AMBER;
  c.core = AMBER_CORE;
  const K1 = 0.8; // the staff strikes
  const K2 = 1.05; // the ground stands up
  const K3 = 2.6; // risen: the staff raised
  const K4 = 3.8; // crags round them; the fist gathers
  const K5 = 5.2; // the staff comes down
  const K6 = 5.6; // the fist lands
  const K7 = 6.7; // the titan sinks
  const K8 = 8.0; // stepped off
  const R = 15;
  const PEN = 6;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const rise = t < K7 ? easeOut(seg(K2, K3)) : 1 - sm(seg(K7, K8));
  dark(t < K6 ? 0.5 * sm(seg(0.1, 0.7)) : 0.5 * (1 - seg(K6 + 0.3, K6 + 1.1)), LOAM);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  stand(c.px, c.pz, c.yaw, R * 0.93 * rise);
  // The titan, its brow under the caster's feet.
  const tx0 = c.px - sx * R * 0.2;
  const tz0 = c.pz - cz * R * 0.2;
  if (t >= K2 && t < K8) {
    const y = g0 - R * (1 - rise);
    propTo(0, 'titan', tx0, y, tz0, c.ax, y + R * 0.8, c.az, R, 1, AMBER).h = t > K5 && t < K6 + 0.6 ? 0.8 * Math.sin(seg(K5, K6 + 0.6) * Math.PI) : 0;
  }
  if (on(0)) {
    act('2H_Melee_Attack_Chop', K1 + 0.2, true);
    sound('charge', c.px, c.pz, 70, 0.8);
  }
  if (t < K1) gather(X(0.7), up(0.9), Z(0.7), 3, 2, 0.3, Math.floor(t * 30), AMBER);
  if (on(K1)) {
    floor('ragged', c.px, c.pz, 3, 1.4, { grow: 4, color: AMBER, hot: 0.7 });
    shock(c.px, c.pz, 14, 0.5, 0, AMBER, 'ring');
    grit(X(0.8), g0 + 0.3, Z(0.8), 30, 7);
    shake(0.6);
    sound('slam', c.px, c.pz, 80, 1);
  }
  if (on(K2)) {
    act('Idle', 1, true);
    sound('rumble', c.px, c.pz, 120, 1);
    sound('appear', c.px, c.pz, 120, 0.8);
  }
  // The earth coming apart round it as it rises (and again as it sinks).
  if ((t > K2 && t < K3) || (t > K7 && t < K8)) {
    shake(0.45);
    beats(t < K3 ? K2 : K7, t < K3 ? K3 : K8, 14, (i) => {
      const a = rnd(i, 3) * TAU;
      const x = tx0 + Math.sin(a) * R * 0.45;
      const z = tz0 + Math.cos(a) * R * 0.45;
      rocks(x, ground(x, z) + 0.5, z, 3, 6, i * 7);
      grit(x, ground(x, z) + 0.5, z, 10, 8);
      card({ tile: 'puff', x, y: ground(x, z) + 1, z, size: 5, grow: 1.8, life: 1.2, color: '#b9a58a', alpha: 0.6, smoke: true, vy: 1.5 });
    });
  }
  if (on(K3)) {
    act('Spellcast_Raise', K5 - K3, true);
    shock(c.px, c.pz, 36, 0.7, 0, AMBER, 'puffRing');
    shake(0.8);
    sound('boom', c.px, c.pz, 120, 0.9);
  }
  // The pen: crags up round them, leaning in.
  for (let i = 0; i < 7; i++) {
    const at = K4 + i * 0.07;
    if (t < at || t > K6 + 0.8) continue;
    const a = (i / 7) * TAU + 0.4;
    const x = c.ax + Math.sin(a) * PEN;
    const z = c.az + Math.cos(a) * PEN;
    propTo(2 + i, 'crag', x, ground(x, z), z, c.ax, g, c.az, 1.9, 1 - seg(K6 + 0.1, K6 + 0.5), AMBER).h = (5 + (i % 3) * 1.6) * easeOut(seg(at, at + 0.22));
    if (on(at)) {
      grit(x, ground(x, z) + 0.4, z, 14, 8);
      rocks(x, ground(x, z) + 0.4, z, 3, 5, i * 5);
      shake(0.4);
      sound('slam', x, z, 90, 0.7);
      each((v) => chip(v, 0.03));
    }
  }
  // The fist: the field's loose rock flying together over their heads.
  const FY = g + 19;
  const formed = sm(seg(K4 + 0.3, K5 - 0.2));
  if (t > K4 + 0.3 && t < K5 - 0.1) beats(K4 + 0.3, K5 - 0.1, 26, (i) => {
    const a = rnd(i, 11) * TAU;
    const d = 6 + rnd(i, 12) * 12;
    const x = c.ax + Math.sin(a) * d;
    const z = c.az + Math.cos(a) * d;
    const y = ground(x, z);
    card({ tile: 'debris', x, y, z, size: 1 + rnd(i, 13) * 1.6, life: 0.55, vx: (c.ax - x) / 0.55, vy: (FY - 3 - y) / 0.55, vz: (c.az - z) / 0.55, spin: 6, rot: a, color: '#8a6a48', body: 1, hot: 0 });
    if (i % 3 === 0) streak(x, y, z, c.ax, FY - 3, c.az, 0.07, 0.25, AMBER);
  });
  const fall = easeIn(seg(K5 + 0.08, K6));
  if (t > K4 + 0.3 && t < K6 + 0.5) propTo(9, 'fist', c.ax, lerp(FY, g + 8.2, fall), c.az, c.ax, g, c.az, 8.5 * (0.25 + 0.75 * formed), (1 - seg(K6 + 0.15, K6 + 0.5)) * Math.min(1, formed * 3), AMBER);
  if (on(K5)) {
    act('2H_Melee_Attack_Chop', 0.7, true);
    lines(1);
    sound('dive', c.ax, c.az, 120, 1);
    sound('swing_heavy', c.px, c.pz, 80, 1);
  }
  if (t < K6) pin();
  if (on(K6)) {
    wham(1.8, AMBER_CORE);
    crater(c.ax, c.az, 9);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, AMBER_CORE);
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 12 + (i % 2) * 3, 0.1);
    });
    boom(c.ax, g + 2, c.az, 16, AMBER, '#5a4630');
    rocks(c.ax, g + 1, c.az, 26, 16, 91);
    grit(c.ax, g + 1, c.az, 100, 22);
    shock(c.ax, c.az, 44, 0.7, 0, AMBER_CORE);
    shock(c.ax, c.az, 60, 1, 0.08, AMBER, 'puffRing');
    floor('ragged', c.ax, c.az, 10, 2.5, { grow: 1.6, color: AMBER, hot: 0.8 });
    light(c.ax, g + 4, c.az, 14, 50, 1.2, AMBER);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (on(K7)) {
    act('Idle', 1.2, true);
    sound('rumble', c.px, c.pz, 120, 0.9);
  }
  if (on(K8)) {
    act('Jump_Land', 0.5, true);
    grit(c.px, g0 + 0.3, c.pz, 30, 6);
    shock(c.px, c.pz, 12, 0.5, 0, '#c9b08a', 'puffRing');
  }
  slow(t < K6 ? 0.03 : lerp(0.12, 0.6, seg(K6 + 0.3, c.dur)));

  // Low on the caster as the staff comes down; from the field, looking up as the ground rises with them on it; close
  // on them at the top; from among the penned, the crags and the fist over them and the titan beyond; over the
  // caster's shoulder, down the fall of it; the blow from the side; and before them as they're set down.
  if (t < K2) {
    onMe(0.55 - t * 0.2, 3.6, 0.06, 2, 0.03, 0.4);
    key(4, '#ffe9c4');
  } else if (t < K3) camAt(lerp(c.px, c.ax, 0.75) + cz * 5, g + 0.8, lerp(c.pz, c.az, 0.75) - sx * 5, c.px, g0 + R * 0.8 * rise + 1, c.pz, 22, 0.05);
  else if (t < K4) {
    camAt(st.p.x + sx * 5.5 + cz * 2.6, up(0.95) - (t - K3) * 0.3, st.p.z + cz * 5.5 - sx * 2.6, st.p.x, up(0.55), st.p.z, 6, 0.04);
    key(5, '#ffe9c4', 14);
  } else if (t < K5) camAt(AX(11, -9), g + 1, AZ(11, -9), c.ax, g + 8 + 2 * formed, c.az, 20, -0.06);
  else if (t < K6) shoulder(1.7, 4, 1.25, c.ax, g + 3, c.az, 12, 0.05);
  else if (t < K7) camAt(AX(-5, 18), g + 2, AZ(-5, 18), c.ax, g + 4, c.az, 14, 0.05);
  else {
    camAt(X(17, -7), g0 + 2.5, Z(17, -7), st.p.x, up(0.4), st.p.z, 12, -0.03);
    key(3.5, '#ffe9c4', 16);
  }
}
defineMove('colossus', 'Colossus', colossus, 8.8, 20, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Dawnstring Bow: Heavenpiercer.

const DAWN = '#ffd76a';
const DAWN_CORE = '#fff6d8';
const NIGHT = '#0c0a14';

/** Motes of light shaken loose. */
const motes = (x: number, y: number, z: number, n: number, speed = 3) => sparks(x, y, z, n, speed, { life: 0.9, size: 0.24, color: DAWN_CORE, fadeTo: DAWN, gravity: 2, drag: 1 });

/**
 * Heavenpiercer. The archer looses one arrow straight up. High over the foe it opens into a ring of light, and under
 * that ring a second opens, and a third, each smaller: a sight, pointed at the ground. The archer runs, leaps, and at
 * the top of the leap a bow of light as tall as a house draws with theirs. The second arrow goes up over the rings,
 * turns, and comes down through them, and every ring it passes breaks and makes it more. What lands is a spear of
 * daylight.
 */
function heavenpiercer() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = DAWN;
  c.core = DAWN_CORE;
  const A1 = 0.6; // the first arrow, up
  const A2 = 1.2; // it opens: three rings
  const A3 = 2.3; // the run
  const A4 = 3.2; // the leap
  const A5 = 3.8; // the top of it: the great bow draws
  const A6 = 5.0; // looses
  const A7 = 5.45; // over the rings: it turns
  const A8 = 6.1; // lands
  const RY = [24, 17, 10];
  const RR = [20, 14, 9];
  const APEX = g + 30;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  const RUN = Math.max(0, Math.min(6, D - 9));
  dark(t < A8 ? 0.7 * sm(seg(A1, A2 + 0.3)) : 0.7 * (1 - seg(A8 + 0.3, A8 + 1.1)), NIGHT);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  // The archer: the run, the leap, the hang, the fall.
  const ran = sm(seg(A3, A4)) * RUN + seg(A4, A5) * 1.5;
  const lift = t < A4 ? 0 : t < A5 ? 6.5 * easeOut(seg(A4, A5)) : t < A6 + 0.2 ? 6.5 - 0.5 * seg(A5, A6 + 0.2) : 6 * (1 - easeIn(seg(A6 + 0.2, A8 + 0.35)));
  stand(X(ran), Z(ran), c.yaw, lift);
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('Ranged_Bow_Draw', A1, true);
    sound('bow', c.px, c.pz, 60, 0.8);
  }
  if (t < A1) gather(c.px, up(1.1), c.pz, 2.5, 2, 0.25, Math.floor(t * 30), DAWN);
  if (on(A1)) {
    act('Ranged_Bow_Release', 0.5, true);
    motes(c.px, up(1), c.pz, 20, 5);
    floor('ripples', c.px, c.pz, 2, 0.5, { grow: 4, color: DAWN, hot: 0.8 });
    sound('cast_light', c.px, c.pz, 80, 1);
  }
  // The first arrow: up from the bow to over their heads.
  if (t >= A1 && t < A2) {
    const k = easeOut(seg(A1, A2));
    const x = lerp(c.px, c.ax, k);
    const z = lerp(c.pz, c.az, k);
    const y = lerp(up(1), g + RY[0], k) + 6 * Math.sin(k * Math.PI);
    propTo(0, 'arrow', x, y, z, x + (c.ax - c.px) * 0.1, y + 3 * (1 - k * 1.6), z + (c.az - c.pz) * 0.1, 0.22, 1, DAWN).h = 2.6;
    if (Math.floor(t * 30) % 2 === 0) motes(x, y, z, 2, 1);
  }
  // The rings, one under another.
  for (let i = 0; i < 3; i++) {
    const at = A2 + i * 0.3;
    const pass = A7 + (A8 - A7) * ((30 - RY[i]) / 30);
    if (t < at || t > pass + 0.05) continue;
    prop(3 + i, 'circle', c.ax, g + RY[i], c.az, RR[i] * easeOut(seg(at, at + 0.35)), 0.55, i === 1 ? DAWN_CORE : DAWN);
    if (on(at)) {
      card({ tile: 'flare', x: c.ax, y: g + RY[i], z: c.az, size: 10 - i * 2, life: 0.35, hot: 1, color: DAWN_CORE });
      motes(c.ax, g + RY[i], c.az, 30, 8);
      sound('shimmer', c.ax, c.az, 110, 1);
    }
    if (on(pass)) {
      card({ tile: 'ring', x: c.ax, y: g + RY[i], z: c.az, size: RR[i], grow: 2.4, life: 0.4, face: 'ground', hot: 1, color: DAWN_CORE });
      card({ tile: 'flare', x: c.ax, y: g + RY[i], z: c.az, size: 14 + i * 5, life: 0.3, hot: 1, color: '#ffffff' });
      motes(c.ax, g + RY[i], c.az, 50, 14);
      flash(0.3 + i * 0.1);
      shake(0.3 + i * 0.15);
      sound('clang_big', c.ax, c.az, 120, 0.9);
    }
  }
  // Under the rings: the mark on the ground, and those on it held.
  if (on(A2 + 0.9)) {
    floor('compass', c.ax, c.az, 9, A8 - A2 - 0.9, { color: DAWN, hot: 0.7, spin: 0.4 });
    each((v) => chip(v, 0.05));
    sound('gather', c.ax, c.az, 100, 0.8);
  }
  if (t > A2 + 0.9 && t < A8) prop(8, 'beam', c.ax, g, c.az, 0.5, 0.35, DAWN).ty = g + RY[0];
  if (t < A8) pin();
  if (on(A3)) act('Running_B', A4 - A3, true);
  if (t > A3 && t < A4 && Math.floor(t * 30) % 3 === 0) motes(px, g0 + 0.3, pz, 2, 2);
  if (on(A4)) {
    act('Jump_Idle', A5 - A4, true);
    shock(px, pz, 8, 0.4, 0, DAWN, 'ring');
    sound('cast_whoosh', px, pz, 80, 1);
  }
  // The great bow, drawing with theirs.
  if (on(A5)) {
    act('Ranged_Bow_Draw', A6 - A5, true);
    sound('charge', px, pz, 100, 1);
    sound('appear', px, pz, 100, 0.8);
  }
  if (t >= A5 && t < A6 + 0.4) {
    const k = easeOut(seg(A5, A5 + 0.4));
    propTo(1, 'bow', px, up(0.6), pz, c.ax, up(0.6), c.az, 8.5 * k, 0.8 * (1 - seg(A6, A6 + 0.12)), DAWN);
    if (t < A6) {
      if (Math.floor(t * 30) % 3 === 0) gather(px + sx * 1.4, up(0.7), pz + cz * 1.4, 5, 1, 0.25, Math.floor(t * 30), DAWN);
      propTo(2, 'arrow', px + sx * (3.2 - 1.4 * seg(A5 + 0.2, A6)), up(0.7), pz + cz * (3.2 - 1.4 * seg(A5 + 0.2, A6)), px + sx * 9, up(0.7) + 5, pz + cz * 9, 0.22 + 0.16 * seg(A5, A6), k, DAWN_CORE).h = 6;
      light(px + sx * 2, up(0.7), pz + cz * 2, 2 + 2 * seg(A5, A6), 10, 0.08, DAWN);
    }
  }
  if (on(A6)) {
    act('Ranged_Bow_Release', 0.6, true);
    shake(0.6);
    lines(0.8);
    card({ tile: 'ring', x: px + sx * 2, y: up(0.7), z: pz + cz * 2, size: 5, grow: 3, life: 0.35, face: 'stand', hot: 1, color: DAWN_CORE });
    motes(px + sx * 2, up(0.7), pz + cz * 2, 50, 12);
    sound('bow', px, pz, 100, 1);
    sound('thunder', px, pz, 120, 0.7);
  }
  // The second arrow: up over the rings, then down through them.
  if (t >= A6 && t < A8) {
    let x: number, y: number, z: number, tx: number, ty: number, tz: number;
    if (t < A7) {
      const k = easeOut(seg(A6, A7));
      x = lerp(px + sx * 3, c.ax, k);
      z = lerp(pz + cz * 3, c.az, k);
      y = lerp(up(0.7), APEX, sm(k));
      tx = c.ax;
      ty = APEX + 4;
      tz = c.az;
    } else {
      x = tx = c.ax;
      z = tz = c.az;
      y = lerp(APEX, g + 1, easeIn(seg(A7, A8)));
      ty = g - 5;
    }
    const grown = t < A7 ? 0 : (APEX - y) / 30;
    propTo(2, 'arrow', x, y, z, tx, ty, tz, 0.7 + 1.5 * grown, 1, DAWN_CORE).h = 6 + 8 * grown;
    if (t > A7) prop(9, 'beam', c.ax, y, c.az, 0.8 + 1.6 * grown, 0.8, DAWN_CORE).ty = APEX;
    motes(x, y, z, 3, 2);
  }
  if (on(A7)) {
    lines(1);
    sound('dive', c.ax, c.az, 130, 1);
  }
  if (on(A8)) {
    wham(1.9, DAWN_CORE);
    flash(1);
    crater(c.ax, c.az, 8);
    each((v, i) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 3, DAWN_CORE);
      fling(v, c.ax, c.az, 7 + (i % 3) * 1.5, 10 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 50, grow: 1.4, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: g + 4, z: c.az, size: 24, life: 0.8, hot: 1, color: DAWN });
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 30 + i * 14, 0.6 + i * 0.2, i * 0.07, i % 2 ? DAWN : DAWN_CORE, i === 2 ? 'puffRing' : 'thickRing');
    motes(c.ax, g + 3, c.az, 120, 18);
    light(c.ax, g + 5, c.az, 18, 60, 1.2, DAWN);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > A8 && t < A8 + 1.3) {
    const k = seg(A8, A8 + 1.3);
    prop(6, 'pillar', c.ax, g, c.az, 7 * (1 - 0.6 * k), 1 - k, DAWN_CORE).h = 40;
    prop(7, 'dome', c.ax, g, c.az, 10 + 12 * easeOut(k), 1 - k, DAWN);
  }
  if (t > A8 + 0.2) beats(A8 + 0.2, c.dur, 8, (i) => motes(c.ax + (rnd(i, 1) - 0.5) * 14, g + 2 + rnd(i, 2) * 10, c.az + (rnd(i, 3) - 0.5) * 14, 10, 2));
  if (on(A8 + 0.35)) {
    act('Jump_Land', 0.6, true);
    shock(px, pz, 8, 0.4, 0, DAWN, 'ring');
  }
  slow(t < A8 ? 0.03 : lerp(0.12, 0.6, seg(A8 + 0.3, c.dur)));
  punch(t > A5 && t < A6 ? 0.25 * seg(A5, A6) : 0);

  // At the archer's feet, looking up the shot; from under the rings as they open; beside the run; under the leap; the
  // face behind the arrow; over the shoulder as it goes; the rings from the side as it comes down through them; and
  // behind the archer as they land, the light standing before them.
  if (t < A1 + 0.15) {
    camAt(X(1.7, 1.3), g0 + 0.35, Z(1.7, 1.3), c.px, up(1.15), c.pz, 16, 0.06);
    key(4, '#fff2d0');
  } else if (t < A3) camAt(AX(-15, 6), g + 0.6, AZ(-15, 6), c.ax, g + 14, c.az, 20, 0.08 + (t - A1) * 0.03);
  else if (t < A4) {
    camAt(px + cz * 6 + sx * 2.5, up(0.35), pz - sx * 6 + cz * 2.5, px, up(0.55), pz, 8, -0.03);
    key(3.5, '#fff2d0');
  } else if (t < A5) camAt(X(RUN + 4.5, -2.2), g0 + 0.4, Z(RUN + 4.5, -2.2), px, up(0.5), pz, 14, 0.06);
  else if (t < A6) {
    camAt(px + sx * 1.9 + cz * (3.1 - 0.5 * seg(A5, A6)), up(0.8), pz + cz * 1.9 - sx * (3.1 - 0.5 * seg(A5, A6)), px, up(0.68), pz, lerp(8, 3, sm(seg(A5, A5 + 0.7))), 0.05);
    key(5, '#fff2d0');
  } else if (t < A7) shoulder(3.5, 9, 0.6, c.ax, g + 20, c.az, 16, -0.05);
  else if (t < A8) camAt(AX(-3, 26), g + 4, AZ(-3, 26), c.ax, g + 13, c.az, 16, 0.04);
  else camAt(px - sx * 4.5 + cz * 1.8, g0 + 0.6, pz - cz * 4.5 - sx * 1.8, lerp(px, c.ax, 0.5), g + 5, lerp(pz, c.az, 0.5), 14, 0.04);
}
defineMove('heavenpiercer', 'Heavenpiercer', heavenpiercer, 8.0, 24, 8);
