/* The four rarest kinds of blood, when it's your own hand they come up in (Blood Draw, spells6.ts). The other four you
   throw in passing; for these the world stops. Each begins the same way, with the eight of them going round over your
   hand till there's one left; and then:
   A negative, Red Scythes: three of them, each as long as a house, make a wheel; and it's let go along the ground.
   AB positive, Takes From Anyone: a black tree comes up behind you, with its roots in everyone, and comes into leaf.
   B negative, Undertow: the sea comes in, and shuts over them; and you've got it between finger and thumb.
   AB negative, The Last Drop: one time in a hundred. It falls, and every other drop there is gets up and waits on you.
   See moves.ts for how a move reads. */
import { RED, splash } from './blood';
import { act, aside, actOn, apart, beats, blaze, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, fell, ground, impact, key, lerp, light, lines, march, mend, midY, on, pose, prop, propTo, punch, ribbon, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, vx, vz } from './cutaway';
import { defineMove, hitFx, pillar, setBlast, shock } from './moves';
import { draw, felt, heave } from './moves2';
import { HUNG, stage, WARY } from './moves8';
import { floor } from './spells';
import { type Beat, flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const DEEP = '#8a0f22';
const PALE = '#ffd0d4';
/** What it is when there's a whole sea of it. */
const SEA = '#b3142a';
const NIGHT = '#0e0e12';

/** When it's come up, and when whatever it is begins. */
export const READ = { up: 1.2, go: 1.6 };
/** The scripts, by the kind of blood each is for. */
export const BLOOD_CUT: Partial<Record<string, string>> = { 'A−': 'blood.scythes', 'AB+': 'blood.tree', 'B−': 'blood.undertow', 'AB−': 'blood.last' };

/** A hand held out, palm up; closed on it, and brought in; and down flat on the ground. */
const OFFERED: Partial<Stance> = { drop: 0.08, lean: 0.06, twist: 0.1, r: [-0.38, -0.8, 0.1], l: [0.08, -0.12, 0.78], lp: 1, rf: [-0.36, 0, -0.1], lf: [0.36, 0, 0.12], nod: 0.18 };
const CLOSED: Partial<Stance> = { drop: 0.14, lean: 0.02, twist: -0.15, r: [-0.4, -0.75, 0.15], l: [-0.02, 0.05, 0.5], rf: [-0.4, 0, -0.15], lf: [0.4, 0, 0.15], nod: 0.05 };
const PRESSED: Partial<Stance> = { drop: 0.72, lean: 0.8, r: [-0.45, -0.5, 0.2], l: [0.06, -0.85, 0.5], lp: 1, rf: [-0.5, 0, -0.45], lf: [0.45, 0, 0.35], nod: -0.5 };
const ARMS_OUT: Partial<Stance> = { drop: 0.16, lean: -0.12, r: [-0.95, 0.05, 0.1], l: [0.95, 0.05, 0.1], rp: 1, lp: 1, rf: [-0.42, 0, 0], lf: [0.42, 0, 0], nod: -0.2 };
const ARMS_UP: Partial<Stance> = { drop: 0.06, lean: -0.28, r: [-0.4, 0.88, 0.1], l: [0.4, 0.88, 0.1], rf: [-0.4, 0, -0.1], lf: [0.4, 0, 0.1], nod: -0.4 };
const THROWN: Partial<Stance> = { drop: 0.5, lean: 0.65, r: [-0.2, -0.05, 0.95], l: [0.2, -0.05, 0.95], rp: 1, lp: 1, rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.5], nod: -0.45 };
const EASY: Partial<Stance> = { drop: 0.04, r: [-0.34, -0.88, 0.1], l: [0.34, -0.88, 0.1], rf: [-0.32, 0, 0], lf: [0.32, 0, 0.05] };
/** Walking under it, the arms going with the stride. */
const WALKING: Partial<Stance> = { ...EASY, walk: 1, rs: 0.45, ls: 1, rt: [-0.08, -0.45, 0.9] };
const ONE_UP: Partial<Stance> = { drop: 0.05, lean: -0.15, r: [-0.38, -0.82, 0.08], l: [0.18, 0.95, 0.12], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.08], nod: -0.35 };
/** How far `x` is from `a` to `b` (0..1). */
const span = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const KNELT: Partial<Stance> = { drop: 0.62, lean: 0.7, r: [-0.4, -0.75, 0.45], l: [0.4, -0.7, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.35 };

/** Where on the line they stand for it, `least` or more from whoever it's for; and the reading of it, till there's one. */
function begin(least: number, line: Beat[]) {
  const s = stage();
  const { c, t, PX, PZ, eye, from } = s;
  c.color = RED;
  c.core = PALE;
  // (They're moved while the shot changes: never slid back with the lens on them.)
  const d = t < READ.go ? from : Math.min(from, -least);
  if (on(0)) act('Idle', c.dur, true);
  if (t < c.dur - 0.06) apart();
  // (Whoever stands close is out of the way of the opening: it's shot from in front.)
  if (t >= READ.go) showAll();
  else aside();
  pose(flow(t, [[0, EASY], [0.28, OFFERED], [READ.go - 0.05, OFFERED], ...line]));
  stand(PX(d), PZ(d), c.yaw);
  const p = st.p;
  const h = { x: PX(d + 0.85, 0.16), y: p.y + 1.22, z: PZ(d + 0.85, 0.16) };
  if (t < READ.go) {
    slow(0.03);
    dark(0.5 * sm(seg(0, 0.35)), NIGHT);
    // (There's one left: and there's no colour in anything else.)
    drain(seg(READ.up - 0.04, READ.up + 0.2));
    if (on(0.05)) {
      sound('charge', p.x, p.z, 60, 0.8);
      sparks(h.x, h.y, h.z, 12, 3, { life: 0.5, size: 0.16, color: RED, fadeTo: DEEP, gravity: 9, drag: 1 });
    }
    // (Fast, and slower, and slower: and seven of them go out.)
    const q = seg(0.1, READ.up);
    const spin = 17 * (1 - (1 - q) ** 2.4);
    const up = seg(READ.up - 0.1, READ.up + 0.08);
    const wide = 0.5 * easeOut(seg(0.05, 0.3));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + spin;
      const mine = i === 0;
      const near = 0.5 + 0.5 * Math.cos(a - spin);
      const r = wide * (mine ? 1 - easeOut(up) : 1);
      prop(i, 'bloodball', h.x + Math.sin(a) * r, h.y + 0.05 * Math.sin(t * 5 + i) - (mine ? 0 : 1.6 * easeIn(up)), h.z + Math.cos(a) * r, (mine ? 0.075 + 0.03 * up : 0.07 * (1 - up)) * (0.8 + 0.2 * near), 1, RED).k = 0.1;
    }
    beats(0.12, READ.up, 15, (i) => sound('block', p.x, p.z, 50, 0.22 + 0.03 * i), 0.55);
    if (on(READ.up)) {
      sound('clang_big', p.x, p.z, 80, 0.9);
      sound('boom', p.x, p.z, 160, 0.9);
      flash(0.18);
      punch(0.5);
      shake(0.5);
      card({ tile: 'flare', x: h.x, y: h.y, z: h.z, size: 1.2, grow: 1.5, life: 0.25, hot: 0.6, color: RED });
      card({ tile: 'ring', x: h.x, y: h.y, z: h.z, size: 0.8, grow: 5, life: 0.4, face: 'camera', color: RED, hot: 0.9 });
      sparks(h.x, h.y, h.z, 24, 5, { life: 0.6, size: 0.18, color: PALE, fadeTo: RED, gravity: 7, drag: 1 }, true);
    }
    light(h.x, h.y + 0.1, h.z, 1.6 + 2 * up, 5, 0.08, RED);
    const k = sm(seg(0, READ.up));
    const o = eye(d + lerp(3.6, 2.5, k), lerp(2.3, 1.25, k), p.y - s.g0 + lerp(1.9, 1.75, k), 0.5);
    camAt(o.x, o.y, o.z, lerp(p.x, h.x, 0.5), p.y + 1.5, lerp(p.z, h.z, 0.5), -6, lerp(0.05, 0, k));
    key(5, '#ffffff', 9);
  }
  return { ...s, d, p, h };
}
/** A drop of it falling out of the sky, here and there for a while after. */
function rain(x: number, z: number, r: number, salt: number) {
  for (let i = 0; i < 2; i++) {
    const a = rnd(salt, i) * TAU;
    const far = r * Math.sqrt(rnd(salt, i + 7));
    const [qx, qz] = [x + Math.sin(a) * far, z + Math.cos(a) * far];
    const y = ground(qx, qz);
    card({ tile: 'light', x: qx, y: y + 11, z: qz, size: 1.1, stretch: 0.07, life: 0.45, vy: -24, color: RED, hot: 0.5, even: true });
    card({ tile: 'ring', x: qx, y: y + 0.1, z: qz, size: 0.3, grow: 4, life: 0.4, delay: 0.42, face: 'ground', color: RED, hot: 0.4 });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// A negative: Red Scythes.

const RS = { grown: 2.35, spin: 2.5, lift: 4.15, edge: 4.95, hit: 5.5, gone: 6.9, end: 8.2 };

function scythes() {
  const { c, t, PX, PZ, g0, eye, d, p, h, tick, n } = begin(6.5, [[READ.go + 0.12, CLOSED], [RS.grown - 0.15, CLOSED], [RS.grown, ARMS_OUT], [RS.lift, ARMS_OUT], [RS.edge - 0.15, ARMS_UP], [RS.edge, ARMS_UP], [RS.edge + 0.14, THROWN], [RS.gone - 0.5, THROWN], [RS.gone + 0.1, EASY], [RS.end, EASY]]);
  const R = 9.5;
  const flatR = lerp(-d + 1.6, R, 0.25);
  // ---- The wheel: how far it's turned, how it lies (0 flat, 1 on edge), and where its middle is.
  const turnAt = (q: number) => (q < RS.spin ? 0 : q < RS.lift ? 5 * (q - RS.spin) + 4.5 * (q - RS.spin) ** 2 : 8.25 + 12.25 + 20 * (q - RS.lift));
  const th = -turnAt(t);
  const tip = (Math.PI / 2) * sm(seg(RS.lift, RS.edge - 0.1));
  const roll = seg(RS.edge, RS.gone);
  const wd = d + (t < RS.edge ? 0 : 58 * (0.35 * roll + 0.65 * roll * roll) - 3 * Math.sin(Math.min(1, roll * 6) * Math.PI) * (roll < 1 / 6 ? 1 : 0));
  const size = lerp(flatR, R, sm(seg(RS.lift, RS.edge)));
  const mid = { x: PX(wd), y: Math.max(ground(PX(wd), PZ(wd)), g0 - 3) + lerp(1.25, size * 0.86, sm(seg(RS.lift, RS.edge - 0.15))), z: PZ(wd) };
  const F = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) };
  const V = { x: F.z * Math.cos(tip), y: Math.sin(tip), z: -F.x * Math.cos(tip) };
  const at = (a: number) => ({ x: Math.cos(a) * F.x + Math.sin(a) * V.x, y: Math.sin(a) * V.y, z: Math.cos(a) * F.z + Math.sin(a) * V.z });
  const N = { x: -F.z * V.y, y: F.z * V.x - F.x * V.z, z: F.x * V.y };

  if (t >= READ.go) {
    slow(t < RS.hit ? 0.03 : lerp(0.25, 0.8, seg(RS.hit + 0.3, RS.gone)));
    dark(0.5 * (1 - sm(seg(RS.gone - 0.2, RS.end - 0.2))), NIGHT);
    drain(1 - sm(seg(RS.gone - 0.4, RS.end - 0.3)));
    blaze(1 - seg(RS.gone, RS.end));
    const grow = easeOut(seg(READ.go + 0.2, RS.grown));
    const fade = 1 - seg(RS.gone - 0.25, RS.gone);
    const quick = seg(RS.spin, RS.lift);
    for (let i = 0; i < 3 && fade > 0; i++) {
      const a = th + (i * TAU) / 3 + 0.5;
      const e = at(a);
      // (Out of the hand first, all three; and then out from the middle.)
      const L = size * grow;
      const s = propTo(i, 'sickle', mid.x + e.x * 0.12, mid.y + e.y * 0.12, mid.z + e.z * 0.12, mid.x + e.x * 4, mid.y + e.y * 4, mid.z + e.z * 4, Math.max(0.3, L), fade, RED);
      const w = at(a - Math.PI / 2);
      [s.nx, s.ny, s.nz] = [w.x, w.y, w.z];
      if (t < RS.spin) continue;
      for (const [slot, r, w2, col] of [[3, 0.93, 1.7, RED], [6, 0.7, 0.7, PALE]] as const) ribbon(slot + i, mid.x, mid.y, mid.z, mid.x + e.x * size * r, mid.y + e.y * size * r, mid.z + e.z * size * r, -(0.5 + 1.5 * quick), w2, 0.9 * fade * quick, col, N.x, N.y, N.z);
    }
    if (t < RS.grown) prop(9, 'bloodball', lerp(h.x, p.x, 0.5), p.y + 1.45, lerp(h.z, p.z, 0.5), 0.13 * (1 - seg(RS.grown - 0.2, RS.grown)), 1, PALE);
  }
  if (on(READ.go + 0.12)) {
    sound('cast_dark', p.x, p.z, 100, 1);
    sound('charge', p.x, p.z, 100, 1);
    splash(p.x, p.z, 2.4, 3);
  }
  if (on(RS.grown)) {
    sound('clang_big', p.x, p.z, 120, 1);
    sound('swing_heavy', p.x, p.z, 120, 1);
    punch(0.5);
    shake(0.7);
    for (let i = 0; i < 3; i++) shock(p.x, p.z, 12 + 8 * i, 0.5, 0.06 * i, i % 2 ? PALE : RED);
  }
  // ---- Round, and round, and everyone goes with it.
  const sweeps = Math.floor(turnAt(t) / (TAU / 3));
  if (t > RS.spin && t < RS.edge && sweeps !== Math.floor(turnAt(t - st.dt) / (TAU / 3))) {
    sound(sweeps % 2 ? 'swing' : 'swing_heavy', p.x, p.z, 100, 0.9);
    shake(0.3 + 0.25 * seg(RS.spin, RS.lift));
    if (t < RS.lift) each((v, i) => {
      if ((i + sweeps) % 2) return;
      chip(v, 0.045);
      hitFx(vx(v), midY(v), vz(v), 1.8, RED);
      sparks(vx(v), midY(v), vz(v), 8, 7, { life: 0.6, size: 0.3, color: RED, fadeTo: DEEP, gravity: 13, drag: 0.8 });
    });
  }
  if (t > RS.spin && t < RS.lift && tick(16)) {
    const a = rnd(n, 1) * TAU;
    heave(p.x + Math.sin(a) * size, p.z + Math.cos(a) * size, 1.2, 2);
  }
  if (on(RS.lift)) sound('cast_wind', p.x, p.z, 140, 1);
  if (on(RS.edge)) {
    sound('swing_heavy', p.x, p.z, 200, 1);
    sound('rumble', p.x, p.z, 200, 1);
    punch(0.6);
    lines(0.8);
  }
  // ---- And let go: it goes along the ground like a saw.
  if (t > RS.edge + 0.12 && t < RS.gone && tick(22)) {
    heave(PX(wd), PZ(wd), 3.6, 4);
    shake(0.7 * (1 - 0.5 * roll));
    for (const e of [-1, 1]) card({ tile: 'column', x: PX(wd, e * 0.8), y: ground(PX(wd), PZ(wd)) - 0.2, z: PZ(wd, e * 0.8), size: 2.6, tall: 7 + 4 * rnd(n, 5 + e), life: 0.55, face: 'stand', hot: 0.6, color: RED });
    crush(PX(wd), PZ(wd), 3.4);
  }
  if (on(RS.hit)) {
    impact(0.14);
    felt(0.9);
    flash(0.35);
    sound('finisher', c.ax, c.az, 200, 1);
    sound('explosion', c.ax, c.az, 200, 1);
    crater(c.ax, c.az, 5);
    for (let i = 0; i < 4; i++) shock(c.ax, c.az, 16 + 9 * i, 0.6, 0.05 * i, i % 2 ? PALE : RED);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) splash(PX(i * 3 - 4, e * (2.5 + i * 0.4)), PZ(i * 3 - 4, e * (2.5 + i * 0.4)), 3.4, 10);
    light(c.ax, g0 + 3, c.az, 16, 50, 0.6, RED);
    each((v, i) => {
      finish(v, 0.5);
      hitFx(vx(v), midY(v), vz(v), 3, PALE);
      const side = i % 2 ? 1 : -1;
      fling(v, PX(-4, -side * 4), PZ(-4, -side * 4), 9 + 5 * rnd(i, 30), 12 + 5 * rnd(i, 31));
    });
  }
  if (on(RS.gone - 0.2)) {
    const [x, z] = [PX(wd), PZ(wd)];
    sound('explosion', x, z, 240, 0.9);
    pillar(x, z, 6, 40, 1, RED);
    for (let i = 0; i < 6; i++) splash(x + 5 * Math.sin(i), z + 5 * Math.cos(i), 4, 12);
    shake(0.8);
  }
  if (t > RS.hit + 0.4 && t < RS.end - 0.4 && tick(20)) rain(c.ax, c.az, 16, n);

  // ---- Them.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    fell(v, RS.hit, 7);
    if (t >= RS.hit) return;
    // (Caught on the rim and carried round; and left in a heap, right in its way.)
    const got = sm(seg(RS.spin, RS.spin + 0.35));
    const a0 = Math.atan2(v.hx - p.x, v.hz - p.z);
    const go = 0.62 * turnAt(Math.min(t, RS.lift)) + (i * TAU) / Math.max(1, c.victims.length) * 0.6;
    const r = lerp(Math.hypot(v.hx - p.x, v.hz - p.z), size * 0.82, got);
    const a = a0 + go * got;
    const drop = sm(seg(RS.lift - 0.05, RS.edge - 0.25));
    const heap = { x: PX((i % 3) * 1.1 - 1, (((i * 5) % 7) - 3) * 0.8), z: PZ((i % 3) * 1.1 - 1, (((i * 5) % 7) - 3) * 0.8) };
    const x = lerp(p.x + Math.sin(a) * r, heap.x, drop);
    const z = lerp(p.z + Math.cos(a) * r, heap.z, drop);
    seize(v, x, ground(x, z) + got * (1 - easeIn(drop)) * (0.9 + 0.5 * Math.sin(t * 6 + i)) + 5 * Math.sin(drop * Math.PI), z);
    v.u.yaw = got > 0 && drop <= 0 ? a + Math.PI / 2 : Math.atan2(p.x - v.hx, p.z - v.hz);
    v.stance = flow(t, [[0, WARY], [RS.spin, WARY], [RS.spin + 0.2, HUNG], [RS.edge - 0.3, HUNG], [RS.edge - 0.15, KNELT], [RS.end, KNELT]]);
  });

  // ---- The shots.
  if (t < READ.go) return;
  if (t < RS.spin + 0.1) {
    const k = seg(READ.go, RS.spin + 0.1);
    const o = eye(d + lerp(5.5, 11, k), lerp(3.4, 7, k), lerp(2.4, 6.4, k), 0.6);
    camAt(o.x, o.y, o.z, p.x, p.y + 1.5, p.z, lerp(0, 14, k), lerp(0.1, 0, k));
    key(5, '#ffe0dc', 14);
  } else if (t < RS.lift) {
    // From straight over it: a red flower, turning.
    const k = sm(seg(RS.spin + 0.1, RS.lift));
    const o = eye(d - lerp(5.5, 3, k), lerp(4, -2, k), lerp(14, 18.5, k));
    camAt(o.x, o.y, o.z, p.x, p.y + 0.6, p.z, 10, lerp(-0.15, 0.25, k));
    key(2.6, '#ffe0dc', 28);
  } else if (t < RS.edge + 0.1) {
    // It gets up on its edge, over you.
    const k = sm(seg(RS.lift, RS.edge));
    const o = eye(d - lerp(12, 13.5, k), lerp(7.5, 8.5, k), lerp(4, 2.6, k), 0.7);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(2, 7, k), p.z, 22, lerp(0, -0.06, k));
    key(4, '#ffe0dc', 18);
  } else if (t < RS.hit + 0.06) {
    // From where they are: it's coming.
    const k = seg(RS.edge + 0.1, RS.hit);
    const o = eye(lerp(7, 8, k), lerp(8.5, 7, k), 1.5, 0.7);
    camAt(o.x, o.y, o.z, PX(lerp(-6, -1, k)), g0 + lerp(5.5, 4.6, k), PZ(lerp(-6, -1, k)), 18, lerp(0.02, 0.1, k));
    key(3, '#ffe0dc', 22);
  } else if (t < RS.gone + 0.15) {
    // And it's past, and going on.
    const k = easeOut(seg(RS.hit + 0.06, RS.gone + 0.15));
    const o = eye(lerp(-9, -14, k), lerp(-9, -11, k), lerp(5, 9, k), 1.5);
    camAt(o.x, o.y, o.z, PX(lerp(3, 16, k)), g0 + 4, PZ(lerp(3, 16, k)), 16, lerp(-0.08, 0, k));
    key(2.4, '#ffe0dc', 34);
  } else {
    const k = sm(seg(RS.gone + 0.15, RS.end));
    const o = eye(d + lerp(4.6, 4, k), lerp(-2.6, -1.8, k), p.y - g0 + 1.3, 0.5);
    camAt(o.x, o.y, o.z, p.x, p.y + 1.5, p.z, 2, 0);
    key(9, '#ffe6dc', 13);
  }
}
defineMove('blood.scythes', 'Blood Draw', scythes, RS.end, 18, 9, 22);
setBlast('blood.scythes', 16);

