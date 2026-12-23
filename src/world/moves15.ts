/* The four rarest kinds of blood, when it's your own hand they come up in (Blood Draw, spells6.ts). The other four you
   throw in passing; for these the world stops. Each begins the same way, with the eight of them going round over your
   hand till there's one left; and then:
   A negative, Red Scythes: three of them, each as long as a house, make a wheel; and it's let go along the ground.
   AB positive, Takes From Anyone: a black tree comes up behind you, with its roots in everyone, and comes into leaf.
   B negative, Undertow: the sea comes in, and there's something in it.
   AB negative, The Last Drop: one time in a hundred. It falls, and that's the end of that world.
   See moves.ts for how a move reads. */
import { RED, splash } from './blood';
import { act, actOn, apart, beats, blaze, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, mend, midY, on, pose, prop, propTo, punch, ribbon, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, vx, vz } from './cutaway';
import { defineMove, hitFx, pillar, setBlast, shock } from './moves';
import { draw, felt, heave } from './moves2';
import { HUNG, stage, WARY } from './moves8';
import { floor } from './spells';
import { type Beat, flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const DEEP = '#8a0f22';
const PALE = '#ffd0d4';
const NIGHT = '#2a030c';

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
const ONE_UP: Partial<Stance> = { drop: 0.05, lean: -0.15, r: [-0.38, -0.82, 0.08], l: [0.18, 0.95, 0.12], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.08], nod: -0.35 };
const ONE_DOWN: Partial<Stance> = { drop: 0.3, lean: 0.4, twist: -0.25, r: [-0.45, -0.7, -0.2], l: [0.1, -0.55, 0.7], rf: [-0.45, 0, -0.3], lf: [0.45, 0, 0.35], nod: -0.2 };
const KNELT: Partial<Stance> = { drop: 0.62, lean: 0.7, r: [-0.4, -0.75, 0.45], l: [0.4, -0.7, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.35 };

/** Where on the line they stand for it, `least` or more from whoever it's for; and the reading of it, till there's one. */
function begin(least: number, line: Beat[]) {
  const s = stage();
  const { c, t, PX, PZ, eye, from } = s;
  c.color = RED;
  c.core = PALE;
  const d = lerp(from, Math.min(from, -least), sm(seg(0, 0.4)));
  if (on(0)) act('Idle', c.dur, true);
  if (t < c.dur - 0.06) apart();
  showAll();
  pose(flow(t, [[0, EASY], [0.28, OFFERED], [READ.go - 0.05, OFFERED], ...line]));
  stand(PX(d), PZ(d), c.yaw);
  const p = st.p;
  const h = { x: PX(d + 0.85, 0.16), y: p.y + 1.22, z: PZ(d + 0.85, 0.16) };
  if (t < READ.go) {
    slow(0.03);
    dark(0.62 * sm(seg(0, 0.35)), NIGHT);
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
      prop(i, 'orb', h.x + Math.sin(a) * r, h.y + 0.05 * Math.sin(t * 5 + i) - (mine ? 0 : 1.6 * easeIn(up)), h.z + Math.cos(a) * r, (mine ? 0.06 + 0.05 * up : 0.06 * (1 - up)) * (0.8 + 0.2 * near), 1, mine ? (up > 0.5 ? PALE : RED) : i % 2 ? RED : DEEP);
    }
    beats(0.12, READ.up, 15, (i) => sound('block', p.x, p.z, 50, 0.22 + 0.03 * i), 0.55);
    if (on(READ.up)) {
      sound('clang_big', p.x, p.z, 80, 0.9);
      sound('boom', p.x, p.z, 160, 0.9);
      flash(0.18);
      punch(0.5);
      shake(0.5);
      card({ tile: 'flare', x: h.x, y: h.y, z: h.z, size: 1.5, grow: 1.5, life: 0.3, hot: 1, color: PALE });
      card({ tile: 'ring', x: h.x, y: h.y, z: h.z, size: 0.8, grow: 5, life: 0.4, face: 'camera', color: RED, hot: 0.9 });
      sparks(h.x, h.y, h.z, 24, 5, { life: 0.6, size: 0.18, color: PALE, fadeTo: RED, gravity: 7, drag: 1 }, true);
    }
    light(h.x, h.y + 0.1, h.z, 1.6 + 2 * up, 5, 0.08, RED);
    const k = sm(seg(0, READ.up));
    const o = eye(d + lerp(3.6, 2.5, k), lerp(2.3, 1.25, k), p.y - s.g0 + lerp(1.9, 1.75, k), 0.5);
    camAt(o.x, o.y, o.z, lerp(p.x, h.x, 0.5), p.y + 1.5, lerp(p.z, h.z, 0.5), -6, lerp(0.05, 0, k));
    key(5, '#ffdcdc', 9);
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
    dark(0.55 * (1 - sm(seg(RS.gone - 0.2, RS.end - 0.2))), NIGHT);
    blaze(1 - seg(RS.gone, RS.end));
    const grow = easeOut(seg(READ.go + 0.2, RS.grown));
    const fade = 1 - seg(RS.gone - 0.25, RS.gone);
    const quick = seg(RS.spin, RS.lift);
    for (let i = 0; i < 3 && fade > 0; i++) {
      const a = th + (i * TAU) / 3 + 0.5;
      const e = at(a);
      // (Out of the hand first, all three; and then out from the middle.)
      const L = size * grow;
      const s = propTo(i, 'scythe', mid.x + e.x * 0.5, mid.y + e.y * 0.5, mid.z + e.z * 0.5, mid.x + e.x * 4, mid.y + e.y * 4, mid.z + e.z * 4, Math.max(0.3, L), fade, RED);
      const w = at(a - Math.PI / 2);
      s.m = 1;
      s.k = 1;
      [s.nx, s.ny, s.nz] = [w.x, w.y, w.z];
      if (t < RS.spin) continue;
      for (const [slot, r, w2, col] of [[3, 0.93, 1.7, RED], [6, 0.7, 0.7, PALE]] as const) ribbon(slot + i, mid.x, mid.y, mid.z, mid.x + e.x * size * r, mid.y + e.y * size * r, mid.z + e.z * size * r, -(0.5 + 1.5 * quick), w2, 0.9 * fade * quick, col, N.x, N.y, N.z);
    }
    if (t < RS.grown) prop(9, 'orb', lerp(h.x, p.x, 0.5), p.y + 1.45, lerp(h.z, p.z, 0.5), 0.13 * (1 - seg(RS.grown - 0.2, RS.grown)), 1, PALE);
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
    hold(v, x, ground(x, z) + got * (1 - easeIn(drop)) * (0.9 + 0.5 * Math.sin(t * 6 + i)) + 5 * Math.sin(drop * Math.PI), z);
    if (v.big) return;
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
    dark(t < TA.burst ? 0.66 + 0.12 * red : 0.7 * (1 - sm(seg(TA.burst + 0.2, TA.end - 0.2))), NIGHT);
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
    if (v && t > TA.catch - 0.1 && !v.big) {
      const w = propTo(18 + i, 'root', x + 0.75, lay(x, z) - 0.1, z + 0.3, x - 0.35, v.y + 1.15, z - 0.2, 0.2, gone, RED);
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
  if (t > READ.go && t < TA.press) prop(38, 'orb', h.x, h.y - 0.25 * seg(READ.go, TA.press), h.z, 0.11, 1, PALE);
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
    prop(38, 'orb', bough.x, lerp(bough.y, p.y + 1.9, f), bough.z, 0.08 + 0.28 * k, 1, k > 0.9 ? PALE : RED);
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
    if (t >= TA.burst) return;
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = Math.min(far, 6);
    hold(v, c.ax + ((v.hx - c.ax) / far) * r, g0, c.az + ((v.hz - c.az) / far) * r);
    if (v.big) return;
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

const UT = { pour: 1.95, wide: 2.7, still: 5.0, hands: 5.75, over: 6.75, shut: 7.05, under: 7.5, gone: 8.2, up: 8.95, end: 11 };

function undertow() {
  const { c, t, PX, PZ, g0, eye, d, p, h, tick, n } = begin(11, [[READ.go + 0.25, { ...OFFERED, lp: 0, l: [0.12, 0, 0.85] }], [UT.pour, { ...OFFERED, l: [0.12, -0.2, 0.85] }], [UT.wide, EASY], [UT.still - 0.2, EASY], [UT.hands, { ...ARMS_OUT, r: [-0.85, -0.35, 0.35], l: [0.85, -0.35, 0.35] }], [UT.over, { ...ARMS_OUT, r: [-0.8, 0.3, 0.45], l: [0.8, 0.3, 0.45] }], [UT.shut, { ...CLOSED, r: [-0.1, 0.05, 0.72], l: [0.1, 0.05, 0.72] }], [UT.gone - 0.3, { ...CLOSED, drop: 0.4, lean: 0.35, r: [-0.1, -0.45, 0.6], l: [0.1, -0.45, 0.6] }], [UT.up - 0.12, { ...CLOSED, drop: 0.4, lean: 0.35, r: [-0.1, -0.45, 0.6], l: [0.1, -0.45, 0.6] }], [UT.up, ARMS_UP], [UT.up + 0.9, ARMS_UP], [UT.end - 0.6, EASY], [UT.end, EASY]]);
  const R = 24;
  const spinning = t > UT.wide && t < UT.still;
  const whirl = seg(UT.wide, UT.still - 0.35);
  if (t >= READ.go) {
    slow(t < UT.up ? 0.03 : lerp(0.25, 0.8, seg(UT.up + 0.5, UT.end - 0.5)));
    dark(t < UT.up ? lerp(0.72, 0.84, seg(UT.wide, UT.hands)) : 0.72 * (1 - sm(seg(UT.up + 0.3, UT.end - 0.2))), NIGHT);
    // ---- The sea.
    const wide = R * easeOut(seg(UT.pour, UT.wide + 0.2)) * (1 - sm(seg(UT.up + 0.6, UT.end - 0.3)));
    if (wide > 0.1) {
      Object.assign(prop(0, 'pool', c.ax, g0, c.az, wide, 1, RED), { h: spinning ? -(0.5 + 1.1 * whirl) : -0.25, k: 1 });
    }
  }
  // The drop off your hand, and in.
  if (t > READ.go && t < UT.pour) {
    const f = easeIn(seg(READ.go + 0.15, UT.pour));
    prop(2, 'orb', h.x, lerp(h.y, ground(h.x, h.z) + 0.1, f), h.z, 0.11, 1, PALE);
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
      sparks(x, ground(x, z) + 0.7, z, 4, 5, { life: 0.5, size: 0.4, color: PALE, fadeTo: RED, gravity: 10, drag: 1 });
      card({ tile: 'light', x, y: ground(x, z) + 0.7, z, size: 1.4, life: 0.35, vx: Math.cos(a) * 14 - Math.sin(a) * 6, vz: -Math.sin(a) * 14 - Math.cos(a) * 6, color: RED, hot: 0.5 });
      shake(0.15 + 0.2 * whirl);
    }
    beats(UT.wide + 0.3, UT.still - 0.2, 7, (i) => {
      sound(i % 2 ? 'swing' : 'swing_heavy', c.ax, c.az, 120, 0.7);
      each((v) => {
        chip(v, 0.03);
        splash(vx(v), vz(v), 1.2, 2);
      });
    });
    for (let i = 0; i < 4; i++) {
      const a = -t * (3 + 5 * whirl) + (i * TAU) / 4;
      const r = lerp(17, 6, whirl) - i * 0.8;
      ribbon(3 + i, c.ax, g0 + 0.9, c.az, c.ax + Math.sin(a) * r, g0 + 0.9, c.az + Math.cos(a) * r, 1.7, 1, 0.75 * seg(UT.wide, UT.wide + 0.4) * (1 - seg(UT.still - 0.3, UT.still)), i % 2 ? PALE : RED, 0, 1, 0);
    }
    prop(7, 'twister', c.ax, g0, c.az, 2 + 3 * whirl, 0.85 * whirl * (1 - seg(UT.still - 0.25, UT.still)), RED).h = 4 + 8 * whirl;
  }
  // ---- And it stops. Something's moving about under there.
  if (on(UT.still - 0.05)) {
    sound('open', c.ax, c.az, 100, 0.5);
    shock(c.ax, c.az, 30, 1.1, 0, PALE);
  }
  if (t > UT.still && t < UT.hands) beats(UT.still + 0.1, UT.hands, 3, (i) => {
    sound('drum', c.ax, c.az, 120, 0.7 + 0.1 * i);
    for (const e of [-1, 1]) floor('ripples', PX(0, e * (9 - i)), PZ(0, e * (9 - i)), 3, 0.9, { grow: 2.4, color: PALE, hot: 0.6 });
    shake(0.2);
  });
  // ---- Hands.
  if (on(UT.hands)) {
    sound('explosion', c.ax, c.az, 160, 0.9);
    sound('rumble', c.ax, c.az, 200, 1);
    felt(0.7);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) splash(PX((i - 1.5) * 1.8, e * 11), PZ((i - 1.5) * 1.8, e * 11), 3.8, 11);
  }
  if (t > UT.hands && t < UT.gone) {
    const k = easeOut(seg(UT.hands, UT.over - 0.1));
    const shut = easeIn(seg(UT.over, UT.shut));
    const down = easeIn(seg(UT.under, UT.gone));
    const H = 10.5;
    for (let i = 0; i < 2; i++) {
      const e = i ? 1 : -1;
      const off = lerp(11.5, 4.3, shut) + 0.25 * Math.sin(t * 2.2 + i * 2) * (1 - shut);
      const y = g0 + lerp(-15, 1.2, k) - 2 * shut - 20 * down;
      const a = propTo(8 + i, 'demonhand', PX(0, e * (off + lerp(3, 7, shut))), y - 15, PZ(0, e * (off + lerp(3, 7, shut))), PX(0, e * off), y, PZ(0, e * off), H, 1, RED);
      [a.nx, a.ny, a.nz] = [PX(0, -e) - PX(0), 0, PZ(0, -e) - PZ(0)];
      a.m = e;
      a.k = 0.35 + 0.65 * shut;
      if (tick(14) && !down) sparks(PX(rnd(n, i) * 3 - 1.5, e * off), y + 7 * rnd(n, i + 3), PZ(rnd(n, i) * 3 - 1.5, e * off), 5, 2, { life: 0.9, size: 0.35, color: RED, fadeTo: DEEP, gravity: 13, drag: 0.6 });
    }
  }
  if (on(UT.over - 0.05)) sound('swing_heavy', c.ax, c.az, 160, 1);
  if (on(UT.shut)) {
    sound('slam', c.ax, c.az, 200, 1);
    sound('hit_heavy', c.ax, c.az, 200, 1);
    impact(0.1);
    felt(0.7);
    flash(0.2);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 14 + 9 * i, 0.5, 0.05 * i, i % 2 ? PALE : RED);
    for (let i = 0; i < 8; i++) splash(c.ax + Math.sin(i * 0.785) * 5, c.az + Math.cos(i * 0.785) * 5, 2.4, 6);
    each((v) => chip(v, 0.16));
  }
  if (on(UT.under)) sound('dive', c.ax, c.az, 160, 1);
  if (t > UT.under && t < UT.gone && tick(18)) {
    shake(0.4);
    const a = rnd(n, 9) * TAU;
    splash(c.ax + Math.sin(a) * 3.5, c.az + Math.cos(a) * 3.5, 1.8, 4);
  }
  if (on(UT.gone)) {
    sound('open', c.ax, c.az, 100, 0.5);
    shock(c.ax, c.az, 22, 1.2, 0, PALE);
  }
  // ---- Nothing. And up it all comes.
  if (on(UT.up - 0.4)) sound('charge', c.ax, c.az, 160, 1);
  if (t > UT.up - 0.4 && t < UT.up) {
    shake(0.5 * seg(UT.up - 0.4, UT.up));
    prop(8, 'dome', c.ax, g0 - 1.5, c.az, 7 * easeOut(seg(UT.up - 0.4, UT.up)), 0.8, RED);
  }
  if (on(UT.up)) {
    sound('explosion', c.ax, c.az, 260, 1);
    sound('boom', c.ax, c.az, 260, 1);
    sound('finisher', c.ax, c.az, 260, 1);
    impact(0.16);
    felt(1.1);
    flash(0.55);
    crater(c.ax, c.az, 7);
    crush(c.ax, c.az, 14);
    pillar(c.ax, c.az, 10, 80, 1.2, RED);
    for (let i = 0; i < 5; i++) shock(c.ax, c.az, 18 + 11 * i, 0.8, 0.06 * i, i % 2 ? PALE : RED);
    for (let i = 0; i < 14; i++) splash(c.ax + Math.sin(i * 0.45) * (3 + (i % 3) * 3.5), c.az + Math.cos(i * 0.45) * (3 + (i % 3) * 3.5), 4, 14);
    light(c.ax, g0 + 6, c.az, 22, 80, 0.8, RED);
    each((v, i) => {
      finish(v, 0.5);
      fling(v, c.ax + (rnd(i, 3) - 0.5), c.az + (rnd(i, 4) - 0.5), 5 + 5 * rnd(i, 60), 19 + 7 * rnd(i, 61));
    });
  }
  if (t > UT.up && t < UT.up + 1.3) {
    const k = seg(UT.up, UT.up + 1.3);
    const w = prop(7, 'twister', c.ax, g0 - 1, c.az, 5 + 3 * k, 1 - k * k, RED);
    w.h = 38 * easeOut(Math.min(1, k * 3)) * (1 - 0.6 * easeIn(k));
    prop(8, 'pillar', c.ax, g0 - 1, c.az, 5.5 * (1 - 0.6 * k), 1 - k * k, RED).h = 34 * easeOut(Math.min(1, k * 3)) * (1 - 0.7 * easeIn(k));
  }
  if (t > UT.up + 0.35 && t < UT.end - 0.4 && tick(26)) rain(c.ax, c.az, 20, n);

  // ---- Them.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    if (t >= UT.up) return;
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az);
    const a = Math.atan2(v.hx - c.ax, v.hz - c.az) + i * 0.4 * sm(whirl) - 13 * whirl * whirl;
    const r = lerp(Math.max(far, 2 + 6 * seg(UT.wide, UT.wide + 0.5)), Math.min(2.6, 0.9 + 0.35 * i), sm(whirl));
    const [x, z] = [c.ax + Math.sin(a) * r, c.az + Math.cos(a) * r];
    const held = easeOut(seg(UT.shut - 0.05, UT.shut + 0.2));
    const out = 1 - seg(UT.under + 0.1, UT.gone - 0.1);
    hold(v, x, ground(x, z) + 1.6 * held * out, z, false, 0, Math.max(0.001, out));
    if (v.big) return;
    v.u.yaw = spinning ? a - Math.PI / 2 : t > UT.still ? c.yaw + (i % 2 ? 1 : -1) * Math.PI * 0.5 : Math.atan2(p.x - v.hx, p.z - v.hz);
    v.look = t > UT.still + 0.1 && t < UT.hands ? 0.9 * Math.sin(t * 7 + i * 2) : 0;
    v.stance = flow(t, [[0, WARY], [UT.wide, WARY], [UT.wide + 0.3, HUNG], [UT.still - 0.2, HUNG], [UT.still + 0.1, { ...WARY, drop: 0.4 }], [UT.hands, { ...WARY, drop: 0.35 }], [UT.over - 0.4, { ...WARY, nod: -0.8, lean: -0.2 }], [UT.shut, HUNG], [UT.end, HUNG]]);
  });

  // ---- The shots.
  if (t < READ.go) return;
  if (t < UT.pour) {
    // The drop, all the way down.
    const f = easeIn(seg(READ.go + 0.15, UT.pour));
    const o = eye(d + 2.6, 1.5, p.y - g0 + lerp(1.7, 0.5, f), 0.35);
    camAt(o.x, o.y, o.z, h.x, lerp(h.y, p.y + 0.2, f), h.z, -4, 0.04);
    key(4, '#ffdcdc', 8);
  } else if (t < UT.wide + 0.1) {
    const k = easeOut(seg(UT.pour, UT.wide));
    const o = eye(d - lerp(3, 5, k), lerp(2.5, 4, k), lerp(1.2, 4.4, k), 1);
    camAt(o.x, o.y, o.z, PX(lerp(d + 3, 0, k)), g0 + 1, PZ(lerp(d + 3, 0, k)), 14, 0.03);
    key(3, '#ffdcdc', 20);
  } else if (t < UT.still - 0.1) {
    // From over it, turning against it.
    const k = seg(UT.wide + 0.1, UT.still - 0.1);
    const a = lerp(2.6, 3.7, k);
    const o = eye(Math.cos(a) * lerp(15, 11, k), Math.sin(a) * lerp(15, 11, k), lerp(16, 12, k), 3);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1, c.az, 14, lerp(-0.1, 0.12, k));
    key(2.4, '#ffdcdc', 34);
  } else if (t < UT.hands - 0.06) {
    // Down at the water with them.
    const k = seg(UT.still - 0.1, UT.hands);
    const o = eye(lerp(-7, -6, k), lerp(1.2, 0.4, k), 1.15, 0.95);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1.3, c.az, 2, 0);
    key(3, '#ffdcdc', 14);
  } else if (t < UT.under - 0.08) {
    // And back, and up.
    const k = sm(seg(UT.hands - 0.06, UT.over));
    const o = eye(lerp(-11, -15, k), lerp(-1, -2.5, k), lerp(1.6, 2.4, k), 1);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(3, 6.2, k), c.az, lerp(14, 26, k), lerp(-0.05, 0.03, k));
    key(3, '#ffdcdc', 26);
  } else if (t < UT.up - 0.45) {
    const k = seg(UT.under - 0.08, UT.up - 0.45);
    const o = eye(lerp(-13, -15, k), lerp(-8, -9, k), lerp(7, 5, k), 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1, c.az, 12, 0);
    key(2.6, '#ffdcdc', 30);
  } else if (t < UT.up) {
    // You.
    const k = seg(UT.up - 0.45, UT.up);
    const o = eye(d + lerp(3.4, 3, k), lerp(-1.8, -1.5, k), p.y - g0 + 1.1, 0.5);
    camAt(o.x, o.y, o.z, p.x, p.y + 1.4, p.z, -4, 0.06);
    key(5, '#ffdcdc', 9);
  } else if (t < UT.up + 1.25) {
    const k = easeOut(seg(UT.up, UT.up + 1.25));
    const o = eye(lerp(-15, -21, k), lerp(7, 10, k), lerp(7, 13, k), 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(10, 12, k), c.az, 24, lerp(0.06, 0, k));
    key(2.4, '#ffdcdc', 44);
  } else {
    const k = sm(seg(UT.up + 1.25, UT.end));
    const o = eye(d - lerp(4.4, 5, k), lerp(2.2, 1.8, k), p.y - g0 + lerp(1.9, 2.1, k), 0.7);
    camAt(o.x, o.y, o.z, PX(d + 3), p.y + 1.4, PZ(d + 3), 10, 0);
    key(4, '#ffe6dc', 12);
  }
}
defineMove('blood.undertow', 'Blood Draw', undertow, UT.end, 20, 11, 34);
setBlast('blood.undertow', 24);

