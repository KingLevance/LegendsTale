/* The Tenth Step's The Long Way Down. (See moves.ts for how a cut reads, stairfall.ts for the tower's timetable,
   stairprops.ts for its stones and the echoes on them.) */
import { act, actOn, apart, blaze, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, ground, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, ribbon, rnd, seg, seize, shake, slow, sm, sound, sparks, st, stand, streak } from './cutaway';
import type { CutVictim } from './cutaway';
import { hidden, see, shot } from './clearshot';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { felt, heave } from './moves2';
import { CRANED, FLAT, HUNG, WARY } from './moves8';
import { floor } from './spells';
import { type Beat, flow, type Stance } from './stance';
import { COURSE, COURSES, goneAt, highAt, inside, landAt, LW, REACH, spine, struckAt, TOP, wall } from './stairfall';

const TAU = Math.PI * 2;
const ECHO = '#ffe9a8';
const BLUE = '#9fd0ff';
const DUST = '#b7a78a';

/** The glaive stood by them, lifted, and its foot knocked on the ground; the climb watched; drawn back; through; and
    a boot put, in the end, on the last of it. */
const STOOD: Partial<Stance> = { drop: 0.05, r: [-0.56, -0.44, 0.44], rt: [0, 1, 0.02], l: [0.34, -0.9, 0.06], rf: [-0.36, 0, 0.1], lf: [0.34, 0, -0.08], nod: 0.04 };
const LIFTED: Partial<Stance> = { ...STOOD, drop: 0.02, lean: -0.06, r: [-0.56, -0.1, 0.5], nod: -0.12 };
const KNOCKED: Partial<Stance> = { ...STOOD, drop: 0.16, lean: 0.12, r: [-0.56, -0.5, 0.46], nod: 0.2 };
const WATCHING: Partial<Stance> = { ...STOOD, lean: -0.16, nod: -0.5 };
const BACK: Partial<Stance> = { drop: 0.42, hip: -0.25, lean: 0.2, twist: -1.0, r: [-0.72, -0.3, 0.02], l: [-0.1, -0.35, 0.62], rt: [-0.62, 0.12, -0.78], rf: [-0.6, 0, -0.3], lf: [0.46, 0, 0.5], look: 0.7, nod: -0.12 };
const THROUGH: Partial<Stance> = { drop: 0.5, hip: 0.3, lean: 0.36, twist: 1.0, r: [0.5, -0.24, 0.62], l: [0.72, -0.36, 0.16], rt: [0.94, 0.05, 0.34], rf: [-0.5, 0, 0.5], lf: [0.55, 0, -0.5], look: -0.7, nod: -0.1 };
// (Level all the way round, out to their right and past the front of them: straight from the one to the other, it'd go up over
// their head and down again.)
const ROUND: Partial<Stance> = { ...BACK, twist: -0.45, r: [-0.7, -0.28, 0.4], l: [0.05, -0.36, 0.66], rt: [-0.86, 0.04, 0.5], look: 0.3 };
const ACROSS: Partial<Stance> = { ...THROUGH, twist: 0.3, r: [-0.15, -0.26, 0.82], l: [0.42, -0.38, 0.5], rt: [0.12, 0.02, 0.99], look: -0.2 };
const RESTED: Partial<Stance> = { ...STOOD, drop: 0.08, lean: 0.12, l: [0.2, -0.5, 0.5], rf: [-0.34, 0, 0], lf: [0.26, 0.6, 0.86], nod: 0.16 };
const STEPPING: Partial<Stance> = { ...RESTED, lean: -0.04, lf: [0.28, 0.95, 0.6], nod: 0.24 };
const BODY: Beat[] = [
  [0, STOOD],
  [LW.knock - 0.42, STOOD],
  [LW.knock - 0.14, LIFTED],
  [LW.knock, KNOCKED],
  [LW.knock + 0.3, KNOCKED],
  [LW.first + 0.3, WATCHING],
  [LW.wind, WATCHING],
  [LW.wind + 0.35, BACK],
  [LW.swing, BACK],
  [LW.swing + 0.06, ROUND],
  [LW.swing + 0.12, ACROSS],
  [LW.cut + 0.03, THROUGH],
  [LW.lean + 0.5, THROUGH],
  [LW.down, WATCHING],
  [LW.roll + 0.2, STOOD],
  [LW.foot - 0.12, { ...STOOD, nod: 0.34 }],
  [LW.foot + 0.12, STEPPING],
  [LW.foot + 0.26, RESTED],
  [LW.end, RESTED],
];

