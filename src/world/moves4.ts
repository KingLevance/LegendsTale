// The Demon Sword's moves, each scripted against its reference watched frame by frame (the beats' times are the
// reference's): Rend Reality, where hands of shadow pull a cut in the air open onto a black sun; Blood Eclipse, where
// the great blade is drawn out of one; and Heavenbreak, where a sigil in the sky comes down and the world breaks like
// glass.

import { act, apart, beats, blaze, bolt, camAt, card, chip, crater, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, key, lerp, light, lines, midY, on, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, shock } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;
const BLOOD = '#ff2438';
const BLOOD_CORE = '#ffd0d4';
const VOID = '#2a0006';
const SOOT = '#0c0406';

/** Motes of red drifting up off a point. */
const motes = (x: number, y: number, z: number, n: number, spread = 0.6) => sparks(x, y, z, n, 2.2, { life: 1.3, size: 0.26, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -1.6, drag: 1.2, spread });

// ---------------------------------------------------------------------------------------------------------------------
// Rend Reality.

/**
 * Rend Reality, beat for beat. A point of light in the air ahead of the caster draws out into a long slanting cut, and
 * hangs there. Two great hands of shadow come out of the caster's back on arms of black strands, arch over, and take
 * hold of its edges. They strain: the cut shudders, light spilling round the fingers. Then it's wrenched open, a black
 * sun burning through it, and its torn edge races out past everything. Inside: no world, only the black sun, the line
 * of the horizon, and its ring lying on the ground like a reflection on still water, the caster a shadow in front of
 * it. Those caught stand on the mirror and come apart into motes of red. From above, the ring on the water, empty.
 * Then the edge comes back in from every side, the world with it; what's left of them is thrown out of it as it shuts
 * to a line, and the line goes out.
 */