// ---------------------------------------------------------------------------------------------------------------------
// AB negative: The Last Drop.

const LD = { let: 1.75, touch: 2.85, lift: 4.5, full: 7.0, point: 7.2, raise: 7.95, bring: 8.75, land: 9.0, broke: 9.65, calm: 11.9, flower: 12.2, end: 15.1 };

function last() {
  const { c, t, PX, PZ, g0, eye, d, p, h, tick, n } = begin(10, [[LD.let, { ...OFFERED, lp: 0.6, l: [0.1, -0.2, 0.82], nod: 0.35 }], [LD.touch, { ...OFFERED, l: [0.1, -0.25, 0.8], nod: 0.4 }], [LD.touch + 0.6, EASY], [LD.raise - 0.4, EASY], [LD.raise, ONE_UP], [LD.bring, ONE_UP], [LD.land - 0.05, ONE_DOWN], [LD.calm, ONE_DOWN], [LD.calm + 0.5, OFFERED], [LD.end - 0.4, OFFERED], [LD.end, EASY]]);
  const away = t >= LD.touch && t < LD.broke;
  // (Another world, a long way over this one: see moves7.ts.)
  const RY = g0 + 140;
  const Y = away ? RY : g0;
  if (away) stand(PX(d), PZ(d), c.yaw, RY - ground(PX(d), PZ(d)));
  const py = away ? RY : p.y;
  const cam = (da: number, ea: number, ya: number, db: number, eb: number, yb: number, fov = 0, roll = 0) => {
    if (away) return camAt(PX(da, ea), RY + ya, PZ(da, ea), PX(db, eb), RY + yb, PZ(db, eb), fov, roll);
    const o = eye(da, ea, ya, 0.6);
    camAt(o.x, o.y, o.z, PX(db, eb), g0 + yb, PZ(db, eb), fov, roll);
  };
  // ---- It falls, and takes its time about it.
  if (t >= READ.go && t < LD.touch) {
    slow(0.02);
    dark(lerp(0.62, 0.9, seg(READ.go, LD.touch)), '#120106');
    const f = easeIn(seg(LD.let, LD.touch));
    const y = lerp(h.y, ground(h.x, h.z) + 0.12, f);
    prop(0, 'orb', h.x, y, h.z, 0.1, 1, PALE);
    if (tick(16)) card({ tile: 'light', x: h.x, y: y + 0.15, z: h.z, size: 0.35, life: 0.5, color: RED, hot: 0.8 });
    beats(LD.let, LD.touch, 3, (i) => sound('drum', p.x, p.z, 80, 0.5 + 0.2 * i));
    camAt(h.x + (PX(1.5, 0.9) - PX(0)), y + 0.3, h.z + (PZ(1.5, 0.9) - PZ(0)), h.x, y + 0.08, h.z, -8, lerp(0, 0.08, f));
    key(3, '#ffdcdc', 7);
  }
  // ---- The other side of it. Still water; no wind; and a black moon.
  const M = { d: 27, y: 27, r: 27 };
  const fill = sm(seg(LD.lift + 0.3, LD.full));
  if (on(LD.touch)) {
    flash(0.5);
    sound('boom', p.x, p.z, 200, 1);
    sound('shimmer', p.x, p.z, 200, 1);
  }
  if (away) {
    dark(t > LD.raise - 0.25 && t < LD.bring - 0.12 ? 0.5 : 0.84, '#140004');
    slow(0.02);
    blaze(1);
    prop(1, 'realm', c.ax, RY, c.az, 110, 1, RED);
    const m = prop(2, 'moon', PX(M.d), RY + M.y + 0.4 * Math.sin(t), PZ(M.d), M.r * (1 + 0.05 * fill), 1, RED);
    m.k = 1 - fill;
    m.h = 0.12 * fill;
    m.m = 0.55;
    for (let i = 0; i < 4; i++) if (on(LD.touch + 0.02 + i * 0.16)) floor('ring', h.x, h.z, 5, 1.6, { y: RY + 0.08, grow: 14, color: i % 2 ? PALE : RED, hot: 0.8 });
    if (t < LD.lift + 0.4 && tick(2.5)) floor('ripples', PX(d), PZ(d), 2.2, 1.1, { y: RY + 0.06, color: RED, grow: 2.4, hot: 0.7 });
  }
  // ---- A drop out of each of them, and another, up to it.
  const count = Math.max(1, c.victims.length);
  if (t > LD.lift && t < LD.full + 0.2) {
    for (let i = 0; i < 26; i++) {
      const v = c.victims[i % count];
      const q = ((t - LD.lift) * (0.42 + 0.1 * rnd(i, 1)) + rnd(i, 2)) % 1;
      if (t - LD.lift < q * 2) continue;
      const [x, y, z] = v ? [vx(v), midY(v), vz(v)] : [c.ax, RY + 1, c.az];
      const w = q * q;
      prop(6 + i, 'orb', lerp(x, PX(M.d - 9), w) + Math.sin(i * 2 + q * 4) * 1.4 * q * (1 - q) * 4, lerp(y, RY + M.y, w * 0.7 + 0.3 * q), lerp(z, PZ(M.d - 9), w) + Math.cos(i * 2 + q * 4) * 1.4 * q * (1 - q) * 4, 0.3 + 0.35 * q, Math.min(1, q * 8), i % 3 ? RED : PALE);
    }
    beats(LD.lift, LD.full, 8, (i) => {
      sound('drum', p.x, p.z, 120, 0.7 + 0.04 * i);
      punch(0.1 + 0.03 * i);
      shake(0.12 + 0.05 * i);
      each((v) => {
        chip(v, 0.03);
        card({ tile: 'light', x: vx(v), y: midY(v), z: vz(v), size: 2.2, life: 0.35, hot: 0.8, color: RED });
      });
    }, 1.35);
  }
  if (on(LD.lift)) {
    sound('rumble', p.x, p.z, 200, 0.8);
    sound('cast_dark', p.x, p.z, 200, 1);
  }
  if (on(LD.full)) {
    sound('clang_big', p.x, p.z, 200, 1);
    sound('thunder', p.x, p.z, 200, 1);
    flash(0.25);
    shake(0.9);
    punch(0.5);
    light(PX(M.d - 12), RY + 18, PZ(M.d - 12), 14, 70, 0.8, RED);
    for (let i = 0; i < 3; i++) floor('ring', c.ax, c.az, 6, 1, { y: RY + 0.07, grow: 9 + 3 * i, color: i % 2 ? PALE : RED, hot: 0.9 });
  }
  // ---- The moon's a scabbard.
  const LONG = 40;
  const far = Math.hypot(M.d, M.y);
  const [ux, uy] = [M.d / far, M.y / far];
  if (t > LD.point - 0.1 && t < LD.calm + 0.9) {
    // (How far its point has still to go.)
    const togo = t < LD.bring ? lerp(far - 8, 11, sm(seg(LD.point, LD.bring - 0.1))) : t < LD.land ? lerp(11, 0, easeIn(seg(LD.bring, LD.land))) : -3.2;
    const gone = seg(LD.calm - 0.5, LD.calm + 0.9);
    propTo(3, 'greatblade', PX(ux * (togo + LONG)), Y + uy * (togo + LONG), PZ(ux * (togo + LONG)), PX(ux * togo), Y + uy * togo, PZ(ux * togo), away ? 1.7 : 1.35, 1 - gone, away ? '#fff0f0' : RED).h = c.yaw;
  }
  if (on(LD.point)) sound('charge', p.x, p.z, 260, 1);
  if (t > LD.point && t < LD.bring && tick(9)) {
    shake(0.2 + 0.4 * seg(LD.point, LD.bring));
    floor('ripples', c.ax + 14 * (rnd(n, 1) - 0.5), c.az + 14 * (rnd(n, 2) - 0.5), 2, 0.9, { y: RY + 0.06, color: RED, grow: 2.5, hot: 0.7 });
  }
  if (on(LD.raise - 0.2)) sound('swing', p.x, p.z, 100, 0.8);
  if (on(LD.bring)) {
    sound('swing_heavy', p.x, p.z, 260, 1);
    lines(1);
  }
  // ---- One line, and nothing. (Even the sound's gone.)
  if (on(LD.land)) {
    impact(0.2);
    flash(0.6);
  }
  if (t >= LD.land && t < LD.broke) {
    dark(1, '#000000');
    const k = seg(LD.land, LD.broke);
    propTo(4, 'beam', PX(3, -60), RY + 1.4, PZ(3, -60), PX(3, 60), RY + 1.4, PZ(3, 60), 0.1 + 0.9 * easeIn(k), 1, k > 0.8 ? '#ffffff' : RED).m = 2;
    if (on(LD.broke - 0.35)) sound('block', p.x, p.z, 100, 1);
    if (on(LD.broke - 0.2)) sound('block', p.x, p.z, 100, 1);
  }
  // ---- That world goes like a window; and it's all still there in this one.
  if (on(LD.broke)) {
    sound('explosion', c.ax, c.az, 300, 1);
    sound('boom', c.ax, c.az, 300, 1);
    sound('finisher', c.ax, c.az, 300, 1);
    sound('thunder', c.ax, c.az, 300, 1);
    impact(0.16);
    felt(1.4);
    flash(0.8);
    crater(c.ax, c.az, 9);
    crush(c.ax, c.az, 22);
    pillar(c.ax, c.az, 14, 120, 1.6, RED);
    for (let i = 0; i < 6; i++) shock(c.ax, c.az, 24 + 16 * i, 1, 0.07 * i, i % 2 ? PALE : RED);
    for (let i = 0; i < 18; i++) splash(c.ax + Math.sin(i * 0.7) * (5 + (i % 4) * 4), c.az + Math.cos(i * 0.7) * (5 + (i % 4) * 4), 4.4, 15);
    sparks(c.ax, g0 + 3, c.az, 90, 26, { life: 1.8, size: 0.55, color: PALE, fadeTo: RED, gravity: 9, drag: 0.7 }, true);
    light(c.ax, g0 + 8, c.az, 28, 120, 1, RED);
    each((v, i) => {
      finish(v, 0.6);
      fling(v, c.ax, c.az, 12 + 6 * rnd(i, 60), 15 + 6 * rnd(i, 61));
    });
    // (Wherever they'd got to: nobody's too far off for it.)
    for (const u of st.sim.units.filter((o) => o.team === 1 && o.state !== 'dead' && !c.victims.some((v) => v.u === o)).slice(0, 24)) splash(u.x, u.z, 3, 9);
  }
  if (t >= LD.broke) {
    const k = seg(LD.broke, LD.broke + 1.1);
    slow(lerp(0.12, 0.7, seg(LD.broke + 0.6, LD.calm)));
    dark(0.66 * (1 - sm(seg(LD.calm, LD.end - 0.6))), '#2a0208');
    if (k < 1) {
      const s = prop(5, 'shards', c.ax, g0 + 8, c.az, 26, 1 - k * k, RED);
      s.h = easeOut(k);
      prop(2, 'dome', c.ax, g0, c.az, lerp(4, 58, easeOut(k)), 0.7 * (1 - k), RED);
    }
    for (let i = 0; i < 12; i++) if (on(LD.broke + 0.12 + 0.05 * i)) {
      const a = i * 2.4;
      const r = 9 + i * 1.7;
      const [x, z] = [c.ax + Math.sin(a) * r, c.az + Math.cos(a) * r];
      splash(x, z, 4, 13);
      heave(x, z, 3.4, 3);
      shake(0.6);
      sound('hit_heavy', x, z, 160, 0.6);
    }
    if (t < LD.end - 0.8 && tick(24)) rain(c.ax, c.az, 26, n);
  }
  // ---- Flowers come up where it fell.
  if (t > LD.calm - 0.3 && t < LD.end - 0.03) {
    const f = prop(5, 'blossom', c.ax, g0, c.az, 17, sm(seg(LD.calm - 0.3, LD.flower + 0.4)) * (1 - seg(LD.end - 0.5, LD.end - 0.03)), RED);
    f.h = 9;
    f.m = t * 0.25;
    for (let i = 0; i < 32; i++) {
      const at = LD.calm + 0.045 * i;
      if (t < at) break;
      const a = i * 2.4 + 0.5;
      const r = 0.9 + 1.25 * Math.sqrt(i);
      const [x, z] = [PX(d + 1.4 + Math.cos(a) * r), PZ(d + 1.4 + Math.cos(a) * r)];
      const [fx, fz] = [x + PX(0, Math.sin(a) * r) - PX(0), z + PZ(0, Math.sin(a) * r) - PZ(0)];
      const k = easeOut(seg(at, at + 0.5)) * (1 - seg(LD.end - 0.4, LD.end));
      if (k <= 0) continue;
      const b = prop(6 + i, 'bloom', fx, ground(fx, fz) + 0.3 + 0.35 * rnd(i, 8), fz, (0.42 + 0.3 * rnd(i, 9)) * k, 0.8, i % 3 ? DEEP : RED);
      b.h = i % 2 ? 5 : 7;
      b.nx = i;
      b.nz = 0.12;
      b.k = k;
      b.m = 0.35 * (1 - k);
      if (on(at) && i % 3 === 0) sound('shimmer', fx, fz, 60, 0.25);
    }
  }
  // (And there's the one drop, back again.)
  if (t > LD.calm + 0.8 && t < LD.end - 0.2) {
    const k = easeOut(seg(LD.calm + 0.8, LD.calm + 1.7));
    prop(0, 'orb', h.x, lerp(h.y + 5, h.y + 0.1, k) + 0.03 * Math.sin(t * 4), h.z, 0.1 * (1 - seg(LD.end - 0.7, LD.end - 0.2)), 1, PALE);
    light(h.x, h.y, h.z, 1.4, 4, 0.08, RED);
    if (on(LD.calm + 1.65)) sound('shimmer', p.x, p.z, 60, 0.8);
  }

  // ---- Them: standing about on the water; up off it; and they can see it coming.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    if (t >= LD.broke) return;
    const dist = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = away ? 1.6 * Math.sqrt(i) + (i ? 0.8 : 0) : dist;
    const a = away ? i * 2.4 : Math.atan2(v.hx - c.ax, v.hz - c.az);
    const [x, z] = [c.ax + Math.sin(a) * r, c.az + Math.cos(a) * r];
    const up = (1.6 + 2.2 * rnd(i, 5)) * sm(seg(LD.lift + 0.08 * (i % 5), LD.full)) + 0.15 * Math.sin(t * 1.7 + i) * seg(LD.lift, LD.full);
    const y = away ? RY + up : g0;
    hold(v, x, y, z);
    if (v.big && away) Object.assign(v, { held: true, flat: false, x, y, z });
    v.u.yaw = t < LD.lift ? Math.atan2(p.x - x, p.z - z) + (away ? 1.2 * Math.sin(t * 2 + i * 2) : 0) : c.yaw + 0.3 * Math.sin(i * 3);
    if (v.big) return;
    v.look = away && t < LD.lift ? 0.8 * Math.sin(t * 5 + i * 2) : 0;
    v.stance = flow(t, [[0, WARY], [LD.lift, WARY], [LD.lift + 0.5, { ...HUNG, lean: -0.2 }], [LD.point, { ...HUNG, nod: -0.6 }], [LD.end, { ...HUNG, nod: -0.6 }]]);
  });

  // ---- The shots.
  if (t < LD.touch) return;
  if (t < LD.touch + 0.9) {
    // Straight up from it: rings, going out for ever.
    const k = easeOut(seg(LD.touch, LD.touch + 0.9));
    cam(d - 1, 0.6, lerp(5, 17, k), d + 2, 0, 0, 10, lerp(-0.1, 0.05, k));
    key(3, '#ffdcdc', 24);
  } else if (t < LD.lift + 1.2) {
    // Where they've got to.
    const k = sm(seg(LD.touch + 0.9, LD.lift + 1.2));
    cam(d - lerp(4.4, 6.6, k), lerp(3.2, 2.4, k), lerp(1.3, 1.7, k), lerp(4, 8, k), 0, lerp(5, 9, k), 24, 0);
    key(3.4, '#ffdcdc', 20);
  } else if (t < LD.full - 0.1) {
    // In among them, going up.
    const k = seg(LD.lift + 1.2, LD.full - 0.1);
    cam(lerp(-7, -8.5, k), lerp(-4.5, -3, k), lerp(0.7, 1.5, k), 4, 0, lerp(5.5, 9, k), 20, lerp(-0.07, 0, k));
    key(3, '#ffdcdc', 20);
  } else if (t < LD.raise - 0.25) {
    // The moon, full; and out of the middle of it...
    const k = sm(seg(LD.full - 0.1, LD.raise - 0.25));
    cam(lerp(-13, -10, k), lerp(1.5, 0.5, k), 1.2, 12, 0, lerp(15, 13, k), 26, 0.02);
    key(3, '#ffdcdc', 22);
  } else if (t < LD.bring - 0.12) {
    // You.
    const k = seg(LD.raise - 0.25, LD.bring);
    cam(d + lerp(3.6, 3, k), lerp(-1.9, -1.4, k), 0.9, d, 0, 2.05, 4, lerp(0.06, 0.02, k));
    key(5, '#ffdcdc', 9);
  } else if (t < LD.land) {
    // And down.
    const k = seg(LD.bring - 0.12, LD.land);
    cam(lerp(-15, -13, k), -13, 3, 4, 0, lerp(9, 5, k), 24, -0.05);
    key(3, '#ffdcdc', 26);
  } else if (t < LD.broke) {
    cam(-14, -4, 2.2, 3, 0, 1.6, 10, 0);
  } else if (t < LD.calm - 0.3) {
    const k = easeOut(seg(LD.broke, LD.calm - 0.3));
    cam(lerp(-24, -34, k), lerp(-14, -22, k), lerp(5, 14, k), 4, 0, lerp(11, 13, k), 26, lerp(-0.07, 0, k));
    key(2.2, '#ffdcdc', 50);
  } else {
    // What's left: you, and all that red.
    const k = sm(seg(LD.calm - 0.3, LD.end));
    const o = eye(d + lerp(7, 3.4, k), lerp(4, 1.7, k), p.y - g0 + lerp(3.4, 1.8, k), 0.6);
    camAt(o.x, o.y, o.z, lerp(p.x, h.x, 0.4), py + lerp(1.2, 1.6, k), lerp(p.z, h.z, 0.4), lerp(10, -2, k), 0);
    key(9, '#ffe6dc', 13);
  }
}
defineMove('blood.last', 'Blood Draw', last, LD.end, 30, 16, 60);
setBlast('blood.last', 75);