// ---------------------------------------------------------------------------------------------------------------------
// AB positive: Takes From Anyone.

const TA = { press: 2.0, run: 2.1, catch: 2.95, sprout: 3.25, grown: 4.7, drink: 5.0, full: 7.5, fall: 7.95, burst: 8.35, end: 10.4 };

function tree() {
  const { c, t, PX, PZ, g0, eye, d, p, h, tick, n } = begin(8, [[READ.go + 0.15, CLOSED], [TA.press - 0.1, { ...CLOSED, l: [0.05, 0.6, 0.5] }], [TA.press, PRESSED], [TA.catch, PRESSED], [TA.sprout + 0.6, EASY], [TA.drink, ARMS_OUT], [TA.full, ARMS_OUT], [TA.full + 0.35, { ...OFFERED, nod: -0.5, l: [0.1, 0.3, 0.7] }], [TA.fall, { ...OFFERED, l: [0.1, 0.3, 0.7], nod: -0.3 }], [TA.burst - 0.05, CLOSED], [TA.burst + 0.05, ARMS_OUT], [TA.end - 0.9, ARMS_OUT], [TA.end - 0.3, EASY], [TA.end, EASY]]);
  const foot = { x: PX(d + 0.8), z: PZ(d + 0.8) };
  const T = { x: PX(d - 5), z: PZ(d - 5) };
  const base = Math.min(ground(T.x, T.z), g0 + 4) - 0.3;
  const TALL = 23;
  const lay = (x: number, z: number) => ground(x, z) + 0.06;
  const grown = 0.04 + 0.96 * easeOut(seg(TA.sprout, TA.grown));
  const red = sm(seg(TA.drink, TA.full));
  const fade = 1 - sm(seg(TA.end - 1.3, TA.end - 0.25));
  const count = Math.max(1, Math.min(c.victims.length, 10));
  if (t >= READ.go) {
    slow(t < TA.burst ? 0.03 : lerp(0.25, 0.8, seg(TA.burst + 0.4, TA.end - 0.5)));
    dark(t < TA.burst ? 0.5 + 0.1 * red : 0.6 * (1 - sm(seg(TA.burst + 0.2, TA.end - 0.2))), NIGHT);
    drain(1 - sm(seg(TA.burst + 0.5, TA.end - 0.5)));
  }
  const DRAWS = 6;
  const pulse = t > TA.drink && t < TA.full ? Math.exp(-(((t - TA.drink) / (TA.full - TA.drink)) * DRAWS % 1) * 4) : 0;

  // ---- The tree, behind you.
  if (t >= TA.sprout) {
    const o = prop(0, 'oak', T.x, base, T.z, TALL * (1 + 0.025 * pulse), fade, RED);
    o.h = grown;
    o.k = red;
    o.m = t > TA.burst ? 1 * seg(TA.burst, TA.burst + 0.5) : 0;
    o.nx = t > TA.drink - 0.2 ? 1.1 * easeOut(seg(TA.drink - 0.2, TA.full)) : 0;
    o.ny = c.yaw + 0.8;
    o.nz = 1;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3;
      const R = 5.5 + 3 * rnd(i, 10);
      const [x, z] = [T.x + Math.sin(a) * R, T.z + Math.cos(a) * R];
      const r = propTo(1 + i, 'root', T.x + Math.sin(a) * 0.8, base + 1.5 * grown, T.z + Math.cos(a) * 0.8, x, lay(x, z) - 0.2, z, 0.95 * grown, fade, RED);
      r.h = easeOut(seg(TA.sprout + 0.1, TA.sprout + 0.9));
      r.k = 0.5;
      r.m = i + 3;
      r.nz = 1;
    }
  }
  // ---- A root for each of them, out from your hand; and what comes back along it.
  for (let i = 0; i < count; i++) {
    const v = c.victims[i];
    const [x, z] = v ? [vx(v), vz(v)] : [c.ax, c.az];
    if (t < TA.run || fade <= 0) break;
    const out = easeOut(seg(TA.run + 0.03 * i, TA.catch));
    const gone = 1 - seg(TA.burst, TA.burst + 0.4);
    if (gone <= 0) break;
    const r = propTo(8 + i, 'root', foot.x, lay(foot.x, foot.z) - 0.1, foot.z, x, lay(x, z), z, 0.27 * (1 + 0.4 * pulse), gone, RED);
    r.h = out;
    r.k = 0.3;
    r.m = i;
    r.nz = 1;
    if (v && t > TA.catch - 0.1) {
      const s = v.u.def.scale;
      const w = propTo(18 + i, 'root', x + 0.75 * s, lay(x, z) - 0.1, z + 0.3 * s, x - 0.35 * s, v.y + 1.15 * s, z - 0.2 * s, 0.2 * s, gone, RED);
      w.h = easeOut(seg(TA.catch - 0.1, TA.catch + 0.15));
      w.k = 0.5;
      w.m = i + 7;
      w.nz = 1;
    }
    // (Along the ground, where you can follow it: a bead for every beat of it.)
    if (t > TA.drink && t < TA.full + 0.3) {
      const q = (((t - TA.drink) / (TA.full - TA.drink)) * DRAWS + 0.06 * i) % 1;
      const [bx, bz] = [lerp(x, foot.x, q), lerp(z, foot.z, q)];
      prop(28 + i, 'orb', bx, lay(bx, bz) + 0.3 + 0.3 * Math.sin(q * Math.PI), bz, 0.15 + 0.1 * q, Math.min(1, q * 6), i % 2 ? RED : PALE);
    }
  }
  if (on(READ.go + 0.1)) sound('cast_dark', p.x, p.z, 80, 0.8);
  if (t > READ.go && t < TA.press) prop(38, 'bloodball', h.x, h.y - 0.25 * seg(READ.go, TA.press), h.z, 0.1, 1, RED);
  if (on(TA.press)) {
    sound('slam', p.x, p.z, 100, 1);
    shock(foot.x, foot.z, 9, 0.45, 0, RED);
    splash(foot.x, foot.z, 2.6, 4);
    heave(foot.x, foot.z, 2, 4);
    shake(0.8);
    punch(0.4);
  }
  if (on(TA.run)) sound('rumble', p.x, p.z, 140, 1);
  if (t > TA.run && t < TA.catch && tick(24)) {
    const q = easeOut(seg(TA.run, TA.catch));
    for (let i = 0; i < 2; i++) {
      const v = c.victims[(n + i * 3) % count];
      if (!v) break;
      const [x, z] = [lerp(foot.x, v.hx, q), lerp(foot.z, v.hz, q)];
      card({ tile: 'debris', x, y: ground(x, z) + 0.3, z, size: 0.7, life: 0.6, vy: 4, vx: (rnd(n, i) - 0.5) * 4, spin: 5, color: '#3a2028', body: 1, hot: 0 });
      sparks(x, ground(x, z) + 0.2, z, 4, 4, { life: 0.5, size: 0.25, color: RED, fadeTo: DEEP, gravity: 10 });
    }
    shake(0.35);
  }
  if (on(TA.catch)) {
    sound('hit_heavy', c.ax, c.az, 100, 1);
    shake(0.7);
    each((v) => {
      chip(v, 0.05);
      splash(vx(v), vz(v), 1.6, 3);
    });
  }
  if (on(TA.sprout)) {
    sound('explosion', T.x, T.z, 140, 0.9);
    sound('rumble', T.x, T.z, 160, 1);
    felt(0.6);
    heave(T.x, T.z, 6, 10);
    shock(T.x, T.z, 24, 0.7, 0, RED);
    crush(T.x, T.z, 5);
  }
  if (t > TA.sprout && t < TA.grown && tick(12)) shake(0.45 * (1 - seg(TA.sprout, TA.grown)) + 0.1);
  if (on(TA.grown - 0.5)) sound('cast_wind', T.x, T.z, 120, 0.9);
  // ---- It drinks; and with every beat there's more of it in leaf.
  beats(TA.drink, TA.full, DRAWS, (i) => {
    sound('drum', p.x, p.z, 120, 1);
    sound('cast_dark', c.ax, c.az, 80, 0.35);
    shake(0.3 + 0.05 * i);
    punch(0.18);
    floor('ring', T.x, T.z, 8, 0.6, { grow: 3, color: RED, hot: 0.6 });
    light(T.x, base + TALL * 0.5, T.z, 6 + 2 * i, 40, 0.4, RED);
    each((v) => {
      chip(v, 0.075);
      sparks(vx(v), midY(v), vz(v), 7, 4, { life: 0.6, size: 0.28, color: RED, fadeTo: DEEP, gravity: 9, drag: 1 });
      card({ tile: 'light', x: vx(v), y: midY(v), z: vz(v), size: 2.6, life: 0.3, hot: 0.7, color: RED });
    });
    mend(0.05);
  });
  if (t > TA.grown && t < TA.burst) {
    const f = prop(39, 'foliage', T.x, g0, T.z, 9, 0.9 * seg(TA.grown, TA.drink + 0.5), RED);
    f.h = 13;
    f.m = t * 0.4;
  }
  // ---- All of it in one drop: it hangs over your hand, and lets go.
  const bough = { x: PX(d + 0.75, 0.15), y: p.y + 7.2, z: PZ(d + 0.75, 0.15) };
  if (t > TA.full - 0.9 && t < TA.burst) {
    const k = easeOut(seg(TA.full - 0.9, TA.full + 0.2));
    const f = easeIn(seg(TA.fall, TA.burst - 0.05));
    prop(38, 'bloodball', bough.x, lerp(bough.y, p.y + 1.9, f), bough.z, 0.1 + 0.75 * k * (1 - 0.6 * f), 1, RED).k = 0.05;
    if (tick(20)) draw({ x: bough.x, y: lerp(bough.y, p.y + 1.9, f), z: bough.z }, 5, 4, n, RED, 0.25);
  }
  if (on(TA.full)) sound('shimmer', p.x, p.z, 100, 1);
  if (on(TA.fall)) sound('gather', p.x, p.z, 120, 1);
  if (on(TA.burst)) {
    sound('explosion', p.x, p.z, 200, 1);
    sound('finisher', c.ax, c.az, 200, 1);
    sound('cast_light', p.x, p.z, 120, 0.9);
    impact(0.14);
    felt(0.9);
    flash(0.5);
    pillar(p.x, p.z, 3.4, 44, 1.1, RED);
    for (let i = 0; i < 5; i++) shock(p.x, p.z, 16 + 10 * i, 0.75, 0.06 * i, i % 2 ? PALE : RED);
    sparks(p.x, p.y + 1.4, p.z, 70, 18, { life: 1.4, size: 0.4, color: PALE, fadeTo: RED, gravity: 5, drag: 0.8 }, true);
    light(p.x, p.y + 3, p.z, 18, 60, 0.8, RED);
    crater(c.ax, c.az, 4.5);
    crush(c.ax, c.az, 9);
    mend(0.45);
    each((v, i) => {
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 3, RED);
      splash(vx(v), vz(v), 2.6, 7);
      fling(v, p.x, p.z, 9 + 5 * rnd(i, 60), 8 + 4 * rnd(i, 61));
    });
  }
  // (Every leaf of it, over you and through them, and away.)
  if (t >= TA.burst && t < TA.end - 0.05) {
    const k = seg(TA.burst, TA.end);
    for (const [slot, r, col, w] of [[39, 9, RED, 1], [37, 6, '#ff7a86', -1.3]] as const) {
      const f = prop(slot, 'foliage', PX(lerp(d - 3, 2, easeOut(k))), lerp(base + 7, g0, easeOut(seg(TA.burst, TA.end - 0.6))), PZ(lerp(d - 3, 2, easeOut(k))), r + 9 * easeOut(k), 1 - seg(TA.end - 0.7, TA.end - 0.05), col);
      f.h = lerp(13, 7, easeOut(k));
      f.m = w * (4 * (1 - Math.exp(-(t - TA.burst) * 1.5)) + 0.3 * t);
    }
    if (tick(9)) card({ tile: 'light', x: p.x + (rnd(n, 1) - 0.5) * 2, y: p.y + 0.4, z: p.z + (rnd(n, 2) - 0.5) * 2, size: 0.8, life: 0.9, vy: 2.4, color: n % 2 ? RED : PALE, hot: 0.9 });
  }

  // ---- Them: by the ankles; to their knees; and there's not much left in them.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    fell(v, TA.burst, 2);
    if (t >= TA.burst) return;
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = Math.min(far, 6);
    seize(v, c.ax + ((v.hx - c.ax) / far) * r, g0, c.az + ((v.hz - c.az) / far) * r);
    v.u.yaw = Math.atan2(p.x - v.x, p.z - v.z);
    const shiver = t > TA.drink ? 0.06 * Math.sin(t * 34 + i * 2) : 0;
    v.stance = { ...REST, ...flow(t, [[0, WARY], [TA.run + 0.25, { ...WARY, lean: 0.4, nod: 0.6 }], [TA.catch, { ...WARY, lean: -0.2, r: [-0.7, 0.4, 0.3], l: [0.7, 0.5, 0.2] }], [TA.sprout + 0.9, { ...WARY, nod: -0.7 }], [TA.drink + 0.1, { ...WARY, nod: -0.5 }], [TA.drink + 0.7, KNELT], [TA.end, { ...KNELT, lean: 1, nod: 0.6 }]]) };
    v.stance.tip = shiver;
  });

  // ---- The shots.
  if (t < READ.go) return;
  if (t < TA.run + 0.05) {
    const k = seg(READ.go, TA.run);
    const o = eye(d + lerp(3.4, 4.2, k), lerp(1.8, 2.8, k), lerp(1.5, 0.7, k), 0.45);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(1.5, 0.8, k), p.z, 2, 0.05);
    key(5, '#ffdcdc', 10);
  } else if (t < TA.catch + 0.14) {
    // Along the ground with them.
    const k = easeOut(seg(TA.run, TA.catch));
    const o = eye(lerp(d - 1, d + 2.6, k), 2.6, 1.5, 0.8);
    camAt(o.x, o.y, o.z, PX(lerp(d + 5, 0.5, k)), g0 + 0.8, PZ(lerp(d + 5, 0.5, k)), 14, -0.08);
    key(3, '#ffdcdc', 16);
  } else if (t < TA.drink - 0.1) {
    // From among them: you, and what's coming up behind you.
    const k = sm(seg(TA.catch + 0.14, TA.drink - 0.1));
    const o = eye(lerp(1, 4.5, k), lerp(6.5, 7.5, k), lerp(2, 3, k), 0.9);
    camAt(o.x, o.y, o.z, PX(d - 2), g0 + lerp(2.5, 9.4, k), PZ(d - 2), lerp(12, 26, k), lerp(0.05, 0, k));
    key(4, '#ffdcdc', 18);
  } else if (t < lerp(TA.drink, TA.full, 0.52)) {
    // Them, and it going out of them.
    const k = seg(TA.drink - 0.1, lerp(TA.drink, TA.full, 0.52));
    const a = lerp(0.9, 1.35, k);
    const o = eye(Math.cos(a) * -8.5, Math.sin(a) * -8.5, lerp(2.6, 2.1, k), 1);
    camAt(o.x, o.y, o.z, PX(-1), g0 + 1, PZ(-1), 12, lerp(-0.04, 0.03, k));
    key(3, '#ffdcdc', 18);
  } else if (t < TA.full - 0.05) {
    // All of it, red to the top.
    const k = sm(seg(lerp(TA.drink, TA.full, 0.52), TA.full));
    const o = eye(lerp(4, 7, k), lerp(-10, -13, k), lerp(3, 4.4, k), 1.5);
    camAt(o.x, o.y, o.z, PX(d * 0.75), g0 + 8.5, PZ(d * 0.75), 22, lerp(0.05, 0, k));
    key(2.6, '#ffdcdc', 34);
  } else if (t < TA.burst) {
    // The one drop, and your hand under it.
    const k = sm(seg(TA.full - 0.05, TA.burst - 0.1));
    const o = eye(d + lerp(4.4, 3.4, k), lerp(2.6, 1.9, k), p.y - g0 + lerp(1, 1.3, k), 0.5);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(4.6, 1.8, easeIn(k)), p.z, lerp(18, 4, k), 0.04);
    key(5, '#ffdcdc', 11);
  } else if (t < TA.burst + 1.05) {
    const k = easeOut(seg(TA.burst, TA.burst + 1.05));
    const o = eye(lerp(9, 14, k), lerp(9, 13, k), lerp(4, 8, k), 1.5);
    camAt(o.x, o.y, o.z, PX(d * 0.6), g0 + 5, PZ(d * 0.6), 22, lerp(-0.08, 0, k));
    key(2.6, '#ffdcdc', 34);
  } else {
    const k = sm(seg(TA.burst + 1.05, TA.end));
    const o = eye(d + lerp(5.4, 4.2, k), lerp(-3, -2.2, k), p.y - g0 + 1.2, 0.5);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(2.4, 1.6, k), p.z, 8, 0);
    key(9, '#ffe6dc', 13);
  }
}
defineMove('blood.tree', 'Blood Draw', tree, TA.end, 18, 10, 26);
setBlast('blood.tree', 20);