function riftrend() {
  const c = st.c;
  const t = st.t;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const R1 = 0.2; // a point of light; the cut draws out
  const R2 = 1.2; // the hands come
  const R3 = 2.2; // they take hold, and strain
  const R4 = 3.2; // wrenched open
  const R5 = 3.7; // its edge races out past everything
  const R6 = 4.2; // inside
  const R7 = 7.0; // from above
  const R8 = 8.3; // it closes
  const R9 = 8.9; // a line; gone
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const ag = ground(c.ax, c.az);
  const LEN = 7.5;
  const LEAN = 0.95;
  // Where the cut hangs.
  const tx = c.px + sx * 5;
  const ty = g0 + 3.7;
  const tz = c.pz + cz * 5;
  stand(c.px, c.pz, c.yaw);
  blaze(1);
  dark(t < R5 ? 0.72 * sm(seg(R1, R2)) : t < R8 ? lerp(0.72, 1, seg(R5, R6)) : t < R9 ? lerp(1, 0.5, seg(R8, R9)) : 0.5 * (1 - seg(R9, c.dur - 0.1)), VOID);
  if (t > 0.25 && t < c.dur - 0.3) apart();
  if (on(0)) {
    act('Spellcast_Raise', R2, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (on(R2)) act('Spellcast_Long', R4 - R2, true);
  if (on(R4)) act('Cheer', 0.5, true);
  if (on(R6)) act('Idle', 1, true);
  if (on(R8)) act('Spellcast_Raise', 0.5, true);
  if (on(R9)) act('Idle', 0.5, false);

  // The close shot's own right and up (the cut faces the lens; the hands take it by the edges as the lens sees them).
  const ex = c.px - sx * 3.6 - cz * 2.6;
  const ey = g0 + 1.0;
  const ez = c.pz - cz * 3.6 + sx * 2.6;
  const lx = c.px + sx * 2.6;
  const ly = g0 + 3.0;
  const lz = c.pz + cz * 2.6;
  let fx = tx - ex;
  let fy = ty - ey;
  let fz = tz - ez;
  const fl = Math.hypot(fx, fy, fz);
  fx /= fl;
  fy /= fl;
  fz /= fl;
  // right = f x up; up' = right x f
  let rx = -fz;
  let rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;
  // along the cut, and across it
  const s = Math.sin(LEAN);
  const k0 = Math.cos(LEAN);
  const along = { x: rx * s + ux * k0, y: uy * k0, z: rz * s + uz * k0 };
  const across = { x: rx * k0 - ux * s, y: -uy * s, z: rz * k0 - uz * s };

  // The cut.
  const open = t < R3 ? 0 : t < R4 ? 0.2 * sm(seg(R3, R4)) + 0.025 * Math.sin(t * 43) * seg(R3, R3 + 0.2) : t < R8 ? lerp(0.2, 1, easeOut(seg(R4, R4 + 0.22))) : 1 - sm(seg(R8 + 0.3, R9));
  if (t >= R1 && t < R6) {
    const pr = prop(0, 'tear', tx, ty, tz, t < R5 ? LEN * easeOut(seg(R1, R1 + 0.7)) : lerp(LEN, 170, easeIn(seg(R5, R6))), 1, BLOOD);
    pr.h = open;
    pr.k = LEAN;
    pr.m = 1;
  } else if (t >= R8 && t < R9 + 0.35) {
    const pr = prop(0, 'tear', tx, ty, tz, t < R9 ? lerp(170, LEN, easeOut(seg(R8, R8 + 0.42))) : LEN * (1 - easeIn(seg(R9, R9 + 0.35))), 1, BLOOD);
    pr.h = open;
    pr.k = LEAN;
    pr.m = 1;
  }
  if (on(R1)) {
    card({ tile: 'star', x: tx, y: ty, z: tz, size: 1.6, life: 0.3, hot: 1, color: '#ffffff' });
    sound('shimmer', tx, tz, 70, 1);
    sound('swing', tx, tz, 70, 0.7);
  }
  if (t >= R1 && t < R4) light(tx, ty, tz, 5 + 4 * open, 16, 0.08, BLOOD);
  // The hands: out of the caster's back, over, and onto the edges of the cut; then they pull.
  if (t >= R2 && t < R5 + 0.3) {
    const out = easeOut(seg(R2, R3 - 0.1));
    const half = LEN * (0.006 + 0.3 * open) + 0.3;
    const fade = 1 - seg(R5, R5 + 0.3);
    for (const m of [1, -1]) {
      const bx = c.px - sx * 0.35 + cz * 0.3 * m;
      const by = up(0.78);
      const bz = c.pz - cz * 0.35 - sx * 0.3 * m;
      // (One above the middle, one below; each on its own side.)
      const gx = tx + along.x * LEN * 0.13 * -m + across.x * half * m;
      const gy2 = ty + along.y * LEN * 0.13 * -m + across.y * half * m;
      const gz = tz + along.z * LEN * 0.13 * -m + across.z * half * m;
      const pr = propTo(m > 0 ? 1 : 2, 'claw', bx, by, bz, lerp(bx, gx, out), lerp(by + 1.2, gy2, out), lerp(bz, gz, out), 2.5 * (0.4 + 0.6 * out), fade, BLOOD);
      pr.h = 2.8 * out;
      pr.m = m;
      pr.k = seg(R3 - 0.1, R3 + 0.1);
      pr.nx = -across.x * m;
      pr.ny = -across.y * m;
      pr.nz = -across.z * m;
      if (t >= R3 && t < R4 && Math.floor(t * 18) % 2 === 0) sparks(gx, gy2, gz, 2, 5, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: BLOOD, gravity: 3, drag: 1.5 });
    }
  }
  if (on(R2)) {
    sound('portal_open', c.px, c.pz, 70, 0.8);
    sound('cast_whoosh', c.px, c.pz, 70, 0.8);
  }
  if (on(R3 - 0.1)) {
    shake(0.5);
    punch(0.5);
    sound('clang_big', tx, tz, 80, 1);
    sound('rumble', tx, tz, 80, 1);
  }
  if (t >= R3 && t < R4) {
    shake(0.12 + 0.2 * seg(R3, R4));
    beats(R3 + 0.15, R4, 5, (i) => {
      const a = rnd(i, 3) * TAU;
      card({ tile: 'crackle', x: tx + across.x * Math.cos(a) * 2 + along.x * Math.sin(a) * 3, y: ty + across.y * Math.cos(a) * 2 + along.y * Math.sin(a) * 3, z: tz + across.z * Math.cos(a) * 2 + along.z * Math.sin(a) * 3, size: 3.4, life: 0.2, rot: a, hot: 1, color: BLOOD_CORE });
      sound('block', tx, tz, 80, 0.6);
    });
  }
  // Wrenched open.
  if (on(R4)) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.4;
      const d = 5 + rnd(i, 5) * 5;
      bolt(tx + across.x * Math.cos(a) * 2, ty + Math.sin(a) * 3, tz + across.z * Math.cos(a) * 2, tx + rx * Math.cos(a) * d, ty + Math.sin(a) * d, tz + rz * Math.cos(a) * d, 0.22, 0.3, BLOOD_CORE);
    }
    sparks(tx, ty, tz, 60, 16, { life: 0.9, size: 0.32, color: '#ffffff', fadeTo: BLOOD, gravity: 3, drag: 1.2 });
    frame(0.06, '#ffffff');
    flash(0.7);
    shake(1);
    punch(1);
    lines(1);
    sound('explosion', tx, tz, 100, 1);
    sound('thunder', tx, tz, 100, 1);
  }
  if (on(R5)) {
    lines(1);
    shake(0.6);
    sound('dive', tx, tz, 100, 1);
    sound('portal_open', tx, tz, 100, 1);
  }
  // Inside. The black sun, the horizon, its ring on the water.
  const far = c.dist + 13;
  const sunx = c.px + sx * far;
  const sunz = c.pz + cz * far;
  if (t >= R6 && t < R8) {
    // (Nothing beyond them: the dark through the cut, hung behind everything.)
    const pr = prop(0, 'tear', c.px + sx * (far + 4), g0 + 4, c.pz + cz * (far + 4), 600, 1, BLOOD);
    pr.h = 1;
    pr.k = LEAN;
    pr.m = 1;
  }
  if (t >= R6 - 0.1 && t < R8 + 0.25) {
    const a = seg(R6 - 0.1, R6 + 0.2) * (1 - seg(R8, R8 + 0.25));
    const pr = prop(3, 'eclipse', sunx, g0 + 9.5, sunz, 11, a, BLOOD);
    pr.h = 8.3;
    pr.k = 16;
  }
  if (on(R6)) {
    floor('circle', c.ax, c.az, 17, R8 - R6 + 0.2, { color: '#060001', smoke: true, alpha: 0.92, hold: 0.9 });
    floor('ring', c.ax, c.az, 18.5, R8 - R6 + 0.2, { color: '#ff3038', hot: 1, hold: 0.9 });
    floor('thickRing', c.ax, c.az, 19.5, R8 - R6 + 0.2, { color: BLOOD, hot: 0.4, alpha: 0.7, hold: 0.9 });
    sound('drum', c.px, c.pz, 100, 1);
    sound('gather', c.ax, c.az, 100, 1);
  }
  if (t >= R6 && t < R8) beats(R6 + 0.3, R8, 6, (i) => floor('ripples', c.ax, c.az, 9 + (i % 3) * 3, 0.9, { color: BLOOD, hot: 0.6, grow: 1.5, alpha: 0.6 }));
  // Those caught: standing on the mirror; coming apart; gone. Then thrown out as it shuts.
  const gone = seg(R6 + 1.1, R7 - 0.2);
  each((v, i) => {
    if (t < R6) return void hold(v, v.hx, v.hy, v.hz);
    if (t < R8 + 0.05) {
      hold(v, v.hx, v.hy + 0.5 * sm(gone), v.hz, false, 0, 1 - sm(gone));
      if (gone > 0 && gone < 1 && Math.floor(t * 14 + i) % 2 === 0) motes(v.hx, midY(v) + 0.4, v.hz, 2);
      return;
    }
    if (t < R8 + 0.4) hold(v, tx + rx * (i - 2) * 0.5, ty - 0.6, tz + rz * (i - 2) * 0.5, true, (t - R8) * (9 + i), seg(R8 + 0.05, R8 + 0.3));
  });
  beats(R6 + 0.5, R7 - 0.3, 7, (i) => {
    each((v) => {
      chip(v, 0.03);
      hitFx(vx(v), midY(v), vz(v), 1.4 + i * 0.2, BLOOD);
    });
    sound('hit_spell', c.ax, c.az, 100, 0.7);
    if (i === 3) sound('cast_dark', c.ax, c.az, 100, 1);
  });
  if (on(R7)) sound('shimmer', c.ax, c.az, 100, 0.8);
  // It closes.
  if (on(R8)) {
    lines(0.8);
    shake(0.5);
    sound('dive', tx, tz, 100, 1);
    sound('rumble', tx, tz, 100, 0.8);
  }
  if (on(R8 + 0.4)) {
    each((v, i) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 2.6, BLOOD);
      fling(v, tx - sx * 4, tz - cz * 4, 6 + (i % 3) * 2, 3 + (i % 2) * 2, 0.05);
    });
    sparks(tx, ty, tz, 40, 12, { life: 0.9, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, gravity: 6, drag: 1 });
    frame(0.05, BLOOD_CORE);
    flash(0.5);
    shake(0.8);
    punch(0.8);
    sound('finisher', tx, tz, 100, 1);
    sound('slam', tx, tz, 100, 1);
  }
  if (on(R9 + 0.3)) {
    card({ tile: 'star', x: tx, y: ty, z: tz, size: 2.2, life: 0.3, hot: 1, color: '#ffffff' });
    sound('blink', tx, tz, 80, 1);
  }
  slow(t < R9 ? 0.03 : lerp(0.2, 0.7, seg(R9, c.dur)));

  // The camera: wide behind the caster as the cut is drawn; close, low and to one side for the hands, the strain and
  // the opening, staying there as its edge goes by. Inside: far back and low, everything on the line of the horizon;
  // then high over the ring on the water. Outside again, wide, as it shuts.
  if (t < R2) camAt(c.px - sx * 9 + cz * 2.5, g0 + 2.4, c.pz - cz * 9 - sx * 2.5, c.px + sx * 3, g0 + 2.6, c.pz + cz * 3, 0, 0);
  else if (t < R6) camAt(ex, ey, ez, lx, ly, lz, lerp(4, -2, seg(R3, R4)), 0.04);
  else if (t < R7) camAt(c.px - sx * lerp(6, 7.5, seg(R6, R7)), g0 + 1.2, c.pz - cz * lerp(6, 7.5, seg(R6, R7)), c.px + sx * c.dist * 0.6, g0 + 3.6, c.pz + cz * c.dist * 0.6, 8, 0);
  else if (t < R8) camAt(c.ax - sx * 9 + cz * 2, ag + lerp(15, 17, seg(R7, R8)), c.az - cz * 9 - sx * 2, c.ax, ag, c.az, 0, 0.03);
  else camAt(c.px - sx * 8 - cz * 3.4, g0 + 3.4, c.pz - cz * 8 + sx * 3.4, c.px + sx * 3, g0 + 2.6, c.pz + cz * 3, 2, 0);
}
defineMove('riftrend', 'Rend Reality', riftrend, 9.7, 18, 9);