const u = new Float32Array(COURSES + 1);
const h = new Float32Array(COURSES + 1);

/** The way it's felled: out across the field with the most room to lie in, near level, and never on whoever felled it. */
function fallsTo(x: number, z: number, yaw: number): number {
  const A = st.sim.arena;
  const y0 = ground(x, z);
  let best = yaw + 1.3;
  let least = Infinity;
  for (const off of [1.3, -1.3, 1.65, -1.65, 1, -1, 0.65, -0.65, 0.3, 0]) {
    let bad = Math.abs(Math.abs(off) - 1.3) * 0.6;
    for (let d = 5; d <= REACH + 3; d += 3) {
      const [px, pz] = [x + Math.sin(yaw + off) * d, z + Math.cos(yaw + off) * d];
      if (!inside(A, px, pz, 2)) bad += 3;
      bad += Math.min(3, Math.abs(ground(px, pz) - y0) * 0.35);
    }
    // (And seen coming, from where its top will be.)
    const [ex, ez] = [x + Math.sin(yaw + off) * (REACH + 4.5), z + Math.cos(yaw + off) * (REACH + 4.5)];
    bad += 2 * Math.min(2, hidden(A.obstacles, ground, ex, ground(ex, ez) + 1.4, ez, x, y0 + 9, z));
    if (bad < least - 0.01) [least, best] = [bad, yaw + off];
  }
  return best;
}

/**
 * The Long Way Down (15 s). The foot of the glaive's knocked on the ground, and it rings. A stair comes up out of the
 * ground under them, and there's an echo of the caster on the first step of it, who strikes them up to the second, where
 * there's another; and so on up, quicker and quicker, the tower making itself under them as they go, ten courses of it. It
 * puts them down on the top, over the clouds, not a scratch on them they can't stand. They look over the edge. A very
 * long way down there's somebody drawing back a glaive. It goes through the foot of the tower, and the tower goes over like a
 * tree, and they go with it. The last stone rolls back to the caster's feet, and they put a boot on it, and it rings.
 */