// ---------------------------------------------------------------------------------------------------------------------
// B negative: Undertow.

const UT = { pour: 1.95, wide: 2.7, still: 4.7, shut: 5.75, grip: 6.4, bead: 7.7, drop: 8.45, up: 8.95, end: 11.3 };

function undertow() {
  const APART: Partial<Stance> = { ...ARMS_OUT, r: [-0.75, 0.25, 0.55], l: [0.75, 0.25, 0.55] };
  const PINCH: Partial<Stance> = { drop: 0.05, lean: -0.02, twist: 0.1, r: [-0.4, -0.8, 0.1], l: [0.06, 0.12, 0.76], rf: [-0.36, 0, -0.1], lf: [0.36, 0, 0.12], nod: 0 };
  const near = (k: number): Partial<Stance> => ({ ...ARMS_OUT, drop: 0.2, r: [-lerp(0.75, 0.14, k), 0.15, 0.7], l: [lerp(0.75, 0.14, k), 0.15, 0.7], nod: -0.15 });
  const G = [UT.grip, UT.grip + 0.38, UT.grip + 0.76];
  const { c, t, PX, PZ, g0, eye, d, p, h, tick, n } = begin(11, [[READ.go + 0.25, { ...OFFERED, lp: 0, l: [0.12, 0, 0.85] }], [UT.pour, { ...OFFERED, l: [0.12, -0.2, 0.85] }], [UT.wide, EASY], [UT.still - 0.1, EASY], [UT.shut - 0.2, ARMS_UP], [UT.shut + 0.1, APART], [G[0] - 0.05, APART], [G[0] + 0.1, near(0.45)], [G[1] - 0.03, near(0.4)], [G[1] + 0.1, near(0.75)], [G[2] - 0.03, near(0.7)], [G[2] + 0.1, near(1)], [UT.bead - 0.15, PINCH], [UT.drop - 0.12, PINCH], [UT.drop, { ...THROWN, drop: 0.2, lean: 0.25, r: [-0.4, -0.8, 0.1] }], [UT.up + 0.8, { ...EASY, nod: -0.2 }], [UT.end, EASY]]);
  const R = 24;
  const spinning = t > UT.wide && t < UT.still;
  const whirl = seg(UT.wide, UT.still - 0.35);
  // ---- How big the ball of it is, and where: over them; and less each time you close your hands; and in them.
  const FULL = 10.5;
  const held = { x: PX(d + 0.86, 0.2), y: p.y + 1.41, z: PZ(d + 0.86, 0.2) };
  const squeeze = [6.6, 3.6, 1.3].reduce((r, to, i) => lerp(r, to, easeOut(seg(G[i], G[i] + 0.2))), FULL);
  const come = sm(seg(G[2] + 0.12, UT.bead));
  const size = lerp(squeeze, 0.085, come);
  const lift = sm(seg(UT.shut, G[0]));
  const ball = { x: lerp(c.ax, held.x, come), y: lerp(g0 + FULL - 0.4 + 2.5 * lift, held.y, come), z: lerp(c.az, held.z, come) };
  if (t >= READ.go) {
    slow(t < UT.up ? 0.03 : lerp(0.12, 0.8, seg(UT.up + 0.7, UT.end - 0.5)));
    dark(t < UT.up ? 0.52 : 0.52 * (1 - sm(seg(UT.up + 0.6, UT.end - 0.3))), NIGHT);
    drain(1 - sm(seg(UT.up + 1.1, UT.end - 0.5)));
    // ---- The sea.
    const back = t >= UT.up;
    const wide = back ? 23 * easeOut(seg(UT.up + 0.05, UT.up + 0.8)) * (1 - sm(seg(UT.up + 1.4, UT.end - 0.2))) : R * easeOut(seg(UT.pour, UT.wide + 0.2)) * (1 - easeIn(seg(UT.still + 0.25, UT.shut + 0.05)));
    if (wide > 0.3) Object.assign(prop(0, 'pool', c.ax, g0, c.az, wide, 1, SEA), { h: spinning ? -(0.5 + 1.1 * whirl) : -0.25, k: 1 });
  }
  // The drop off your hand, and in.
  if (t > READ.go && t < UT.pour) {
    const f = easeIn(seg(READ.go + 0.15, UT.pour));
    prop(2, 'bloodball', h.x, lerp(h.y, ground(h.x, h.z) + 0.1, f), h.z, 0.1, 1, RED).k = 0.12;
  }
  if (on(UT.pour)) {
    sound('cast_ice', p.x, p.z, 100, 0.9);
    sound('rumble', p.x, p.z, 160, 1);
    splash(h.x, h.z, 2.2, 4);
    for (let i = 0; i < 4; i++) shock(c.ax, c.az, 20 + 9 * i, 0.9, 0.12 * i, i % 2 ? PALE : RED);
    shake(0.6);
  }
  // ---- Round.
  if (on(UT.wide)) sound('cast_wind', c.ax, c.az, 160, 1);
  if (spinning) {
    if (tick(30)) {
      const a = n * 2.4;
      const far = lerp(18, 7, rnd(n));
      const [x, z] = [c.ax + Math.sin(a) * far, c.az + Math.cos(a) * far];
      sparks(x, ground(x, z) + 0.7, z, 4, 5, { life: 0.5, size: 0.3, color: RED, fadeTo: DEEP, gravity: 10, drag: 1 });
      shake(0.15 + 0.2 * whirl);
    }
    beats(UT.wide + 0.3, UT.still - 0.2, 6, (i) => {
      sound(i % 2 ? 'swing' : 'swing_heavy', c.ax, c.az, 120, 0.7);
      each((v) => {
        chip(v, 0.03);
        splash(vx(v), vz(v), 1.2, 2);
      });
    });
    for (let i = 0; i < 4; i++) {
      const a = -t * (3 + 5 * whirl) + (i * TAU) / 4;
      const r = lerp(17, 6, whirl) - i * 0.8;
      ribbon(3 + i, c.ax, g0 + 0.9, c.az, c.ax + Math.sin(a) * r, g0 + 0.9, c.az + Math.cos(a) * r, 1.7, 1, 0.6 * seg(UT.wide, UT.wide + 0.4) * (1 - seg(UT.still - 0.3, UT.still)), i % 2 ? PALE : RED, 0, 1, 0);
    }
  }
  // ---- All of it gets up, the whole way round them, and shuts over their heads.
  if (on(UT.still - 0.05)) {
    sound('rumble', c.ax, c.az, 220, 1);
    sound('dive', c.ax, c.az, 200, 1);
    for (let i = 0; i < 12; i++) splash(c.ax + Math.sin(i * 0.5236) * 13, c.az + Math.cos(i * 0.5236) * 13, 2.6, 7);
  }
  if (t > UT.still - 0.05 && t < UT.shut) {
    const k = seg(UT.still - 0.05, UT.shut);
    const shut = sm(span(0.42, 1, k));
    const w = prop(1, 'splashcrown', c.ax, g0 - 0.4, c.az, lerp(13.5, FULL, sm(k)), 1, RED);
    w.h = 17 * easeOut(Math.min(1, k * 1.7));
    w.k = 0.85 * sm(span(0.05, 0.4, k)) * (1 - shut);
    w.m = shut;
    shake(0.2 + 0.35 * k);
  }
  if (on(UT.shut)) {
    sound('slam', c.ax, c.az, 200, 1);
    sound('boom', c.ax, c.az, 200, 0.9);
    flash(0.15);
    punch(0.4);
    shake(0.8);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 16 + 9 * i, 0.6, 0.06 * i, i % 2 ? PALE : RED);
  }
  const big = span(0.13, 1.3, size);
  if (t >= UT.shut && t < UT.drop) {
    const jolt = G.reduce((k, T) => k + (t > T ? Math.exp(-(t - T) * 8) : 0), 0);
    const b = prop(1, 'bloodball', ball.x, ball.y + 0.15 * big * Math.sin(t * 3), ball.z, size, 1, RED);
    b.k = (0.025 + 0.06 * Math.min(1, jolt)) * (0.4 + 0.6 * big);
    b.m = big;
    if (tick(18) && size > 3) {
      const a = n * 2.4;
      sparks(ball.x + Math.sin(a) * size * 0.7, ball.y - size * 0.75, ball.z + Math.cos(a) * size * 0.7, 3, 1.5, { life: 0.9, size: 0.32, color: RED, fadeTo: DEEP, gravity: 14, drag: 0.4 });
    }
  }
  G.forEach((T, i) => {
    if (!on(T)) return;
    sound('drum', c.ax, c.az, 200, 1);
    sound('hit_heavy', c.ax, c.az, 200, 0.7 + 0.1 * i);
    shake(0.7 + 0.15 * i);
    punch(0.35 + 0.1 * i);
    card({ tile: 'ring', x: ball.x, y: ball.y, z: ball.z, size: 12 - 3 * i, grow: 2.4, life: 0.45, face: 'camera', color: RED, hot: 0.4 });
    sparks(ball.x, ball.y, ball.z, 34, 15 - 3 * i, { life: 0.9, size: 0.42, color: RED, fadeTo: DEEP, gravity: 12, drag: 0.9 }, true);
    each((v) => chip(v, 0.07));
  });
  if (on(G[2] + 0.15)) sound('gather', p.x, p.z, 120, 1);
  if (on(UT.bead)) {
    sound('shimmer', p.x, p.z, 80, 1);
    card({ tile: 'cross', x: held.x, y: held.y, z: held.z, size: 1, grow: 1.6, life: 0.35, hot: 1, color: PALE });
  }
  // ---- A whole sea, the size of a marble. You throw it back.
  if (t >= UT.drop && t < UT.up) {
    const k = seg(UT.drop, UT.up);
    prop(1, 'bloodball', lerp(held.x, c.ax, k), lerp(held.y, g0 + 0.2, k * k) + 5 * k * (1 - k), lerp(held.z, c.az, k), 0.2, 1, RED);
    if (on(UT.drop)) sound('swing', p.x, p.z, 80, 0.8);
  }
  if (on(UT.up)) {
    sound('explosion', c.ax, c.az, 260, 1);
    sound('boom', c.ax, c.az, 260, 1);
    sound('finisher', c.ax, c.az, 260, 1);
    impact(0.12);
    felt(1.1);
    flash(0.4);
    crater(c.ax, c.az, 7);
    crush(c.ax, c.az, 14);
    for (let i = 0; i < 5; i++) shock(c.ax, c.az, 18 + 11 * i, 0.8, 0.06 * i, i % 2 ? PALE : RED);
    sparks(c.ax, g0 + 2, c.az, 90, 24, { life: 1.9, size: 0.5, color: RED, fadeTo: DEEP, gravity: 13, drag: 0.35 }, true);
    light(c.ax, g0 + 6, c.az, 18, 70, 0.8, RED);
    each((v, i) => {
      finish(v, 0.5);
      fling(v, c.ax + (rnd(i, 3) - 0.5), c.az + (rnd(i, 4) - 0.5), 9 + 5 * rnd(i, 60), 19 + 7 * rnd(i, 61));
    });
  }
  // (It goes up all round where it hit, the way milk does: only as high as a tower.)
  const CROWN = 1.75;
  if (t >= UT.up && t < UT.up + CROWN) {
    const k = seg(UT.up, UT.up + CROWN);
    const tall = easeOut(Math.min(1, k * 2.3)) * (1 - easeIn(span(0.45, 1, k)));
    const w = prop(1, 'splashcrown', c.ax, g0 - 0.6, c.az, lerp(3, 14, easeOut(k)), 1, RED);
    w.h = 21 * tall;
    w.k = sm(Math.min(1, k * 3.2));
    // (And the middle of it after that, straight up, with a drop on the end.)
    const j = Math.sin(Math.PI * span(0.3, 1, k));
    if (j > 0.02) {
      const s = prop(2, 'splashcrown', c.ax, g0 - 0.5, c.az, 1.5 * j, 1, RED);
      s.h = 19 * j;
      prop(3, 'bloodball', c.ax, g0 + 20 * j + 1.2, c.az, 1.7 * Math.min(1, j * 1.5), 1, RED).k = 0.08;
    }
  }
  if (t > UT.up + 0.5 && t < UT.end - 0.4 && tick(26)) rain(c.ax, c.az, 20, n);

  // ---- Them.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    fell(v, UT.up, 9);
    if (t >= UT.up) return;
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az);
    const turn = t > UT.still ? 1.9 * (t - UT.still) : 0;
    const a = Math.atan2(v.hx - c.ax, v.hz - c.az) + i * 0.4 * sm(whirl) - 13 * whirl * whirl - turn;
    const inside = sm(seg(UT.shut - 0.5, UT.shut + 0.3));
    const k = size / FULL;
    const r = lerp(lerp(Math.max(far, 2 + 6 * seg(UT.wide, UT.wide + 0.5)), Math.min(2.6, 0.9 + 0.35 * i), sm(whirl)), (v.big ? 0.8 : 3 + 2.6 * rnd(i, 21)) * k, inside);
    const mid = t < UT.shut ? { x: c.ax, y: g0 + FULL - 0.4, z: c.az } : ball;
    const [x, z] = [lerp(c.ax, mid.x, inside) + Math.sin(a) * r, lerp(c.az, mid.z, inside) + Math.cos(a) * r];
    seize(v, x, lerp(ground(x, z), mid.y - v.u.def.scale * k + (v.big ? 0 : 5.5 * (rnd(i, 22) - 0.5) * k) + 0.5 * Math.sin(t * 2 + i * 2) * k, inside), z, t > UT.drop - 0.8 ? 0.001 : Math.max(0.001, t < G[0] ? 1 : Math.min(1, k * 1.35)));
    v.u.yaw = a - Math.PI / 2;
    v.stance = flow(t, [[0, WARY], [UT.wide, WARY], [UT.wide + 0.3, HUNG], [UT.still - 0.2, HUNG], [UT.still + 0.1, { ...WARY, drop: 0.4, nod: -0.7 }], [UT.shut - 0.4, { ...WARY, drop: 0.3, nod: -0.8 }], [UT.shut, HUNG], [UT.end, HUNG]]);
    if (inside > 0.5) v.stance = { ...REST, ...v.stance, tip: 0.6 * Math.sin(t * 2.5 + i * 1.7) };
  });

  // ---- The shots.
  if (t < READ.go) return;
  if (t < UT.pour) {
    // The drop, all the way down.
    const f = easeIn(seg(READ.go + 0.15, UT.pour));
    const o = eye(d + 2.6, 1.5, p.y - g0 + lerp(1.7, 0.5, f), 0.35);
    camAt(o.x, o.y, o.z, h.x, lerp(h.y, p.y + 0.2, f), h.z, -4, 0.04);
    key(4, '#ffffff', 8);
  } else if (t < UT.wide + 0.1) {
    const k = easeOut(seg(UT.pour, UT.wide));
    const o = eye(d - lerp(3, 5, k), lerp(2.5, 4, k), lerp(1.2, 4.4, k), 1);
    camAt(o.x, o.y, o.z, PX(lerp(d + 3, 0, k)), g0 + 1, PZ(lerp(d + 3, 0, k)), 14, 0.03);
    key(3, '#ffffff', 20);
  } else if (t < UT.still - 0.1) {
    // From over it, turning against it.
    const k = seg(UT.wide + 0.1, UT.still - 0.1);
    const a = lerp(2.6, 3.7, k);
    const o = eye(Math.cos(a) * lerp(15, 11, k), Math.sin(a) * lerp(15, 11, k), lerp(16, 12, k), 3);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1, c.az, 14, lerp(-0.1, 0.12, k));
    key(2.4, '#ffffff', 34);
  } else if (t < UT.shut + 0.12) {
    // A wall of it, and you under it with your arms up.
    const k = sm(seg(UT.still - 0.1, UT.shut + 0.12));
    const o = eye(lerp(-23, -27, k), lerp(6, 8, k), lerp(5, 7.5, k), 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(6, 9.5, k), c.az, 30, lerp(-0.05, 0.02, k));
    key(3, '#ffffff', 34);
  } else if (t < G[2] + 0.2) {
    // Over your shoulder: and in it goes, and in.
    const k = sm(seg(UT.shut + 0.12, G[2] + 0.2));
    const o = eye(d - lerp(7.5, 5.4, k), lerp(-3.2, -2.2, k), p.y - g0 + lerp(1.6, 1.4, k), 0.6);
    camAt(o.x, o.y, o.z, PX(lerp(-1, -4, k)), g0 + lerp(8.8, 8.2, k), PZ(lerp(-1, -4, k)), lerp(28, 18, k), 0.03);
    key(5, '#ffffff', 14);
  } else if (t < UT.drop) {
    // Between finger and thumb.
    const k = easeOut(seg(G[2] + 0.2, UT.drop));
    const o = eye(d + lerp(3.6, 2.35, k), lerp(1.7, 0.95, k), p.y - g0 + lerp(2, 1.75, k), 0.5);
    camAt(o.x, o.y, o.z, lerp(p.x, held.x, 0.55), p.y + 1.6, lerp(p.z, held.z, 0.55), lerp(4, -8, k), lerp(0.08, 0, k));
    key(6, '#ffffff', 9);
  } else if (t < UT.up) {
    const k = seg(UT.drop, UT.up);
    const o = eye(d - 2.6, 2, p.y - g0 + 2, 0.6);
    camAt(o.x, o.y, o.z, PX(lerp(d + 3, 0, k)), g0 + lerp(2.2, 1.2, k), PZ(lerp(d + 3, 0, k)), 8, 0);
    key(5, '#ffffff', 10);
  } else if (t < UT.up + 1.6) {
    const k = easeOut(seg(UT.up, UT.up + 1.6));
    const o = eye(lerp(-17, -25, k), lerp(8, 12, k), lerp(4, 10, k), 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(6, 8.5, k), c.az, 24, lerp(0.07, 0, k));
    key(3, '#ffffff', 44);
  } else {
    const k = sm(seg(UT.up + 1.6, UT.end));
    const o = eye(d - lerp(4.4, 5, k), lerp(2.2, 1.8, k), p.y - g0 + lerp(1.9, 2.1, k), 0.7);
    camAt(o.x, o.y, o.z, PX(d + 3), p.y + 1.4, PZ(d + 3), 10, 0);
    key(4, '#ffe6dc', 12);
  }
}
defineMove('blood.undertow', 'Blood Draw', undertow, UT.end, 20, 11, 34);
setBlast('blood.undertow', 24);