// ---------------------------------------------------------------------------------------------------------------------
// Demon Sword: Blood Eclipse.

/**
 * Blood Eclipse, beat for beat. A line of red stands up in the air at the caster's hand. Close, over their shoulder:
 * it opens, an eye with a black sun in it, its edges crawling with light, and they reach in. They draw out a great
 * barbed blade of red crystal, a step back for every arm's length of it, smoke pouring off it; the eye narrows to a
 * line behind it and goes out in a ring. From above: they heave it up. A sigil spreads under their feet, a column of
 * red climbs beside them, and the blade grows till it's four times their height and more, held up and out over the
 * field. They hold it there: red lightning crawls over it and earths itself all round, smoke comes off the ground,
 * stones lift. Then it comes down. Low and close in front of them: the ground goes up in red along the whole line of
 * it. From above again: a trench burnt black and cracked with red runs from their feet out through where the enemy
 * stood, smoking.
 */
function bloodeclipse() {
  const c = st.c;
  const t = st.t;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const E1 = 0.3; // close: it opens
  const E2 = 1.3; // the blade is drawn
  const E3 = 2.6; // the eye shuts
  const E4 = 2.9; // heaved up
  const E5 = 3.4; // the sigil; it grows
  const E6 = 4.3; // held: lightning
  const E7 = 7.6; // it comes down
  const E8 = 7.9; // the ground goes up
  const E9 = 8.7; // the trench
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const BACK = 2.6;
  const back = BACK * sm(seg(E2, E3));
  // (Their right hand's side.)
  const qx = cz;
  const qz = -sx;
  const x = c.px - qx * back;
  const z = c.pz - qz * back;
  const g0 = ground(c.px, c.pz);
  const g = ground(x, z);
  const REACH = Math.max(24, c.dist + 10);
  stand(x, z, c.yaw);
  blaze(1);
  if (t > 0.25 && t < c.dur - 0.45) apart();
  dark(0.6 * sm(seg(0, E1 + 0.3)) * (1 - seg(E9 + 0.5, c.dur - 0.2)) + 0.25 * seg(E5, E6) * (1 - seg(E8, E9)), '#1a0206');
  if (on(0)) {
    act('Spellcast_Raise', E1, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (on(E1 + 0.35)) act('1H_Melee_Attack_Stab', 0.3, true);
  if (on(E2)) act('Walking_Backwards', E3 - E2, true);
  if (on(E3)) act('2H_Melee_Idle', 0.3, true);
  if (on(E4)) act('Spellcast_Raise', 0.4, true);
  if (on(E7 - 0.12)) act('2H_Melee_Attack_Chop', 0.5, true);
  if (on(E9)) act('2H_Melee_Idle', 1, true);

  // The eye: standing at arm's length in front of them.
  const rx0 = c.px + qx * 1.7 + sx * 0.7;
  const ry0 = g0 + c.ph * 0.62;
  const rz0 = c.pz + qz * 1.7 + cz * 0.7;
  if (t < E4) {
    const pr = prop(0, 'tear', rx0, ry0 + 0.4, rz0, 3.9 * easeOut(seg(0, 0.25)), 1 - seg(E3 + 0.2, E4), BLOOD);
    pr.h = t < E3 ? 0.82 * easeOut(seg(E1, E1 + 0.45)) * (1 - 0.3 * seg(E2 + 0.4, E3)) : 0.57 * (1 - sm(seg(E3, E3 + 0.2)));
    pr.k = 0;
    pr.m = 0.3;
    light(rx0, ry0 + 0.4, rz0, 2.2, 8, 0.08, BLOOD);
    if (t >= E1 && Math.floor(t * 16) % 2 === 0) {
      const a = rnd(Math.floor(t * 16), 3) * TAU;
      card({ tile: 'crackle', x: rx0 + cz * Math.sin(a) * 1.1, y: ry0 + 0.4 + Math.cos(a) * 1.8, z: rz0 - sx * Math.sin(a) * 1.1, size: 1.6, life: 0.14, rot: a, hot: 1, color: BLOOD_CORE });
    }
  }
  if (on(0)) sound('swing', rx0, rz0, 60, 0.8);
  if (on(E1)) {
    sound('portal_open', rx0, rz0, 70, 1);
    shake(0.3);
  }
  if (on(E3 + 0.22)) {
    card({ tile: 'ring', x: rx0, y: ry0 + 0.4, z: rz0, size: 0.8, grow: 5, life: 0.4, hot: 1, color: BLOOD });
    sound('blink', rx0, rz0, 70, 1);
  }

  // The blade. Drawn: its point still in the eye, as much of it out as they've stepped back. Heaved up; grown; held
  // out over the field; brought down.
  const hx = x + qx * 0.45 + sx * 0.35;
  const hz = z + qz * 0.45 + cz * 0.35;
  const hy = up(0.6);
  const FULL = 3.8;
  const GIANT = Math.min(19, REACH * 0.7);
  if (t >= E2 - 0.15 && t < E9 + 0.5) {
    let len = FULL;
    let lean = 1.45; // (from straight up, toward the field)
    let fade = 1;
    let px = hx;
    let py = hy;
    let pz = hz;
    let draw = true;
    if (t < E3 + 0.1) {
      const d = Math.hypot(rx0 - hx, rz0 - hz);
      len = Math.min(FULL, d + 0.15);
      fade = seg(E2 - 0.15, E2);
      const pr = propTo(1, 'greatblade', hx, hy, hz, hx + ((rx0 - hx) / d) * len, hy + (ry0 + 0.4 - hy) * (len / d), hz + ((rz0 - hz) / d) * len, 1, fade, BLOOD);
      pr.h = c.yaw;
      if (Math.floor(t * 12) % 2 === 0) card({ tile: 'puff', x: lerp(hx, rx0, 0.6), y: hy + 0.3, z: lerp(hz, rz0, 0.6), size: 1.1, grow: 1.8, life: 0.7, color: SOOT, smoke: true, alpha: 0.8, vy: 1.2 });
      draw = false;
    } else {
      py = up(0.92);
      px = x + sx * 0.25;
      pz = z + cz * 0.25;
      lean = t < E5 ? lerp(1.45, -0.45, easeOut(seg(E3 + 0.1, E4 + 0.35))) : t < E7 ? lerp(-0.45, 0.72, sm(seg(E5, E5 + 0.7))) + 0.02 * Math.sin(t * 5) : lerp(0.72, 1.6, easeIn(seg(E7, E8)));
      len = lerp(FULL, GIANT, sm(seg(E5 + 0.1, E6)));
      fade = 1 - seg(E8, E8 + 0.14);
    }
    const dx = sx * Math.sin(lean);
    const dy = Math.cos(lean);
    const dz = cz * Math.sin(lean);
    if (draw) propTo(1, 'greatblade', px, py, pz, px + dx * len, py + dy * len, pz + dz * len, 1, fade, BLOOD).h = c.yaw + Math.PI / 2;
    if (draw) light(px + dx * len * 0.5, py + dy * len * 0.5, pz + dz * len * 0.5, 6, 12 + len, 0.08, BLOOD);
    // (Smoke pouring off it as it comes; lightning crawling over it while it's held.)
    if (draw && t < E4 && Math.floor(t * 12) % 2 === 0) {
      const k = rnd(Math.floor(t * 12), 4);
      card({ tile: 'puff', x: px + dx * len * k, y: py + dy * len * k + 0.2, z: pz + dz * len * k, size: 1.1, grow: 1.8, life: 0.7, color: SOOT, smoke: true, alpha: 0.8, vy: 1.2 });
    }
    if (t >= E5 + 0.4 && t < E7)
      beats(E5 + 0.4, E7, 22, (i) => {
        const k = 0.2 + rnd(i, 6) * 0.8;
        const a = rnd(i, 7) * TAU;
        const d = 3 + rnd(i, 8) * 7;
        const ex = x + Math.sin(a) * d;
        const ez = z + Math.cos(a) * d;
        bolt(px + dx * len * k, py + dy * len * k, pz + dz * len * k, ex, i % 3 === 0 ? py + dy * len * k + 4 : ground(ex, ez), ez, 0.14 + 0.1 * rnd(i, 9), 0.22, i % 2 ? BLOOD_CORE : BLOOD);
        if (i % 3 !== 0) card({ tile: 'flare', x: ex, y: ground(ex, ez) + 0.3, z: ez, size: 2.2, life: 0.16, hot: 1, color: BLOOD });
        if (i % 4 === 0) sound('cast_lightning', ex, ez, 90, 0.5);
        shake(0.2);
      });
    // The stroke it leaves coming down.
    if (t >= E7 && t < E8 + 0.25) ribbon(2, px, py, pz, px + dx * len, py + dy * len, pz + dz * len, 0.9 * seg(E7, E8), len * 0.5, 1 - seg(E8, E8 + 0.25), BLOOD, cz, 0, -sx);
  }
  if (on(E2)) {
    sound('clang_big', hx, hz, 70, 0.8);
    sound('rumble', hx, hz, 70, 0.8);
  }
  if (on(E4)) {
    sound('swing_heavy', x, z, 70, 1);
    shake(0.3);
  }
  // The sigil under them, and the column of red beside them.
  if (t >= E5 && t < E9) {
    const k = easeOut(seg(E5, E5 + 0.5));
    const fade = 1 - seg(E8, E9);
    prop(3, 'circle', x, g + 0.1, z, 11 * k, 0.9 * fade, BLOOD);
    const cx = x - sx * 0.6 - cz * 2.2;
    const cz2 = z - cz * 0.6 + sx * 2.2;
    prop(4, 'pillar', cx, ground(cx, cz2), cz2, 0.4, 0.3 * fade, BLOOD).h = 15 * easeOut(seg(E5 + 0.1, E6));
    beats(E5 + 0.2, E7, 16, () => card({ tile: 'spike', x: cx, y: ground(cx, cz2) + 0.5, z: cz2, size: 1.5, life: 0.9, hot: 1, color: BLOOD_CORE, vy: 13 }));
  }
  if (on(E5)) {
    floor('thickRing', x, z, 3, 0.6, { grow: 4, hot: 1, color: BLOOD });
    sound('charge', x, z, 90, 1);
    sound('gather', x, z, 90, 1);
    shake(0.4);
  }
  // Held: smoke off the ground, stones lifting; the lightning finds those in front of it.
  if (t >= E6 - 0.3 && t < E7) {
    if (Math.floor(t * 9) % 2 === 0) {
      const a = rnd(Math.floor(t * 9), 2) * TAU;
      const d = 1 + rnd(Math.floor(t * 9), 3) * 4;
      card({ tile: 'puff', x: x + Math.sin(a) * d, y: g + 0.4, z: z + Math.cos(a) * d, size: 2, grow: 1.7, life: 1.1, color: SOOT, smoke: true, alpha: 0.7, vy: 1.6 });
      sparks(x + Math.sin(a) * d * 1.4, g + 0.2, z + Math.cos(a) * d * 1.4, 2, 2, { life: 1.2, size: 0.34, color: '#3a2a2c', fadeTo: '#120a0c', gravity: -4, drag: 0.6 });
    }
    shake(0.1);
  }
  beats(E6, E7 - 0.2, 6, (i) => {
    each((v) => {
      chip(v, 0.03);
      bolt(vx(v) + (rnd(i, 11) - 0.5) * 3, midY(v) + 9, vz(v) + (rnd(i, 12) - 0.5) * 3, vx(v), midY(v), vz(v), 0.24, 0.2, BLOOD_CORE);
      hitFx(vx(v), midY(v), vz(v), 1.8, BLOOD);
    });
    sound('thunder', c.ax, c.az, 100, 0.5);
  });
  each((v) => t < E8 && hold(v, v.hx, v.hy, v.hz));
  if (on(E7)) {
    lines(1);
    sound('swing_heavy', x, z, 100, 1);
    sound('dive', x, z, 100, 1);
  }
  // It lands: the ground goes up along the whole line of it.
  const N = Math.ceil(REACH / 3.4);
  if (on(E8)) {
    for (let i = 0; i < N; i++) {
      const d = 2.5 + i * 3.4;
      const bx = x + sx * d;
      const bz = z + cz * d;
      const by = ground(bx, bz);
      crater(bx, bz, 2.6);
      card({ book: 'blast', x: bx, y: by + 1.6, z: bz, size: 8, life: 0.6, delay: i * 0.018, hot: 1, color: BLOOD });
      card({ tile: 'light', x: bx, y: by + 5, z: bz, size: 11, stretch: 0.3, life: 0.45, delay: i * 0.018, hot: 1, color: i % 2 ? BLOOD_CORE : BLOOD });
      floor('crackle', bx, bz, 8, 3.2, { rot: rnd(i, 3) * TAU, hot: 1, color: BLOOD, hold: 0.85, delay: i * 0.018 });
      floor('circle', bx, bz, 6.5, 4, { color: SOOT, smoke: true, alpha: 0.9, hold: 0.8, delay: i * 0.018 });
      if (i % 2 === 0) bolt(bx, by + 12, bz, bx + cz * (rnd(i, 4) - 0.5) * 8, by, bz - sx * (rnd(i, 4) - 0.5) * 8, 0.3, 0.35, BLOOD_CORE);
    }
    each((v, i) => {
      finish(v, 0.8);
      hitFx(vx(v), midY(v), vz(v), 3.4, BLOOD);
      fling(v, x, z, 8 + (i % 3) * 2, 7 + (i % 2) * 3, 0.1);
    });
    floor('light', x + sx * 6, z + cz * 6, 34, 0.8, { hot: 0.5, color: BLOOD, alpha: 0.8 });
    shock(x + sx * 3, z + cz * 3, 44, 0.6, 0, BLOOD_CORE);
    sparks(x + sx * 4, g + 0.6, z + cz * 4, 80, 20, { life: 1.2, size: 0.36, color: '#ffffff', fadeTo: BLOOD, gravity: 9, drag: 0.8 });
    frame(0.08, '#ffffff');
    flash(1);
    shake(1);
    punch(1);
    sound('explosion', x, z, 140, 1);
    sound('finisher', x, z, 140, 1);
    sound('thunder', x, z, 140, 1);
    sound('slam', x, z, 140, 1);
  }
  if (t >= E8 && t < E9) shake(0.4);
  // The trench: smoking.
  beats(E8 + 0.2, c.dur - 0.5, 14, (i) => {
    const d = 2 + rnd(i, 21) * (REACH - 4);
    const bx = x + sx * d + cz * (rnd(i, 22) - 0.5) * 3;
    const bz = z + cz * d - sx * (rnd(i, 22) - 0.5) * 3;
    card({ tile: 'puff', x: bx, y: ground(bx, bz) + 0.6, z: bz, size: 3.4, grow: 1.9, life: 1.6, color: i % 3 ? SOOT : '#6a5a4a', smoke: true, alpha: 0.75, vy: 1.4 });
  });
  slow(t < E8 + 0.1 ? 0.03 : lerp(0.1, 0.7, seg(E9, c.dur)));

  // The camera: a look at them from behind; close over the shoulder for the eye and the drawing of the blade; high
  // behind and to one side as it's heaved up, grown and held; low and close in front as it lands; high again for the
  // trench.
  if (t < E1) camAt(c.px - sx * 6 + cz * 2, g0 + 2.2, c.pz - cz * 6 - sx * 2, c.px + sx * 1, g0 + 1.4, c.pz + cz * 1, 0, 0);
  else if (t < E4) camAt(c.px - sx * 3.3 - qx * 1.1, g0 + c.ph * 1.05, c.pz - cz * 3.3 - qz * 1.1, lerp(rx0, hx, 0.5), ry0 + 0.3, lerp(rz0, hz, 0.5), lerp(-2, 4, seg(E2, E3)), 0.03);
  else if (t < E8) camAt(x - sx * lerp(5, 7, sm(seg(E5, E6))) - qx * lerp(4, 6, sm(seg(E5, E6))), g + lerp(3.6, 6, sm(seg(E5, E6))), z - cz * lerp(5, 7, sm(seg(E5, E6))) - qz * lerp(4, 6, sm(seg(E5, E6))), x + sx * 3.5, g + lerp(2, 6.5, sm(seg(E5, E6))), z + cz * 3.5, 10, 0.03);
  else if (t < E9) camAt(x + sx * 6 + qx * 6.5, g + 1.1, z + cz * 6 + qz * 6.5, x + sx * 3, g + 1.4, z + cz * 3, 10, 0.06);
  else camAt(x - sx * 6 - qx * 5, g + lerp(7, 8.5, seg(E9, c.dur)), z - cz * 6 - qz * 5, x + sx * REACH * 0.3, g, z + cz * REACH * 0.3, 12, 0);
  if (t >= E1 && t < E4) key(3, '#ffd0d0');
}
defineMove('bloodeclipse', 'Blood Eclipse', bloodeclipse, 10.4, 18, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Heavenbreak.

/**
 * Heavenbreak, beat for beat. A sigil spreads under the caster's feet and they raise a hand to the sky; red lightning
 * walks round them and finds the enemy, and a storm the colour of blood boils overhead. They turn and throw a spark
 * up into it: it bursts into a ring, falls in on itself to a point, and from the point a great sigil draws itself
 * across the sky, wider and wider, till its lines blaze white. It comes down. A tide of red runs over the ground from
 * the horizon, and the world breaks like glass: shards of it turn past the lens, and behind where it was there is only
 * a red dark, the ground veined with fire, a line of light where the horizon was. Those caught come apart into motes.
 * The caster stands in it, small, the pieces drifting. Then the light comes back.
 */
function heavenbreak() {
  const c = st.c;
  const t = st.t;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const S2 = 0.8; // lightning; the storm
  const S3 = 4.0; // the spark thrown
  const S4 = 4.4; // a ring in the sky
  const S5 = 5.2; // to a point
  const S6 = 6.0; // the sigil draws itself
  const S7 = 7.6; // its lines blaze
  const S8 = 8.0; // it comes down
  const S9 = 8.8; // the world breaks
  const S10 = 10.0; // the red dark
  const S11 = 12.4; // the light comes back
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const x = c.px;
  const z = c.pz;
  const g = ground(x, z);
  const ag = ground(c.ax, c.az);
  const SKY = 24;
  // (Over the field between them.)
  const kx = x + sx * c.dist * 0.6;
  const kz = z + cz * c.dist * 0.6;
  const ky = g + SKY;
  stand(x, z, c.yaw);
  blaze(1);
  dark(t < S9 ? 0.78 * sm(seg(0, S2)) : t < S11 ? 1 : 1 - sm(seg(S11, c.dur - 0.1)), VOID);
  if (t > 0.25 && t < c.dur - 0.3) apart();
  if (on(0)) {
    act('Spellcast_Raise', S3, true);
    sound('cast_dark', x, z, 70, 1);
    sound('charge', x, z, 70, 1);
  }
  if (on(S3)) act('Throw', 0.5, true);
  if (on(S5)) act('Spellcast_Long', S8 - S5, true);
  if (on(S8)) act('Spellcast_Shoot', 0.5, true);
  if (on(S10)) act('Idle', 1, true);

  // The sigil under them.
  if (t < S9) prop(0, 'circle', x, g + 0.1, z, 7 * easeOut(seg(0, 0.6)), 0.9, BLOOD);
  if (on(0)) floor('thickRing', x, z, 2, 0.6, { grow: 5, hot: 1, color: BLOOD });
  // Lightning walks round them and finds the enemy; the storm boils.
  if (t >= S2 - 0.2 && t < S9) {
    // (A moon the colour of blood behind it all, lightning across its face.)
    const pr = prop(1, 'moon', kx + sx * 16, ky + 14, kz + cz * 16, 20, seg(S2 - 0.2, S2 + 0.8) * (1 - seg(S8, S9)), '#c00a1e');
    pr.h = 0.03;
    pr.k = 0;
  }
  beats(S2, S3, 14, (i) => {
    // (Ahead of them and to the far side from the lens, never across it.)
    const a = -0.4 + rnd(i, 3) * 2.4;
    const d = 3 + rnd(i, 4) * 6;
    const bx = x + (sx * Math.cos(a) + qx * Math.sin(a)) * d;
    const bz = z + (cz * Math.cos(a) + qz * Math.sin(a)) * d;
    bolt(bx + qx * rnd(i, 5) * 4, g + 16, bz + qz * rnd(i, 5) * 4, bx, ground(bx, bz), bz, 0.2 + 0.12 * rnd(i, 7), 0.25, i % 2 ? BLOOD_CORE : BLOOD);
    card({ tile: 'flare', x: bx, y: ground(bx, bz) + 0.3, z: bz, size: 2.6, life: 0.18, hot: 1, color: BLOOD });
    if (i % 2 === 0) {
      each((v) => {
        bolt(vx(v) + (rnd(i, 8) - 0.5) * 4, midY(v) + 14, vz(v) + (rnd(i, 9) - 0.5) * 4, vx(v), midY(v), vz(v), 0.26, 0.22, BLOOD_CORE);
        chip(v, 0.025);
        hitFx(vx(v), midY(v), vz(v), 1.8, BLOOD);
      });
      sound('thunder', c.ax, c.az, 110, 0.6);
    } else sound('cast_lightning', bx, bz, 90, 0.6);
    shake(0.25);
  });
  // The spark: up into the storm; a ring; a point.
  if (t >= S3 + 0.15 && t < S6) {
    const fly = easeOut(seg(S3 + 0.15, S4));
    const px = lerp(x + sx * 0.5, kx, fly);
    const py = lerp(up(1.1), ky, fly);
    const pz = lerp(z + cz * 0.5, kz, fly);
    prop(2, 'orb', px, py, pz, 0.5 + 0.5 * seg(S5, S6), 1, BLOOD_CORE);
    if (t < S4) sparks(px, py, pz, 2, 2, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: BLOOD, drag: 2 });
  }
  if (on(S3 + 0.15)) {
    sound('cast_whoosh', x, z, 80, 1);
    sound('bow', x, z, 80, 0.8);
  }
  if (on(S4)) {
    card({ tile: 'ring', x: kx, y: ky, z: kz, size: 3, grow: 6, life: S5 - S4, face: 'ground', hot: 1, color: BLOOD_CORE, hold: 0.7 });
    card({ tile: 'flare', x: kx, y: ky, z: kz, size: 9, life: 0.3, hot: 1, color: '#ffffff' });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      bolt(kx, ky, kz, kx + Math.sin(a) * 9, ky + (rnd(i, 2) - 0.5) * 3, kz + Math.cos(a) * 9, 0.2, 0.4, BLOOD_CORE);
    }
    shake(0.4);
    sound('thunder', kx, kz, 140, 1);
  }
  if (t >= S4 && t < S5) beats(S4, S5, 5, (i) => bolt(kx, ky, kz, kx + Math.sin(i * 2.4) * 10, ky + (rnd(i, 3) - 0.5) * 4, kz + Math.cos(i * 2.4) * 10, 0.16, 0.2, BLOOD));
  if (on(S5)) {
    card({ tile: 'ring', x: kx, y: ky, z: kz, size: 18, grow: 0.1, life: S6 - S5, face: 'ground', hot: 1, color: BLOOD });
    sound('gather', kx, kz, 140, 1);
  }
  // The sigil in the sky: wider and wider; then its lines blaze.
  if (t >= S6 && t < S8 + 0.25) {
    const k = easeOut(seg(S6, S7));
    const hot = seg(S7, S8);
    const fade = 1 - seg(S8, S8 + 0.25);
    prop(3, 'circle', kx, ky, kz, (3 + 15 * k) * (1 + 0.1 * hot), fade, hot > 0.5 ? BLOOD_CORE : BLOOD);
    prop(4, 'circle', kx, ky - 0.4, kz, (2 + 9 * k) * (1 + 0.1 * hot), fade * 0.8, BLOOD_CORE);
    light(kx, ky - 4, kz, 6 + 10 * hot, 60, 0.08, BLOOD);
    if (hot > 0 && Math.floor(t * 30) % 2 === 0) {
      const a = rnd(Math.floor(t * 30), 3) * TAU;
      bolt(kx, ky, kz, kx + Math.sin(a) * 18, ky - 1, kz + Math.cos(a) * 18, 0.16, 0.12, '#ffffff');
    }
  }
  if (on(S6)) {
    card({ tile: 'heptagram', x: kx, y: ky - 0.2, z: kz, size: 6, grow: 5.2, life: S8 - S6, face: 'ground', hot: 1, color: BLOOD_CORE, hold: 0.85, spin: 0.5 });
    sound('portal_open', kx, kz, 140, 1);
    sound('shimmer', kx, kz, 140, 1);
  }
  if (on(S7)) {
    card({ tile: 'flare', x: kx, y: ky, z: kz, size: 16, life: 0.4, hot: 1, color: '#ffffff' });
    sound('charge', kx, kz, 140, 1);
    shake(0.4);
  }
  // It comes down.
  if (t >= S8 && t < S8 + 0.5) prop(5, 'pillar', c.ax, ag, c.az, 9 * (1 - 0.5 * seg(S8 + 0.2, S8 + 0.5)), 1 - seg(S8 + 0.3, S8 + 0.5), BLOOD_CORE).h = SKY + 4;
  if (on(S8)) {
    each((v) => {
      chip(v, 0.12);
      hitFx(vx(v), midY(v), vz(v), 3.2, BLOOD);
    });
    card({ book: 'blast', x: c.ax, y: ag + 3, z: c.az, size: 20, life: 0.6, hot: 1, color: BLOOD });
    shock(c.ax, c.az, 46, 0.6, 0, BLOOD_CORE);
    crater(c.ax, c.az, 7);
    frame(0.1, '#ffffff');
    flash(1);
    shake(1);
    punch(1);
    lines(1);
    sound('explosion', c.ax, c.az, 160, 1);
    sound('finisher', c.ax, c.az, 160, 1);
    sound('thunder', c.ax, c.az, 160, 1);
  }
  // A tide of red over the ground from the horizon.
  if (on(S8 + 0.2)) {
    for (let i = 0; i < 3; i++) floor('thickRing', c.ax, c.az, 8, 0.7, { grow: 9, delay: i * 0.12, hot: 1, color: i ? BLOOD : BLOOD_CORE });
    floor('light', c.ax, c.az, 70, 1.2, { hot: 0.6, color: BLOOD, alpha: 0.85, hold: 0.6 });
    sound('rumble', c.ax, c.az, 160, 1);
  }
  // The world breaks like glass; behind it, the red dark.
  const mx = lerp(x, c.ax, 0.5);
  const mz = lerp(z, c.az, 0.5);
  if (t >= S9 && t < S11 + 0.4) {
    const fly = t < S10 ? 0.75 * easeOut(seg(S9, S10)) : 0.75 + 0.25 * seg(S10, S11);
    prop(6, 'shards', mx, g + 3, mz, 15, 1 - seg(S11 - 0.4, S11 + 0.3), '#ff5a66').h = fly;
    // (Nothing beyond them.)
    const far = c.dist + 20;
    const pr = prop(7, 'tear', x + sx * far, g + 4, z + cz * far, 700, 1 - seg(S11, S11 + 0.4), BLOOD);
    pr.h = 1;
    pr.m = 1;
    const hz = prop(8, 'eclipse', x + sx * (far - 3), g + 12, z + cz * (far - 3), 10, (1 - seg(S11, S11 + 0.3)) * seg(S9, S9 + 0.3), BLOOD);
    hz.h = 10.6;
    hz.k = 30;
    hz.m = 1;
  }
  if (on(S9)) {
    for (let i = 0; i < 9; i++) {
      const a = rnd(i, 4) * TAU;
      const d = rnd(i, 5) * 22;
      floor('crackle', mx + Math.sin(a) * d, mz + Math.cos(a) * d, 16 + rnd(i, 6) * 10, S11 - S9 + 0.4, { rot: a, hot: 1, color: BLOOD, hold: 0.9, alpha: 0.8 });
    }
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 2.6, BLOOD);
      fling(v, x, z, 1 + (i % 3), 2, 0);
    });
    frame(0.08, '#ffffff');
    flash(0.8);
    shake(1);
    punch(0.8);
    sound('clang_big', mx, mz, 160, 1);
    sound('slam', mx, mz, 160, 1);
    sound('block', mx, mz, 160, 1);
  }
  // Those caught: held where they stand; then they come apart.
  const gone = seg(S9 + 0.1, S10 - 0.1);
  each((v, i) => {
    if (t < S9) return void hold(v, v.hx, v.hy, v.hz);
    if (t < S11) {
      hold(v, v.hx, v.hy + 0.4 * gone, v.hz, false, 0, 1 - sm(gone));
      if (gone > 0 && gone < 1 && Math.floor(t * 16 + i) % 2 === 0) motes(v.hx, v.hy + 1, v.hz, 3, 0.8);
    }
  });
  if (t >= S10 && t < S11 && Math.floor(t * 6) % 2 === 0) motes(mx + (rnd(Math.floor(t * 6), 3) - 0.5) * 20, g + 0.4, mz + (rnd(Math.floor(t * 6), 4) - 0.5) * 20, 2, 2);
  if (on(S10)) sound('drum', x, z, 100, 1);
  if (on(S11)) {
    sound('shimmer', x, z, 100, 1);
    sound('dive', x, z, 100, 0.7);
  }
  slow(t < S11 ? 0.03 : lerp(0.2, 0.7, seg(S11, c.dur)));

  // The camera: low and to one side of them for the sigil, the raised hand and the lightning; low behind them, looking
  // up, for the spark, the ring and the sigil in the sky; high and wide as it comes down and the tide runs out; at
  // their shoulder as the world breaks; then far back in the red dark.
  if (t < S3) camAt(x - sx * 2.5 - qx * lerp(6, 5, seg(0, S3)), g + 0.9, z - cz * 2.5 - qz * lerp(6, 5, seg(0, S3)), x + sx * 2, g + lerp(1.6, 3.4, sm(seg(S2 - 0.2, S2 + 1))), z + cz * 2, 10, 0.03);
  else if (t < S8) camAt(x - sx * 4.2 + qx * 2.2, g + 0.7, z - cz * 4.2 + qz * 2.2, lerp(x, kx, 0.75), g + lerp(8, 15, sm(seg(S3, S6))), lerp(z, kz, 0.75), 14, -0.03);
  else if (t < S9) camAt(x - sx * 9 - qx * 5, g + 7, z - cz * 9 - qz * 5, c.ax, ag + 3, c.az, 12, 0.03);
  else if (t < S10) camAt(x - sx * 3 - qx * 2.4, g + 1.3, z - cz * 3 - qz * 2.4, lerp(x, c.ax, 0.6), g + 2.4, lerp(z, c.az, 0.6), 10, 0.05);
  else camAt(x - sx * lerp(10, 12, seg(S10, S11)) + qx * 3, g + 3.2, z - cz * lerp(10, 12, seg(S10, S11)) + qz * 3, x + sx * 5, g + 1.6, z + cz * 5, 8, 0);
}
defineMove('heavenbreak', 'Heavenbreak', heavenbreak, 13.4, 18, 9);