function longwaydown() {
  const c = st.c;
  const t = st.t;
  c.color = ECHO;
  c.core = '#ffffff';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  if (c.mem[0] === undefined) {
    // (Stood clear of the foot of it.)
    const far = Math.max(8.6, Math.hypot(c.ax - c.px, c.az - c.pz));
    const back = inside(st.sim.arena, c.ax - sx * far, c.az - cz * far, 2) ? 0 : far - Math.hypot(c.ax - c.px, c.az - c.pz);
    c.mem.push(c.ax + sx * back, c.az + cz * back, far, 0);
    c.mem[3] = fallsTo(c.mem[0], c.mem[1], c.yaw);
    c.mem.push(ground(c.mem[0], c.mem[1]), ground(c.mem[0] - sx * far, c.mem[1] - cz * far));
    // (And which way round it the lens goes up, from where: whichever has least in front of it, low down.)
    let least = Infinity;
    for (const way of [1, -1])
      for (const off of [0.75, 0.2, 1.3]) {
        let bad = Math.abs(off - 0.75) * 0.3;
        for (let q = 0; q < 4; q++) {
          const a = c.yaw + Math.PI + way * (off - q * 0.45);
          const y = c.mem[4] + q * 2;
          bad += hidden(st.sim.arena.obstacles, ground, c.mem[0] + Math.sin(a) * 9.4, y + 1.3, c.mem[1] + Math.cos(a) * 9.4, c.mem[0], y + 1.5, c.mem[1]);
        }
        if (bad < least - 1e-6) [least, c.mem[6], c.mem[7]] = [bad, way, off];
      }
  }
  const [bx, bz, D, fall, gB, g0, way, from] = c.mem;
  const px = bx - sx * D;
  const pz = bz - cz * D;
  const nx = Math.sin(fall);
  const nz = Math.cos(fall);
  /** From the caster: ahead, and to their left. And from the tower's foot: the way it falls, and across that (away from them). */
  const X = (d: number, e = 0) => px + sx * d + cz * e;
  const Z = (d: number, e = 0) => pz + cz * d - sx * e;
  const far = nx * cz - nz * sx >= 0 ? -1 : 1;
  const U = (d: number, e = 0) => bx + nx * d + nz * e * far;
  const W = (d: number, e = 0) => bz + nz * d - nx * e * far;
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);

  const over = t < LW.look ? sm(seg(LW.first, LW.last)) : 1 - sm(seg(LW.cut, LW.lean + 0.4));
  dark(0.2 * over, '#20283c');
  slow(t < LW.down ? 0.03 : lerp(0.1, 0.9, seg(LW.down, LW.roll)));
  if (t < LW.end - 0.05) apart();
  blaze(0.5);
  stand(px, pz, c.yaw);
  pose(flow(t, BODY));
  if (on(0)) act('Idle', LW.end, true);

  // --- It rings.
  if (on(LW.knock)) {
    sound('bell', px, pz, 160, 1);
    sound('slam', px, pz, 120, 0.5);
    shake(0.3);
    punch(0.3);
    shock(X(0.5, -0.7), Z(0.5, -0.7), 9, 0.6, 0, ECHO, 'ring');
    light(X(0.5, -0.7), g0 + 0.6, Z(0.5, -0.7), 8, 14, 0.5, ECHO);
  }
  if (t > LW.knock && t < LW.first + 0.1) {
    // (Along the ground to them, a step at a time.)
    for (let i = 0; i < 6; i++) if (on(LW.knock + 0.1 + i * 0.1)) floor('shock', X((D * (i + 1)) / 6), Z((D * (i + 1)) / 6), 0.8, 0.5, { grow: 4.5 + i * 0.6, color: ECHO });
  }

  // --- The tower, and who's on it.
  if (t > LW.first) {
    const rolls = easeOut(seg(LW.roll, LW.foot));
    const tw = prop(0, 'stairtower', bx, gB, bz, 1);
    const [lx, lz] = [lerp(U(3.4, -1.5), X(0.6, 0.2), rolls), lerp(W(3.4, -1.5), Z(0.6, 0.2), rolls)];
    const hopped = Math.abs(Math.sin(rolls * 9)) * 0.5 * (1 - rolls);
    const rolled = Math.hypot(U(3.4, -1.5) - X(0.6, 0.2), W(3.4, -1.5) - Z(0.6, 0.2));
    Object.assign(tw, { h: t, nx, nz, tx: lx, ty: ground(lx, lz) + 0.18 + hopped, tz: lz, k: t < LW.roll ? 0 : 0.38, m: ((1 - rolls) * rolled) / 0.24, ny: Math.atan2(cz, -sx) + 0.35 * (1 - rolls) });
  }
  const high = highAt(t);
  /** The way round it the lens has gone by then, going up. */
  const round = (at: number) => c.yaw + Math.PI + way * (from - (at - LW.first) * 0.62);
  for (let i = 0; i < COURSES; i++) {
    const at = struckAt(i);
    if (t > at - 0.34 && t < at + 0.42) {
      // Each on the step below, a little to one side of the lens's way up; drawn back, and up through them.
      const a = round(at) + 0.62 * (i % 2 ? 1 : -1);
      const r = wall(i) + 0.55;
      const e = propTo(1 + (i % 3), 'stairecho', bx + Math.sin(a) * r, gB + COURSE * i, bz + Math.cos(a) * r, bx, 0, bz, 2.5, easeOut(seg(at - 0.34, at - 0.2)) * (1 - seg(at + 0.2, at + 0.42)), ECHO);
      e.h = easeOut(seg(at - 0.1, at + 0.05));
    }
    if (!on(at)) continue;
    const y = gB + COURSE * i;
    const a = round(at) + 0.62 * (i % 2 ? 1 : -1);
    const k = i / (COURSES - 1);
    // (The sweep of it, up from under.)
    card({ tile: 'crescent', x: bx + Math.sin(a) * 1.4, y: y + 1.7, z: bz + Math.cos(a) * 1.4, size: 5.4, stretch: 1.6, grow: 1.25, life: 0.24, rot: i % 2 ? 1.1 : -1.1, color: i % 2 ? BLUE : ECHO, hot: 0.9 });
    card({ tile: 'light', x: bx, y: y + 1.4, z: bz, size: 5, grow: 1.4, life: 0.24, color: ECHO, hot: 0.8 });
    for (let q = 0; q < 5; q++) {
      const b = (q / 5) * TAU + i;
      card({ tile: 'smoke', smoke: true, x: bx + Math.sin(b) * 2.8, y: y + 0.3, z: bz + Math.cos(b) * 2.8, size: 1.8, grow: 2.2, life: 0.75, color: DUST, alpha: 0.6, vx: Math.sin(b) * 2.6, vz: Math.cos(b) * 2.6, vy: 0.8 });
    }
    sparks(bx, y + 1.2, bz, 10, 8, { life: 0.5, size: 0.26, color: '#ffffff', fadeTo: ECHO, gravity: 8, drag: 1.5 });
    if (!i) heave(bx, bz, 4, 7, DUST);
    light(bx, y + 2, bz, 7, 18, 0.2, ECHO);
    shake(0.3 + 0.35 * k);
    punch(0.2 + 0.3 * k);
    sound(i % 2 ? 'hit' : 'hit_2', bx, bz, 160, 0.7 + 0.3 * k);
    sound('swing', bx, bz, 160, 0.6);
    sound('shimmer', bx, bz, 160, 0.25 + 0.6 * k);
    if (!(i % 3)) sound('block', bx, bz, 160, 0.6);
    each((v) => {
      chip(v, 0.032);
      hitFx(v.x, y + 1.2, v.z, 1.5, ECHO);
    });
  }
  if (on(LW.top)) {
    sound('slam', bx, bz, 160, 0.6);
    shake(0.3);
    shock(bx, bz, 1, 0.1);
  }
  // Cloud, round the upper half of it, and standing off a way.
  if (t > 3.4 && t < LW.cut && tick(9)) {
    const n = Math.floor(t * 9);
    const a = rnd(n, 3) * TAU;
    const r = 13 + 9 * rnd(n, 4);
    card({ tile: 'smoke', smoke: true, x: bx + Math.sin(a) * r, y: gB + 12.5 + 3.4 * rnd(n, 5), z: bz + Math.cos(a) * r, size: 8 + 4 * rnd(n, 6), grow: 1.25, life: 2.6, color: '#eef3fa', alpha: 0.5, vx: Math.cos(a) * 0.8, vz: -Math.sin(a) * 0.8 });
  }

  // --- Drawn back; and through it.
  if (on(LW.wind + 0.1)) sound('charge', px, pz, 140, 0.8);
  if (t > LW.wind + 0.2 && t < LW.swing && tick(20)) {
    const n = Math.floor(t * 20);
    sparks(X(-0.6, -1.4), g0 + 1.4 + rnd(n, 8), Z(-0.6, -1.4), 3, 3, { life: 0.5, size: 0.2, color: '#ffffff', fadeTo: BLUE, gravity: -3, drag: 1 });
  }
  if (on(LW.swing)) {
    sound('swing_heavy', px, pz, 160, 1);
    lines(0.8);
  }
  if (t > LW.swing && t < LW.cut + 0.3) {
    const k = easeIn(seg(LW.swing, LW.cut));
    const a = c.yaw + lerp(-1.25, 1.1, k);
    const R = lerp(3, D + 3.4, k);
    ribbon(5, px, g0 + 1.3, pz, px + Math.sin(a) * R, gB + COURSE * 0.98, pz + Math.cos(a) * R, 2.1 * k, 2.6, 1 - seg(LW.cut + 0.06, LW.cut + 0.3), BLUE);
  }
  if (on(LW.cut)) {
    impact(0.13);
    shake(1.1);
    punch(0.9);
    sound('finisher', bx, bz, 170, 1);
    sound('clang_big', bx, bz, 170, 0.8);
    const w = 5.2;
    streak(bx - cz * w, gB + COURSE, bz + sx * w, bx + cz * w, gB + COURSE, bz - sx * w, 0.5, 0.75, '#ffffff');
    for (let q = 0; q < 8; q++) {
      const b = (q / 8) * TAU;
      sparks(bx + Math.sin(b) * 3, gB + COURSE, bz + Math.cos(b) * 3, 8, 8, { life: 0.7, size: 0.26, color: '#ffffff', fadeTo: BLUE, gravity: 12, drag: 0.8 });
      card({ tile: 'smoke', smoke: true, x: bx + Math.sin(b) * 3.2, y: gB + COURSE, z: bz + Math.cos(b) * 3.2, size: 1.8, grow: 2.4, life: 1, color: DUST, alpha: 0.6, vx: Math.sin(b) * 3, vz: Math.cos(b) * 3 });
    }
  }
  if (on(LW.cut + 0.18)) sound('rumble', bx, bz, 170, 1);
  if (on(LW.lean + 0.3)) sound('dive', bx, bz, 170, 0.9);
  if (t > LW.lean && t < LW.down) {
    shake(0.1 + 0.3 * seg(LW.lean, LW.down));
    if (tick(20)) {
      const n = Math.floor(t * 20);
      const b = rnd(n, 31) * TAU;
      card({ tile: 'debris', smoke: true, x: bx + Math.sin(b) * 3, y: gB + COURSE + 0.4, z: bz + Math.cos(b) * 3, size: 0.4 + 0.4 * rnd(n, 32), life: 0.8, vx: Math.sin(b) * 3, vz: Math.cos(b) * 3, vy: 1, spin: 6, color: '#cdbf9f' });
    }
  }

  // --- Down it comes, a course at a time, and the top of it last.
  spine(t, u, h);
  for (let i = 1; i < COURSES; i++) {
    if (!on(landAt(i))) continue;
    const d = u[i] + COURSE * 0.5;
    const [x, z] = [U(d), W(d)];
    const k = i / (COURSES - 1);
    const end = i === COURSES - 1;
    if (end) {
      felt(1.4);
      flash(0.5);
      crater(U(d + 1.2), W(d + 1.2), 4.4);
      sound('finisher', x, z, 180, 1);
      sound('explosion', x, z, 180, 1);
      light(x, gB + 3, z, 16, 40, 0.7, ECHO);
      shock(x, z, 26, 0.9, 0, ECHO, 'shock');
      shock(x, z, 18, 0.7, 0.08, '#ffffff', 'puffRing');
      heave(x, z, 9, 12, DUST);
      for (let q = 0; q < 10; q++) {
        const b = (q / 10) * TAU;
        sparks(x + Math.sin(b) * 2, gB + 1, z + Math.cos(b) * 2, 8, 15, { life: 1.1, size: 0.36, color: '#ffffff', fadeTo: ECHO, gravity: 13, drag: 0.7 });
      }
    } else if (i % 2) crater(x, z, 1.7 + 0.7 * k);
    crush(x, z, 3.6);
    heave(x, z, 4 + 2.4 * k, 5, DUST);
    shock(x, z, 9 + 5 * k, 0.55, 0, i % 2 ? '#ffffff' : ECHO, 'puffRing');
    shake(0.6 + 0.8 * k);
    punch(0.3 + 0.4 * k);
    sound(i % 2 ? 'slam' : 'boom', x, z, 180, 0.7 + 0.3 * k);
  }

  // --- The last stone. Then they go out, one by one: the furthest first.
  if (on(LW.roll)) sound('rumble', px, pz, 120, 0.4);
  for (let i = 0; i < 4; i++) if (on(LW.roll + 0.2 + 0.24 * i)) sound('block', px, pz, 120, 0.4 - 0.07 * i);
  if (on(LW.foot + 0.24)) {
    sound('block', px, pz, 120, 0.5);
    shake(0.15);
    sound('bell', px, pz, 160, 0.9);
    shock(X(0.6, 0.2), Z(0.6, 0.2), 5, 0.6, 0, ECHO, 'ring');
    light(X(0.6, 0.2), g0 + 0.8, Z(0.6, 0.2), 6, 10, 0.5, ECHO);
  }
  for (let i = 0; i < COURSES; i++) {
    const at = goneAt(i);
    const d = i ? lerp(3, REACH, i / (COURSES - 1)) : 0;
    const [x, z] = [U(d, -0.6), W(d, -0.6)];
    // (Three of them stood about on it, looking pleased.)
    const n = i === 2 ? 1 : i === 5 ? 2 : i === 8 ? 3 : 0;
    if (n && t > LW.down + 0.9) {
      const gy = ground(x, z);
      const e = propTo(n, 'stairecho', x, gy + 0.55, z, px, 0, pz, 2.5, sm(seg(LW.down + 0.9 + 0.15 * n, LW.down + 1.5 + 0.15 * n)) * (1 - sm(seg(at + 0.05, at + 0.45))), ECHO);
      e.h = 3;
    }
    if (!on(at)) continue;
    for (let q = 0; q < 6; q++) {
      const [qx, qz] = [x + (rnd(q, i) - 0.5) * 4, z + (rnd(q, i + 40) - 0.5) * 4];
      sparks(qx, ground(qx, qz) + 0.4, qz, 5, 1.6, { life: 1.1, size: 0.26, color: '#ffffff', fadeTo: ECHO, gravity: -3, drag: 1 });
    }
    sound('shimmer', x, z, 160, 0.5 - 0.03 * i);
  }

  // --- Those caught.
  each((v: CutVictim, i) => {
    const many = c.victims.length;
    const s = v.u.def.scale;
    const a0 = i * 2.4;
    // (Drawn in to the middle of it, as they're first struck.)
    const ring = i ? 0.75 + 0.75 * Math.sqrt(i / Math.max(1, many - 1)) : 0.1;
    if (t < LW.first) {
      seize(v, v.hx, v.hy, v.hz);
      if (!v.big) v.stance = t > LW.knock + 0.25 ? flow(t, [[LW.knock + 0.25, WARY], [LW.first, { ...WARY, nod: 0.6 }]]) : null;
      return;
    }
    const last = COURSES - 1;
    if (t < landAt(last)) {
      const inTo = sm(seg(LW.first, LW.first + 0.4));
      if (t < LW.lean) {
        // Going up; and then on the top, at the edge of it, on the side the caster is.
        const edge = sm(seg(LW.top + 0.15 + 0.12 * (i % 4), LW.look + 0.3 + 0.12 * (i % 4)));
        const a = lerp(a0, c.yaw + Math.PI + (many > 1 ? ((i / (many - 1)) * 2 - 1) * 0.95 : 0.12), edge);
        const r = lerp(ring, wall(last) - 0.45 - 0.7 * (i % 2 && many > 4 ? 1 : 0), edge);
        const [tx, tz] = [bx + Math.sin(a) * r, bz + Math.cos(a) * r];
        const jig = t < LW.top ? 0.35 * Math.sin(i * 2 + t * 3) : 0;
        seize(v, lerp(v.hx, tx, inTo), gB + Math.max(0, high + jig * inTo), lerp(v.hz, tz, inTo));
        if (t < LW.top) {
          v.stance = { ...FLAIL, ...flow(t, [[LW.first, WARY], [LW.first + 0.12, HUNG]]) };
          v.roll = 0.5 * Math.sin(t * 4.6 + i * 1.9) * inTo;
          v.u.yaw = a0 + t * (i % 2 ? 1.7 : -1.4);
        } else {
          v.roll = 0;
          const off = c.yaw + Math.PI;
          v.u.yaw = off;
          const peer: Partial<Stance> = { ...FLAT, drop: 0.35, lean: 0.75, nod: 0.5 };
          v.stance = flow(t, [[LW.top, FLAT], [LW.look, WARY], [LW.look + 0.35 + 0.1 * (i % 3), peer], [LW.cut, peer], [LW.cut + 0.14, WARY], [LW.lean, CRANED]]);
        }
      } else {
        // Over, with it: holding on, and then not.
        const k = seg(LW.lean, landAt(last));
        const loose = easeIn(seg(LW.lean + 0.5, landAt(last)));
        const side = ((i % 3) - 1) * 1.1;
        const d = u[COURSES] + 1.2 * loose + 0.4;
        const y = Math.max(h[COURSES] + 1.7 * loose, 0.4);
        seize(v, U(d, side), gB + y, W(d, side));
        v.u.yaw = fall + Math.PI;
        v.roll = 1.1 * Math.sin(t * 5 + i) * loose;
        v.stance = flow(t, [[LW.lean, CRANED], [LW.lean + 0.5, WARY], [LW.lean + 0.8 + 0.1 * (i % 3), HUNG]]);
        if (k < 0.02 && !v.big) actOn(v, 'Idle', 0.2, true);
      }
      return;
    }
    if (on(landAt(last))) {
      v.stance = null;
      v.roll = 0;
      finish(v, 0.7);
      hitFx(v.x, v.y + 1.1 * s, v.z, 3, ECHO);
      // (Where they've come down is where they are now, the great with the rest.)
      const A = st.sim.arena;
      let d = REACH;
      while (d > 6 && !inside(A, U(d), W(d), 3)) d -= 1;
      [v.hx, v.hz] = [U(d, ((i % 3) - 1) * 1.4), W(d, ((i % 3) - 1) * 1.4)];
      v.hy = ground(v.hx, v.hz);
      fling(v, U(REACH - 3), W(REACH - 3), 5 + 3 * rnd(i, 75), 9 + 4 * rnd(i, 76), 0.1);
    }
    fell(v, landAt(last), 5);
  });

  // --- The lens.
  if (t < LW.knock + 0.18) {
    // The foot of the glaive.
    shot(0, sm(seg(0, LW.knock)), (k, s) => see(X(3 - 0.3 * k, s * (-2 + 0.4 * k)), g0 + 0.5, Z(3 - 0.3 * k, s * (-2 + 0.4 * k)), X(0.1, -0.25), g0 + 1.35, Z(0.1, -0.25), 2, -0.05));
    key(3.6, '#fff2dc', 8);
  } else if (t < struckAt(1) - 0.1) {
    // Over their shoulder, along the ground to them; and up they go.
    shot(1, sm(seg(LW.knock + 0.18, struckAt(1))), (k, s) => see(X(-3.4 + 0.9 * k, 2.1 * s), g0 + 1.5, Z(-3.4 + 0.9 * k, 2.1 * s), X(D, 0), lerp(g0, gB, 0.5) + 1.1 + highAt(t) * 0.45, Z(D, 0), 2, 0.02));
    key(2.6, '#fff2dc', 9);
  } else if (t < LW.last + 0.2) {
    // Up with them, round and round.
    const a = round(t);
    const up = gB + smoothUp(t);
    const r = lerp(9.6, 8.4, seg(LW.first, LW.last));
    camAt(bx + Math.sin(a) * r, up + 1.3, bz + Math.cos(a) * r, bx, up + 1.5, bz, 8, 0.05 * Math.sin(t * 1.3));
    key(8, '#fff2dc', 16);
  } else if (t < LW.look + 0.32) {
    // The top.
    const k = sm(seg(LW.last + 0.2, LW.look + 0.32));
    const a = round(LW.last + 0.2) - way * 0.4 * k;
    const r = lerp(8.4, 7.4, k);
    camAt(bx + Math.sin(a) * r, gB + TOP + lerp(-0.6, 2.4, k), bz + Math.cos(a) * r, bx, gB + TOP + 0.7, bz, 6, 0);
    key(8, '#fff2dc', 16);
  } else if (t < LW.wind + 0.08) {
    // And over the edge of it.
    const k = sm(seg(LW.look + 0.32, LW.wind));
    // (Past the shoulder of whoever's there: further round a big one.)
    let bulk = 0;
    for (const v of c.victims) bulk = Math.max(bulk, v.u.def.scale - 1);
    const e = (1.9 + 1.5 * bulk) * far;
    const h1 = gB + TOP + 2.7 + 0.3 * k + 0.9 * bulk;
    camAt(X(D - 1.9 - 0.7 * k, e), h1, Z(D - 1.9 - 0.7 * k, e), X(1.4, 0), g0, Z(1.4, 0), 4, 0.06 * far);
    key(5, '#fff2dc', 9);
  } else if (t < LW.cut + 0.02) {
    // Them, a very long way down.
    shot(2, easeOut(seg(LW.wind + 0.08, LW.swing)), (k, s) => see(X(3.3 - 0.5 * k, -2.3 * s), g0 + 0.7, Z(3.3 - 0.5 * k, -2.3 * s), px, g0 + 1.35, pz, 4, 0.05));
    key(3.8, '#e6f2ff', 8);
  } else if (t < LW.lean + 0.62) {
    // All of it, from behind them; and it starts to go.
    shot(3, sm(seg(LW.cut, LW.lean + 0.62)), (k, s) => see(X(-9.5 - 1.5 * k, -5.5 * far * s), g0 + 1.1, Z(-9.5 - 1.5 * k, -5.5 * far * s), U(1.5 + 3 * k), gB + 10.5, W(1.5 + 3 * k), 14, 0.03 * far * k));
    key(3, '#fff2dc', 16);
  } else if (t < LW.down - 0.05) {
    // From where it's going to land.
    shot(4, easeIn(seg(LW.lean + 0.62, LW.down)), (k, s) => see(U(REACH + 4.5, 4.4 * s), gB + 1.4, W(REACH + 4.5, 4.4 * s), U(lerp(9, REACH - 3, k)), gB + lerp(17, 5, k), W(lerp(9, REACH - 3, k)), 18, -0.07 * (1 - k), 1.2));
  } else if (t < landAt(COURSES - 1) + 0.1) {
    // Along it, as it lands.
    shot(5, seg(LW.down - 0.05, landAt(COURSES - 1)), (k, s) => see(U(lerp(2, REACH - 6, k), 12.5 * s), gB + 3.2, W(lerp(2, REACH - 6, k), 12.5 * s), U(lerp(6, REACH + 1, k)), gB + 1.6, W(lerp(6, REACH + 1, k)), 12, 0.03, 1.6));
  } else if (t < LW.roll) {
    // What's left of it (from the same side of it).
    c.mem[46] ??= c.mem[45];
    shot(6, easeOut(seg(landAt(COURSES - 1) + 0.1, LW.roll)), (k, s) => see(U(REACH - 7 - 7 * k, (12.5 + 3 * k) * s), gB + 3.6 + 4.6 * k, W(REACH - 7 - 7 * k, (12.5 + 3 * k) * s), U(REACH + 1 - 7 * k), gB + 1.4 - k, W(REACH + 1 - 7 * k), 10, 0.03 * (1 - k), 1.6));
  } else {
    // The stone, and whose feet it comes to, with the rest going out behind them.
    shot(7, sm(seg(LW.roll, LW.foot)), (k, s) => see(X(-2.2 + 0.5 * k, far * s * (5 - 0.8 * k)), g0 + 1.5, Z(-2.2 + 0.5 * k, far * s * (5 - 0.8 * k)), X(1.6 - 0.5 * k, 0), g0 + 1.05, Z(1.6 - 0.5 * k, 0), 0, 0));
    key(1.6, '#fff2dc', 8);
  }
}
/** Kicking, all the way up. */
const FLAIL: Partial<Stance> = { hang: 1 };
/** How high the lens is, going up: with them, but not with every hop. */
function smoothUp(t: number): number {
  let n = 0;
  for (let q = -4; q <= 4; q++) n += highAt(Math.min(t + q * 0.11, LW.last + 0.6));
  return n / 9;
}
defineMove('longwaydown', 'The Long Way Down', longwaydown, LW.end, 20, 8, 30);
setBlast('longwaydown', 16);