// ---------------------------------------------------------------------------------------------------------------------
// AB negative: The Last Drop.

const LD = { let: 1.75, touch: 2.7, rise: 3.45, hung: 5.2, turn: 6.75, shut: 7.75, bloom: 8.08, tower: 9.0, snap: 10.35, near: 11.35, end: 13.9 };
/** How many flowers besides the great one, at the most. */
const FARS = 20;

function last() {
  const FIST: Partial<Stance> = { ...CLOSED, drop: 0.2, lean: 0.12, l: [0.02, 0.1, 0.72] };
  const { c, t, PX, PZ, g0, eye, d: d0, p, h: h0, tick, n } = begin(12, [[LD.let, { ...OFFERED, lp: 0.6, l: [0.1, -0.2, 0.82], nod: 0.35 }], [LD.touch, { ...OFFERED, l: [0.1, -0.25, 0.8], nod: 0.4 }], [LD.touch + 0.5, EASY], [LD.hung - 0.12, EASY], [LD.hung + 0.08, WALKING], [LD.hung + 0.6, WALKING], [LD.hung + 1.05, { ...WALKING, l: OFFERED.l, lp: 1, ls: 0 }], [LD.turn - 0.18, { ...WALKING, l: OFFERED.l, lp: 1, ls: 0 }], [LD.turn + 0.06, { ...OFFERED, nod: 0 }], [LD.turn + 0.35, { ...OFFERED, lp: 0, l: [0.2, 0.3, 0.75], nod: -0.1 }], [LD.shut - 0.06, { ...OFFERED, lp: 0, l: [0.2, 0.36, 0.72], nod: -0.1 }], [LD.shut + 0.06, FIST], [LD.bloom, FIST], [LD.bloom + 0.3, EASY], [LD.snap - 0.3, EASY], [LD.snap - 0.04, ONE_UP], [LD.snap + 0.5, ONE_UP], [LD.near + 0.3, OFFERED], [LD.end - 0.4, OFFERED], [LD.end, EASY]]);
  // (In among it all, a few steps.)
  const STEPS = 2.1;
  const stroll = sm(seg(LD.hung - 0.1, LD.turn));
  const d = d0 + STEPS * stroll;
  if (stroll > 0) stand(PX(d), PZ(d), c.yaw);
  if (stroll > 0 && t < LD.turn) march(STEPS * stroll);
  if (on(LD.turn)) act('Idle', c.dur - LD.turn, true);
  const h = { x: PX(d + 0.85, 0.16), y: p.y + 1.22, z: PZ(d + 0.85, 0.16) };
  if (t >= READ.go) {
    slow(t < LD.bloom ? 0.015 : t < LD.snap ? 0.05 : lerp(0.1, 0.8, seg(LD.snap + 0.4, LD.end - 0.6)));
    dark(t < LD.snap ? lerp(0.45, 0.6, seg(LD.touch, LD.rise)) : 0.6 * (1 - sm(seg(LD.snap, LD.snap + 1.6))), NIGHT);
    // (Everything's grey but the blood: and it's not till it's rained back down that there's any colour.)
    drain(1 - sm(seg(LD.snap + 0.35, LD.snap + 2)));
  }
  // ---- It falls, and takes its time about it.
  if (t >= READ.go && t < LD.touch) {
    const f = easeIn(seg(LD.let, LD.touch));
    const y = lerp(h0.y, ground(h0.x, h0.z) + 0.1, f);
    prop(0, 'bloodball', h0.x, y, h0.z, 0.1, 1, RED).k = 0.1;
    beats(LD.let, LD.touch, 3, (i) => sound('drum', p.x, p.z, 80, 0.4 + 0.2 * i));
    camAt(h0.x + (PX(1.5, 0.9) - PX(0)), y + 0.3, h0.z + (PZ(1.5, 0.9) - PZ(0)), h0.x, y + 0.08, h0.z, -8, lerp(0, 0.08, f));
    key(4, '#ffffff', 7);
  }
  if (on(LD.touch)) {
    sound('boom', p.x, p.z, 200, 1);
    sound('drum', p.x, p.z, 200, 1);
    shake(0.6);
    splash(h0.x, h0.z, 1.2, 2.2);
  }
  // (Rings of it going out, as they would over water.)
  for (let i = 0; i < 4 && t < LD.rise + 0.7; i++) {
    const k = seg(LD.touch + 0.14 * i, LD.touch + 0.14 * i + 1.15);
    if (k <= 0 || k >= 1) continue;
    const w = prop(2 + i, 'splashcrown', h0.x, ground(h0.x, h0.z) - 0.05, h0.z, 0.4 + 22 * k, 1 - easeIn(k), RED);
    w.h = 0.7 * (1 - k) * Math.min(1, k * 12) * (1 - 0.15 * i);
    w.nx = 0.75 * Math.min(1, 0.2 + k * 4) * (1 - 0.1 * i);
  }
  // ---- It answers. Out of the ground, and out of them, and up; and there it stops.
  const beat = (at: number, k: number) => {
    if (!on(at)) return;
    for (const gap of [0, 0.16]) sound('drum', c.ax, c.az, 200, (gap ? 0.6 : 1) * k);
    shake(0.3 * k);
    punch(0.22 * k);
    each((v) => {
      chip(v, 0.045);
      splash(vx(v), vz(v), 1.1, 3);
      card({ tile: 'light', x: vx(v), y: midY(v), z: vz(v), size: 2, life: 0.4, hot: 0.5, color: RED });
    });
  };
  for (let i = 0; i < 4; i++) beat(LD.rise + 0.45 * i, 0.7 + 0.1 * i);
  beat(LD.hung + 0.35, 0.8);
  beat(LD.hung + 1, 0.9);
  if (on(LD.rise)) {
    sound('rumble', c.ax, c.az, 200, 0.8);
    sound('cast_dark', c.ax, c.az, 200, 1);
  }
  if (t > LD.rise && t < LD.bloom + 0.05) {
    const s = propTo(1, 'drops', c.ax, g0, c.az, c.ax, g0 + 2.4, c.az, 18, 1, RED);
    s.h = seg(LD.rise, LD.hung);
    s.k = seg(LD.turn, LD.turn + 0.75);
    s.m = seg(LD.shut, LD.shut + 0.36);
  }
  // ---- You turn your hand; and every one of them turns to look.
  if (on(LD.turn)) {
    sound('charge', c.ax, c.az, 200, 1);
    sound('open', c.ax, c.az, 200, 0.8);
  }
  if (t > LD.turn && t < LD.turn + 0.8) {
    if (tick(14)) sound('block', c.ax, c.az, 120, 0.2 + 0.3 * rnd(n));
    shake(0.12);
  }
  if (on(LD.shut)) {
    sound('swing_heavy', c.ax, c.az, 240, 1);
    sound('hit_heavy', c.ax, c.az, 240, 1);
    lines(0.9);
    punch(0.5);
  }
  for (let i = 0; i < 4; i++) if (on(LD.shut + 0.12 + 0.05 * i)) {
    shake(0.6);
    sound('hit_heavy', c.ax, c.az, 200, 0.6);
    each((v) => {
      chip(v, 0.04);
      hitFx(vx(v), midY(v), vz(v), 2, RED);
    });
  }
  // ---- And it's a flower.
  if (on(LD.bloom)) {
    sound('explosion', c.ax, c.az, 300, 1);
    sound('boom', c.ax, c.az, 300, 1);
    sound('finisher', c.ax, c.az, 300, 1);
    impact(0.14);
    felt(1.4);
    flash(0.4);
    crater(c.ax, c.az, 5);
    crush(c.ax, c.az, 22);
    for (let i = 0; i < 6; i++) shock(c.ax, c.az, 24 + 16 * i, 1, 0.07 * i, i % 2 ? PALE : RED);
    sparks(c.ax, g0 + 3, c.az, 90, 26, { life: 1.8, size: 0.5, color: RED, fadeTo: DEEP, gravity: 9, drag: 0.7 }, true);
    light(c.ax, g0 + 10, c.az, 26, 110, 1.2, RED);
    each((v, i) => {
      finish(v, 0.6);
      fling(v, c.ax, c.az, 9 + 6 * rnd(i, 60), 17 + 7 * rnd(i, 61));
    });
    // (And one for everybody else it reached, wherever they'd got to.)
    c.mem[1] = 0;
    for (const u of st.sim.units) if (u.team === 1 && !c.victims.some((v) => v.u === u) && c.mem[1] < FARS && Math.hypot(u.x - c.ax, u.z - c.az) < 75) {
      c.mem[10 + 2 * c.mem[1]] = u.x;
      c.mem[11 + 2 * c.mem[1]] = u.z;
      c.mem[1]++;
    }
  }
  const TALL = 19;
  if (t >= LD.bloom && t < LD.snap + 1.9) {
    const f = prop(2, 'lily', c.ax, g0 - 1.2, c.az, TALL * (1 + 0.012 * Math.sin(t * 2)), 1 - sm(seg(LD.snap + 0.9, LD.snap + 1.9)), RED);
    f.h = seg(LD.bloom, LD.bloom + 1);
    f.k = 0.95 * easeOut(seg(LD.snap, LD.snap + 1.9));
    f.m = 0.72;
    for (let i = 0; i < (c.mem[1] ?? 0) && t < LD.snap + 0.8; i++) {
      const [x, z] = [c.mem[10 + 2 * i], c.mem[11 + 2 * i]];
      const T = LD.bloom + 0.1 + Math.hypot(x - c.ax, z - c.az) * 0.007;
      if (on(T)) splash(x, z, 2.4, 8);
      if (t < T) continue;
      const q = prop(6 + i, 'lily', x, ground(x, z) - 0.2, z, 5.5, 1 - seg(LD.snap + 0.3, LD.snap + 0.8), RED);
      q.h = seg(T, T + 0.7);
      q.k = seg(LD.snap, LD.snap + 0.8);
      q.m = 0.7;
    }
  }
  if (t > LD.bloom + 0.9 && t < LD.snap && on(LD.tower + 0.35)) sound('shimmer', p.x, p.z, 200, 0.9);
  // ---- Snap.
  if (on(LD.snap)) {
    sound('block', p.x, p.z, 120, 1);
    sound('clang_big', c.ax, c.az, 260, 0.8);
    sound('cast_ice', c.ax, c.az, 260, 1);
    flash(0.3);
    shake(0.8);
    punch(0.4);
    sparks(c.ax, g0 + 14, c.az, 90, 17, { life: 2, size: 0.5, color: RED, fadeTo: DEEP, gravity: 6, drag: 0.6 }, true);
  }
  if (t > LD.snap + 0.5 && t < LD.end - 0.8 && tick(28)) rain(c.ax, c.az, 26, n);
  // ---- They come up wherever it's fallen.
  if (t > LD.snap + 0.4 && t < LD.end - 0.03) {
    const f = prop(5, 'blossom', c.ax, g0, c.az, 19, sm(seg(LD.snap + 0.4, LD.near)) * (1 - seg(LD.end - 0.5, LD.end - 0.03)), RED);
    f.h = 11;
    f.m = t * 0.25;
  }
  if (t > LD.near - 0.5 && t < LD.end) for (let i = 0; i < 32; i++) {
    const at = LD.near - 0.45 + 0.045 * i;
    if (t < at) break;
    const a = i * 2.4 + 0.5;
    const r = 1.1 + 1.05 * Math.sqrt(i);
    const [e1, d1] = [Math.sin(a) * r, d + 1 + Math.cos(a) * r];
    const [x, z] = [PX(d1, e1), PZ(d1, e1)];
    const b = prop(6 + i, 'lily', x, ground(x, z) - 0.02, z, 0.62 + 0.4 * rnd(i, 9), 1 - seg(LD.end - 0.4, LD.end), RED);
    b.h = seg(at, at + 0.8);
    b.m = 0.75 + 0.35 * rnd(i, 8);
  }
  // (And there's the one drop, back again.)
  if (t > LD.near && t < LD.end - 0.2) {
    const k = easeOut(seg(LD.near, LD.near + 0.9));
    prop(0, 'bloodball', h.x, lerp(h.y + 5, h.y + 0.14, k) + 0.03 * Math.sin(t * 4), h.z, 0.1 * (1 - seg(LD.end - 0.7, LD.end - 0.2)), 1, RED).k = 0.1;
    if (on(LD.near + 0.85)) sound('shimmer', p.x, p.z, 60, 0.8);
  }

  // ---- Them.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    fell(v, LD.bloom, 8);
    if (t >= LD.bloom) return;
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = Math.min(far, 5.5);
    const up = (0.7 + 0.9 * rnd(i, 5)) * sm(seg(LD.rise + 0.2, LD.hung)) + 0.1 * Math.sin(t * 1.7 + i) * seg(LD.rise, LD.hung);
    const [x, z] = [c.ax + ((v.hx - c.ax) / far) * r, c.az + ((v.hz - c.az) / far) * r];
    seize(v, x, ground(x, z) + up, z);
    v.u.yaw = Math.atan2(p.x - x, p.z - z);
    v.look = t > LD.turn && t < LD.shut ? 0.9 * Math.sin(t * 9 + i * 2) : t > LD.touch && t < LD.rise + 0.4 ? 0.6 * Math.sin(t * 5 + i * 2) : 0;
    v.stance = flow(t, [[0, WARY], [LD.rise, WARY], [LD.rise + 0.5, { ...HUNG, lean: -0.3, nod: -0.5 }], [LD.end, { ...HUNG, lean: -0.25, nod: -0.2 }]]);
  });

  // ---- The shots.
  if (t < LD.touch) return;
  if (t < LD.rise + 0.2) {
    // Straight up from it: rings, going out and out.
    const k = easeOut(seg(LD.touch, LD.rise + 0.2));
    const o = eye(d - lerp(1, 4, k), lerp(0.8, 3, k), lerp(4, 11, k), 1);
    camAt(o.x, o.y, o.z, PX(d + lerp(1, 7, k)), g0 + 0.5, PZ(d + lerp(1, 7, k)), 14, lerp(-0.12, 0.04, k));
    key(3, '#ffffff', 26);
  } else if (t < LD.hung - 0.05) {
    // In among them, and it going up past the lens.
    const k = seg(LD.rise + 0.2, LD.hung - 0.05);
    const o = eye(lerp(-8.5, -7, k), lerp(4.6, 3.2, k), lerp(0.9, 1.7, k), 0.6);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(1.8, 3.6, k), c.az, 20, lerp(-0.06, 0.02, k));
    key(3, '#ffffff', 22);
  } else if (t < LD.turn) {
    // You, walking through it.
    const k = seg(LD.hung - 0.05, LD.turn);
    const o = eye(d + lerp(3.4, 2.8, k), lerp(3.4, 2.5, k), p.y - g0 + lerp(1.2, 1.4, k), 0.5);
    camAt(o.x, o.y, o.z, PX(d + 0.4), p.y + 1.5, PZ(d + 0.4), lerp(8, 4, k), 0.02);
    key(6, '#ffffff', 11);
  } else if (t < LD.shut - 0.03) {
    // From where they are. All of them, everywhere, pointing here.
    const k = sm(seg(LD.turn, LD.shut));
    // (From in front of one of the great, who'd have the lens between its knees.)
    const o = c.victims.some((v) => v.big) ? eye(lerp(-3.4, -3.9, k), 2.2, 2.2, 1.2) : eye(lerp(2.2, 1.6, k), 1.2, 2, 1.2);
    camAt(o.x, o.y, o.z, PX(lerp(-7, -5, k)), g0 + lerp(3, 7, k), PZ(lerp(-7, -5, k)), 32, lerp(-0.12, 0.08, k));
    key(3, '#ffffff', 26);
  } else if (t < LD.tower) {
    // In they go; and up it comes.
    const k = easeOut(seg(LD.bloom - 0.05, LD.tower));
    const q = seg(LD.shut, LD.bloom);
    const o = eye(lerp(-19, -29, k) - q, lerp(9, 13, k), lerp(6, 10, k), 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(3, 12, k), c.az, lerp(16, 28, k), lerp(-0.07, 0, k));
    key(3, '#ffffff', 44);
  } else if (t < LD.near) {
    // You, and it over you.
    const k = seg(LD.tower, LD.near);
    const o = eye(d - lerp(6.6, 5, k), lerp(-2.8, -1.8, k), p.y - g0 + lerp(1, 1.3, k), 0.45);
    camAt(o.x, o.y, o.z, PX(0), g0 + lerp(14.5, 13, k), PZ(0), 32, lerp(0.03, 0, k));
    key(5, '#ffffff', 14);
  } else {
    const k = sm(seg(LD.near, LD.end));
    const o = eye(d + lerp(6.4, 3.8, k), lerp(3.6, 1.9, k), p.y - g0 + lerp(2.6, 1.6, k), 0.6);
    camAt(o.x, o.y, o.z, lerp(p.x, h.x, 0.4), p.y + lerp(1.1, 1.4, k), lerp(p.z, h.z, 0.4), lerp(10, 0, k), 0);
    key(9, '#ffe6dc', 13);
  }
}
defineMove('blood.last', 'Blood Draw', last, LD.end, 30, 16, 60);
setBlast('blood.last', 75);
