/* The Long Second: Chrono Lock coming in on Skyfang Drake (see duets.ts). The drakes are nearly down when time stops, for everybody but
   the one who stopped it; who has all day. (spellcuts4.ts leaves things where this finds them; drakeway.ts the way the drakes go;
   props35.ts lightning that isn't going anywhere.) */
import * as THREE from 'three';
import { act, apart, aside, bareHands, bolt, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, march, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { drakeway, END, OFF, PACE, THICK } from './drakeway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { FLAT, stage, WARY } from './moves8';
import { floor } from './spells';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const BLUE = '#4fc8ff';
const CORE = '#eafaff';
const BRASS = '#ffcf6a';
const STORM = '#08081c';

/** Skyfang Drake's own: when the drakes left the ring, when they'd have been down, and when this comes in. */
const [LEFT, DOWN, CAME] = [12.6, 14.93, 14.25];

export const LS = {
  stop: 0.4, // everything
  look: 1.25, // but one
  walk: 2.35, // up on a drake's back, along it
  touch: 4.3, // a finger, to a bolt
  turn: 4.95, // and round it goes
  more: [5.65, 6.1, 6.55, 7.0],
  all: 7.45, // and all the rest of them
  back: 8.75, // whoever did it has their back to it
  snap: 9.62,
  blow: 9.9,
  clear: 11.05,
  late: 11.15, // there's one left
  flick: 12.0,
  end: 13.1,
};

const CALLING: Partial<Stance> = { drop: 0.3, lean: 0.35, r: [-0.2, -0.3, 0.9], l: [0.45, -0.6, -0.3], rf: [-0.45, 0, 0.4], lf: [0.42, 0, -0.4], nod: -0.3 };
const STOPPED: Partial<Stance> = { drop: 0.1, lean: -0.05, r: [-0.12, 0.35, 0.9], rp: 1, l: [0.42, -0.8, 0.0], rf: [-0.38, 0, 0.18], lf: [0.38, 0, -0.18], nod: -0.2 };
const EASY: Partial<Stance> = { drop: 0.03, lean: -0.04, r: [-0.34, -0.86, 0.08], l: [0.55, -0.35, 0.12], rf: [-0.3, 0, 0.08], lf: [0.3, 0, -0.1], nod: -0.35 };
const STROLLED: Partial<Stance> = { drop: 0, walk: 1, rs: 0.8, ls: 0.8, r: [-0.34, -0.84, 0.05], l: [0.34, -0.84, 0.05], nod: -0.05 };
const REACHED: Partial<Stance> = { drop: 0.05, lean: 0.08, twist: 0.35, r: [-0.05, 0.3, 0.95], l: [0.4, -0.84, 0.0], rf: [-0.32, 0, 0.18], lf: [0.32, 0, -0.16], nod: -0.15 };
const PUSHED: Partial<Stance> = { ...REACHED, lean: 0.14, twist: 0.7, r: [0.3, 0.1, 0.92], nod: 0.05 };
const SHOVED: Partial<Stance> = { drop: 0.2, lean: 0.3, r: [-0.2, 0.15, 0.95], l: [0.2, 0.15, 0.95], rp: 0.9, lp: 0.9, rf: [-0.4, 0, -0.4], lf: [0.36, 0, 0.35], nod: -0.1 };
const TIPPED: Partial<Stance> = { drop: 0.03, lean: -0.1, r: [-0.3, 0.9, 0.35], l: [0.5, -0.7, -0.2], rf: [-0.28, 0, 0.1], lf: [0.3, 0, -0.1], nod: -0.5 };
const KICKED: Partial<Stance> = { drop: 0.02, lean: -0.3, r: [-0.7, -0.2, 0.3], l: [0.7, 0, 0.3], rf: [-0.05, -0.05, 0.95], lf: [0.12, 0, -0.1], hang: 0, nod: 0 };
const TURNED_AWAY: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.84, 0.06], l: [0.36, -0.84, 0.06], rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.08], nod: 0.18 };
const FINGERS: Partial<Stance> = { ...TURNED_AWAY, r: [-0.5, 0.35, 0.55], nod: 0.05 };
const SNAPPED: Partial<Stance> = { ...FINGERS, r: [-0.52, 0.2, 0.6], nod: 0.12 };
const BRACED: Partial<Stance> = { drop: 0.22, lean: 0.2, r: [-0.4, 0.05, 0.6], l: [0.5, -0.6, 0.2], rf: [-0.5, 0, 0.2], lf: [0.5, 0, -0.2], nod: 0.3 };
const NOTICED: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.84, 0.06], l: [0.55, -0.35, 0.1], rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.08], nod: -0.1, look: -0.75 };
const DRAWN: Partial<Stance> = { ...NOTICED, twist: -0.3, look: -0.5, r: [-0.6, 0.25, 0.3] };
const FLICKED: Partial<Stance> = { ...NOTICED, twist: -0.35, look: -0.5, r: [-0.75, 0.35, 0.6] };

/** Where the four that are seen being moved are: about the middle of them all (on from the caster, to the left, up), and how whoever's
    doing it goes about it. */
const FOUR: { d: number; e: number; h: number; how: Partial<Stance>; first: Partial<Stance> }[] = [
  { d: -7, e: 8, h: 8.5, how: SHOVED, first: { ...SHOVED, lean: 0.1, r: [-0.2, 0.15, 0.6], l: [0.2, 0.15, 0.6] } },
  { d: 6, e: -9, h: 12, how: TIPPED, first: { ...TIPPED, r: [-0.3, 0.6, 0.5], nod: -0.3 } },
  { d: 10, e: 7, h: 6, how: KICKED, first: { ...KICKED, lean: -0.05, rf: [-0.2, 0, -0.5] } },
  { d: -7, e: 3.5, h: 0, how: PUSHED, first: REACHED },
];
const COUNT = 17;
const dw = new THREE.Vector3();
const db = new THREE.Vector3();

/**
 * The Long Second (13.1 s, after 14.25 s of Skyfang Drake). The drakes are coming down. A hand goes up: and they aren't. Nothing is; the
 * lightning stands in the air like glass. The one who did it has a look round, walks out along a drake's back, puts a finger to the
 * nearest bolt, and turns it. Then another. A shove, a tap, a kick; and when they've finished there isn't one that isn't pointed
 * at the same spot. They go and stand where they were, and turn their back, and snap their fingers. There's one left over.
 */
function longsecond() {
  const { c, t, sx, cz, tick, n } = stage();
  // (Where Skyfang Drake has them chained: thrown clear of the caster.)
  const f0 = c.victims[0];
  const [fx0, fz0] = [f0 ? f0.hx : c.ax, f0 ? f0.hz : c.az];
  const D0 = Math.max(4, Math.hypot(fx0 - c.px, fz0 - c.pz));
  const far = Math.max(0, 8.6 - D0);
  const [mx, mz] = [fx0 + sx * far, fz0 + cz * far];
  const D = D0 + far;
  const FX = (d: number, e = 0) => mx + sx * d + cz * e;
  const FZ = (d: number, e = 0) => mz + cz * d - sx * e;
  c.mem[1] ??= ground(mx, mz);
  const gR = c.mem[1];
  const lens = (d: number, e: number, h: number, low = 0.8) => ({ x: FX(d, e), y: Math.max(ground(FX(d, e), FZ(d, e)) + low, gR + h), z: FZ(d, e) });
  const [bX, bY, bZ] = [FX(4), gR + 38, FZ(4)];
  c.color = t > LS.stop && t < LS.snap ? BRASS : BLUE;
  c.core = CORE;
  bareHands();
  /** How far time's stopped (0..1); and what Skyfang Drake's clock says. */
  const held = t < LS.snap ? sm(seg(0.12, LS.stop)) : 1 - seg(LS.snap, LS.snap + 0.06);
  const u = seg(0, LS.stop);
  const T = t < LS.snap ? CAME + LS.stop * (u - (u * u) / 2) : lerp(CAME + LS.stop / 2, DOWN, easeIn(seg(LS.snap, LS.blow)));
  slow(t < LS.blow ? (held > 0.5 ? 0.0001 : 0.03) : t < LS.end - 0.9 ? 0.05 : 0.4);
  if (t < LS.end - 0.3) apart();
  const after = sm(seg(LS.clear - 0.2, LS.end - 0.5));
  dark(t < LS.blow ? lerp(0.7, 0.5, held) : 0.62 * (1 - after), STORM);
  drain(0.82 * held);

  // ---- The drakes.
  const along = (i: number, back: number) => {
    const f = OFF[i] + PACE * (T - LEFT) + (END[i] - 5 - OFF[i] - PACE * (DOWN - LEFT)) * seg2(T, LEFT, DOWN) ** 2 - back;
    const p = drakeway(i, f, dw, db);
    return { x: bX + cz * p.x + sx * p.z, y: bY + p.y, z: bZ - sx * p.x + cz * p.z, ux: cz * db.x + sx * db.z, uy: db.y, uz: -sx * db.x + cz * db.z, f };
  };
  if (t < LS.blow) for (let i = 0; i < 2; i++) {
    const h = along(i, 0);
    const near = along(i, 9);
    const pr = propTo(5 + i, 'serpent', bX, bY, bZ, near.x, near.y + 5, near.z, THICK, 1, BLUE);
    Object.assign(pr, { nx: sx, nz: cz, h: h.f, m: i, k: 40 + T });
    if (held < 0.5) sparks(h.x, h.y, h.z, 3, 6, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: BLUE, drag: 4 });
  }
  if (t < LS.blow + 0.05) prop(0, 'cloud', bX, bY, bZ, 24, 0.9, STORM).h = 0.24;

  // ---- The bolts.
  const AIM = { x: FX(0), y: gR + 1.1, z: FZ(0) };
  /** Each: its middle, the way it was going, how long, and when it's turned. (0: by the drake's back; 1 to 4: the ones that are seen.) */
  const seatOf = (i: number) => {
    if (i === 0) {
      const p = along(0, 38);
      const o = along(0, 39);
      const l = Math.hypot(p.x - o.x, p.z - o.z) || 1;
      return { x: p.x + ((p.x - o.x) / l) * 1.25 + p.ux, y: p.y + p.uy + 2.35, z: p.z + ((p.z - o.z) / l) * 1.25 + p.uz, long: 4.6, r: 0.26, at: LS.turn };
    }
    if (i <= 4) {
      const f = FOUR[i - 1];
      const l = Math.hypot(f.d, f.e);
      const y = f.h ? gR + f.h : ground(FX(f.d, f.e), FZ(f.d, f.e));
      return { x: FX(f.d * (1 - 1.15 / l), f.e * (1 - 1.15 / l)), y: y + [1.35, 2.35, 1.1, 1.35][i - 1], z: FZ(f.d * (1 - 1.15 / l), f.e * (1 - 1.15 / l)), long: 4.4, r: 0.26, at: LS.more[i - 1] + 0.2 };
    }
    const a = i * 2.4;
    const r = 9 + 7 * rnd(i, 61);
    return { x: FX(Math.cos(a) * r, Math.sin(a) * r), y: gR + 6 + 15 * rnd(i, 62), z: FZ(Math.cos(a) * r, Math.sin(a) * r), long: 7 + 4 * rnd(i, 63), r: 0.45, at: LS.all + 0.12 + 0.052 * (i - 5) };
  };
  if (t < LS.blow - 0.02) for (let i = 0; i < COUNT; i++) {
    const b = seatOf(i);
    const [ax, ay, az] = [AIM.x - b.x, AIM.y - b.y, AIM.z - b.z];
    const al = Math.hypot(ax, ay, az) || 1;
    // (It was going anywhere at all.)
    const w = rnd(i, 64) * TAU;
    const [wx, wy, wz] = i === 0 ? [sx * 0.6 + cz * 0.75, 0.3, cz * 0.6 - sx * 0.75] : i <= 4 ? [Math.sin(c.yaw + 1.9 * i) * 0.9, 0.35, Math.cos(c.yaw + 1.9 * i) * 0.9] : [Math.sin(w), -0.9 + 1.3 * rnd(i, 65), Math.cos(w)];
    const q = seg(b.at, b.at + (i <= 4 ? 0.24 : 0.3));
    // (Round it swings, a little past, and back.)
    const k = q <= 0 ? 0 : q >= 1 ? 1 : 1 - (1 - q) ** 2 * Math.cos(q * 5);
    let [x, y, z] = [lerp(wx, ax / al, k), lerp(wy, ay / al, k), lerp(wz, az / al, k)];
    const l = Math.hypot(x, y, z) || 1;
    [x, y, z] = [x / l, y / l, z / l];
    const go = easeIn(seg(LS.snap + 0.02, LS.blow - 0.03));
    const near = 1 - go * 0.96;
    const [px, py, pz] = [lerp(AIM.x, b.x, near), lerp(AIM.y, b.y, near), lerp(AIM.z, b.z, near)];
    const grow = seg(0.1 + 0.2 * rnd(i, 66), 0.2 + 0.2 * rnd(i, 66));
    const s = propTo(10 + i, 'stillbolt', px - x * b.long * 0.5, py - y * b.long * 0.5, pz - z * b.long * 0.5, px + x * b.long * 0.5, py + y * b.long * 0.5, pz + z * b.long * 0.5, b.r * (1 + 0.8 * go), grow, BLUE);
    s.m = i;
    s.k = Math.max(0.8 * (1 - seg(b.at + 0.1, b.at + 0.7)) * (q > 0 ? 1 : 0), q >= 1 ? 0.25 : 0, t > LS.snap ? 1 : 0);
    if (on(b.at)) {
      sound(i % 3 ? 'tap' : 'chain', b.x, b.z, 150, i <= 4 ? 1 : 0.6);
      if (i <= 4) sound('shimmer', b.x, b.z, 120, 0.5);
      card({ tile: 'compass', x: b.x, y: b.y, z: b.z, size: i > 4 ? 3 : 0.9, grow: 1.6, life: 0.4, spin: 5, hot: 0.5, color: BRASS });
    }
  }
  if (t < LS.stop - 0.1 && tick(24)) for (let i = 0; i < 2; i++) {
    // (Going, while it's going.)
    const a = rnd(n, i) * TAU;
    bolt(FX(Math.cos(a) * 12, Math.sin(a) * 12), gR + 10 + 14 * rnd(n, i + 3), FZ(Math.cos(a) * 12, Math.sin(a) * 12), FX(Math.cos(a + 1) * 9, Math.sin(a + 1) * 9), gR + 5 + 12 * rnd(n, i + 5), FZ(Math.cos(a + 1) * 9, Math.sin(a + 1) * 9), 0.12, 0.1, CORE);
  }

  // ---- The clock: on the ground, round everybody.
  if (t > LS.stop - 0.15 && t < LS.blow) {
    const ticks = [LS.turn, ...LS.more.map((m) => m + 0.2)].reduce((k, m) => k + easeOut(seg(m, m + 0.12)), 0) + 6 * easeOut(seg(LS.all + 0.1, LS.all + 0.85));
    const f = prop(1, 'clock', FX(0), 0, FZ(0), 14, 1, BRASS);
    f.h = easeOut(seg(LS.stop - 0.15, LS.stop + 0.35));
    f.m = c.yaw - (1 - ticks / 11) * TAU * (11 / 12);
    f.k = c.yaw - (1 - ticks / 11) * 0.5;
  }
  if (on(LS.stop - 0.1)) {
    frame(0.05, '#fff3c4');
    flash(0.4);
    shake(0.6);
    const [x, z] = [st.p.x, st.p.z];
    shock(x, z, 60, 0.7, 0, BRASS);
    shock(x, z, 36, 0.6, 0.06, '#ffffff', 'ring');
    sound('drum', x, z, 200, 1);
    sound('clang_big', x, z, 200, 0.6);
    // What was in the air's still in it.
    for (let i = 0; i < 70; i++) {
      const [a, r] = [rnd(i, 1) * TAU, 2 + 18 * Math.sqrt(rnd(i, 2))];
      const [gx, gz] = [FX(Math.cos(a) * r, Math.sin(a) * r), FZ(Math.cos(a) * r, Math.sin(a) * r)];
      card({ tile: i % 3 ? 'debris' : 'glint', smoke: i % 3 > 0, x: gx, y: ground(gx, gz) + 0.3 + 7 * rnd(i, 3) ** 1.5, z: gz, size: i % 3 ? 0.18 + 0.4 * rnd(i, 4) : 0.4, life: LS.snap - LS.stop + 0.1, hold: 0.97, color: i % 3 ? '#4a4450' : CORE });
    }
  }
  // (It's ticking, but only for one of us.)
  for (let i = 0; i < 3; i++) if (on(1.5 + i * 0.9)) sound('tap', st.p.x, st.p.z, 60, 0.35);

  // ---- What they stand on, to get at the high ones: what was thrown up.
  FOUR.forEach((f, i) => {
    if (!f.h || t < LS.stop || t > LS.blow - 0.1) return;
    const p = prop(7 + i, 'island', FX(f.d, f.e), gR + f.h, FZ(f.d, f.e), 0.95, 1, BRASS);
    Object.assign(p, { h: 0, m: i * 2, nx: 0.06 * (i - 1), nz: 0.05 });
  });

  // ---- The caster.
  const at = LS.more.reduce((k, m, i) => (t >= m ? i + 1 : k), 0);
  const walked = seg(LS.walk, LS.touch - 0.15);
  let dir = c.yaw;
  if (t < LS.walk) stand(c.px, c.pz, c.yaw);
  else if (t < LS.more[0]) {
    const b = lerp(46, 38, walked);
    const [p, o] = [along(0, b), along(0, b + 0.6)];
    dir = Math.atan2(p.x - o.x, p.z - o.z);
    const s = THICK * 1.12;
    const [x, z] = [p.x + p.ux * s, p.z + p.uz * s];
    stand(x, z, dir, p.y + p.uy * s - ground(x, z));
    if (walked > 0 && walked < 1) march(8 * walked * 0.8);
  } else if (t < LS.all) {
    const f = FOUR[at - 1];
    const [x, z] = [FX(f.d, f.e), FZ(f.d, f.e)];
    stand(x, z, Math.atan2(AIM.x - x, AIM.z - z), f.h ? gR + f.h - ground(x, z) : 0);
  } else {
    const back = t < LS.blow + 0.25 ? Math.PI : 0;
    stand(c.px, c.pz, c.yaw + (t < LS.late - 0.1 ? back : -0.35));
  }
  const line: Beat[] = [[0, CALLING], [0.14, CALLING], [LS.stop - 0.12, STOPPED], [LS.look + 0.1, STOPPED], [LS.look + 0.5, EASY], [LS.walk, STROLLED, 'cut'], [LS.touch - 0.15, STROLLED], [LS.touch + 0.2, REACHED], [LS.turn - 0.04, REACHED], [LS.turn + 0.18, PUSHED]];
  LS.more.forEach((m, i) => line.push([m, FOUR[i].first, 'cut'], [m + 0.14, FOUR[i].first], [m + 0.26, FOUR[i].how]));
  line.push([LS.all, TURNED_AWAY, 'cut'], [LS.snap - 0.62, TURNED_AWAY], [LS.snap - 0.3, FINGERS], [LS.snap - 0.05, FINGERS], [LS.snap, SNAPPED], [LS.blow, SNAPPED], [LS.blow + 0.14, BRACED], [LS.clear - 0.2, BRACED], [LS.late, NOTICED, 'cut'], [LS.late + 0.45, NOTICED], [LS.flick - 0.18, DRAWN], [LS.flick - 0.06, DRAWN], [LS.flick, FLICKED], [LS.flick + 0.4, FLICKED], [LS.end - 0.15, EASY]);
  pose(flow(t, line));
  if (on(0)) act('Idle', LS.end, true);
  const p = st.p;
  const h = grip();
  if (on(LS.snap)) {
    card({ tile: 'ring', x: h.x, y: h.y, z: h.z, size: 0.4, grow: 5, life: 0.3, hot: 1, color: BRASS });
    card({ tile: 'glint', x: h.x, y: h.y, z: h.z, size: 1.4, life: 0.2, hot: 1, color: '#ffffff' });
    sound('tap', p.x, p.z, 120, 1);
    sound('block', p.x, p.z, 120, 1);
    lines(0.8);
  }

  // ---- Those caught: chained where Skyfang Drake left them, and quite still.
  const S = 27;
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (t >= LS.blow) {
      fell(v, LS.blow, 4, 0.9);
      return;
    }
    let [x, z] = [v.hx, v.hz];
    if (!v.big) {
      let [ox, oz] = f0 ? [v.hx - f0.hx, v.hz - f0.hz] : [0, 0];
      const d = Math.hypot(ox, oz);
      if (i && d < 0.6) [ox, oz] = [Math.sin(i * 2.4) * 1.6, Math.cos(i * 2.4) * 1.6];
      else if (d > 2.6) [ox, oz] = [(ox * 2.6) / d, (oz * 2.6) / d];
      [x, z] = [mx + ox * 1.4, mz + oz * 1.4];
      hold(v, x, ground(x, z), z);
    }
    v.stance = { ...flow(0, [[0, i % 2 ? WARY : FLAT]]), nod: -0.7, look: 0.4 * Math.sin(i * 2) };
    if (i < 8 && t < LS.blow) {
      const pr = prop(S + i, 'shackles', x, ground(x, z), z, v.u.def.scale, 1, BLUE);
      pr.h = 1;
      pr.nx = 0.5 + i * 0.7;
    }
  });
  if (t < LS.look) showAll();
  else if ((t < LS.all && t > LS.walk) || t > LS.late) aside();
  else showAll();

  // ---- And then it isn't stopped.
  if (on(LS.snap)) {
    sound('dive', AIM.x, AIM.z, 200, 1);
    sound('cast_lightning', AIM.x, AIM.z, 200, 1);
    flash(0.25);
    each((v) => chip(v, 0.03));
  }
  if (on(LS.blow)) {
    frame(0.09, '#f2fbff');
    impact(0.22);
    flash(1);
    punch(1.7);
    shake(2.4);
    lines(1);
    crush(AIM.x, AIM.z, 13);
    crater(AIM.x, AIM.z, 7.5);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3 * v.u.def.scale, i % 2 ? BLUE : BRASS);
      fling(v, AIM.x - sx * 2, AIM.z - cz * 2, 7 + (i % 3) * 2, 12 + (i % 2) * 3, 0.12);
    });
    // Every one of them, down the way it was pointed.
    for (let i = 5; i < COUNT; i++) {
      const b = seatOf(i);
      bolt(b.x, b.y, b.z, AIM.x, gR + 0.3, AIM.z, 0.42, 0.3 + 0.03 * (i % 5), i % 2 ? '#ffffff' : CORE);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.2;
      let [x, z] = [AIM.x, AIM.z];
      for (let j = 1; j < 5; j++) {
        const [x2, z2] = [FX(Math.sin(a + (rnd(i, j) - 0.5) * 0.6) * j * 6, Math.cos(a + (rnd(i, j) - 0.5) * 0.6) * j * 6), FZ(Math.sin(a + (rnd(i, j) - 0.5) * 0.6) * j * 6, Math.cos(a + (rnd(i, j) - 0.5) * 0.6) * j * 6)];
        bolt(x, ground(x, z) + 0.3, z, x2, ground(x2, z2) + 0.3, z2, 0.42 - 0.07 * j, 0.4 + 0.06 * j, i % 3 ? CORE : BLUE);
        [x, z] = [x2, z2];
      }
    }
    card({ tile: 'column', x: AIM.x, y: gR, z: AIM.z, size: 15, tall: 5, life: 0.45, face: 'stand', hot: 1, hold: 0.4, color: BLUE, body: 0.4 });
    card({ tile: 'burst', x: AIM.x, y: gR + 2, z: AIM.z, size: 26, grow: 1.7, life: 0.5, hot: 1, color: CORE });
    floor('compass', AIM.x, AIM.z, 30, 1.6, { grow: 1.5, spin: 6, hot: 0.7, color: BRASS });
    floor('crackle', AIM.x, AIM.z, 24, 2.4, { grow: 1.3, alpha: 1, color: BLUE, body: 0.4 });
    shock(AIM.x, AIM.z, 76, 1.1, 0, CORE);
    shock(AIM.x, AIM.z, 48, 1.1, 0.1, BRASS, 'ripples');
    shock(AIM.x, AIM.z, 34, 1.2, 0.05, '#8f8ba6', 'puffRing');
    light(AIM.x, gR + 6, AIM.z, 34, 100, 1.1, CORE);
    for (let i = 0; i < 5; i++) sparks(FX(Math.cos(i * 1.3) * 3), gR + 1, FZ(0, Math.sin(i * 1.3) * 3), 30, 21, { life: 1.3, size: 0.42, color: '#ffffff', fadeTo: i % 2 ? BLUE : BRASS, gravity: 14, drag: 0.4 }, true);
    sound('thunder', AIM.x, AIM.z, 220, 1);
    sound('explosion', AIM.x, AIM.z, 220, 1);
    sound('finisher', AIM.x, AIM.z, 220, 1);
  }
  if (t > LS.blow && t < LS.clear + 0.3) {
    const k = easeOut(seg(LS.blow, LS.blow + 0.9));
    const a = 1 - seg(LS.blow + 0.5, LS.clear + 0.3);
    prop(2, 'dome', AIM.x, gR, AIM.z, 5 + 26 * k, 0.7 * a, BLUE);
    if (tick(14)) {
      const w = rnd(n, 9) * TAU;
      bolt(AIM.x, gR + 4, AIM.z, FX(Math.cos(w) * 26 * k, Math.sin(w) * 26 * k), gR + 2 + 14 * rnd(n, 10), FZ(Math.cos(w) * 26 * k, Math.sin(w) * 26 * k), 0.2, 0.14, CORE);
    }
  }

  // ---- The one that's left.
  if (t > LS.late - 0.2) {
    const yaw = c.yaw - 0.35;
    const [ox, oz] = [Math.sin(yaw), Math.cos(yaw)];
    // (By their right shoulder; and off, over the hill.)
    const go = easeIn(seg(LS.flick, LS.flick + 0.3));
    const [x, z] = [p.x - oz * 1.0 + ox * (0.95 + 26 * go), p.z + ox * 1.0 + oz * (0.95 + 26 * go)];
    const y = up(0.72) + 7 * go;
    const wag = 0.05 * Math.sin((t - LS.late) * 2);
    if (go < 1) {
      const s = propTo(3, 'stillbolt', x - ox * 0.55 + oz * 0.8, y - 0.35 - wag, z - oz * 0.55 - ox * 0.8, x + ox * 0.55 - oz * 0.8, y + 0.35 + wag, z + oz * 0.55 + ox * 0.8, 0.17 + 0.3 * go, 1, BLUE);
      s.m = 1;
      s.k = 0.35 + go;
      light(x, y, z, 1.6, 5, 0.08, BLUE);
    }
    if (on(LS.late + 0.05)) sound('shimmer', p.x, p.z, 60, 0.5);
    if (on(LS.flick)) {
      sound('tap', p.x, p.z, 80, 1);
      sound('cast_lightning', p.x, p.z, 120, 0.7);
      card({ tile: 'glint', x: h.x, y: h.y, z: h.z, size: 1, life: 0.15, hot: 1, color: '#ffffff' });
    }
    if (on(LS.flick + 0.45)) {
      // (Out of the picture; but it lights them.)
      light(p.x + ox * 3, up(1) + 1.5, p.z + oz * 3, 16, 14, 0.3, CORE);
      flash(0.14);
      shake(0.5);
      sound('thunder', p.x, p.z, 200, 0.45);
    }
  }

  // ---- The shots.
  if (t < LS.look) {
    // Wide, the two of them coming down; and hanging there.
    const k = sm(seg(0, LS.look));
    camAt(FX(-15 - 1.5 * k, 23 - 1.2 * k), gR + 13 - 2.5 * k, FZ(-15 - 1.5 * k, 23 - 1.2 * k), FX(2), gR + 16, FZ(2), 22, 0.04 - 0.04 * k);
  } else if (t < LS.walk) {
    // Behind them, small under all of it.
    const k = sm(seg(LS.look, LS.walk));
    const [x, z] = [FX(-D - 3.2 + 0.5 * k, 1.5), FZ(-D - 3.2 + 0.5 * k, 1.5)];
    camAt(x, Math.max(ground(x, z) + 0.6, up(0.32)), z, FX(0), gR + 9.5, FZ(0), 26, 0.02);
    light(p.x - sx * 1.7 + cz * 1.2, up(1.1) + 0.4, p.z - cz * 1.7 - sx * 1.2, 4, 6, 0.08, '#fff0cc');
  } else if (t < LS.touch) {
    // Along its back, and the whole field under.
    const [s, w] = [Math.sin(dir), Math.cos(dir)];
    const k = seg(LS.walk, LS.touch);
    camAt(p.x - s * (4.6 - 0.6 * k) - w * (3.2 - 0.8 * k), up(1.25 - 0.1 * k), p.z - w * (4.6 - 0.6 * k) + s * (3.2 - 0.8 * k), p.x + s * 1.6, up(0.35), p.z + w * 1.6, 14, -0.04);
    key(4.5, '#fff0cc', 9);
  } else if (t < LS.more[0]) {
    // One finger.
    const [s, w] = [Math.sin(dir), Math.cos(dir)];
    const k = sm(seg(LS.touch, LS.more[0]));
    camAt(p.x + s * (2.5 - 0.3 * k) - w * (2.1 - 0.4 * k), up(1.05), p.z + w * (2.5 - 0.3 * k) + s * (2.1 - 0.4 * k), p.x + s * 0.7, up(0.96), p.z + w * 0.7, 2, 0.03);
    key(5, '#fff0cc', 7);
  } else if (t < LS.all) {
    // And a shove; and a tap; and a kick; and a nudge.
    const f = FOUR[at - 1];
    const k = seg(LS.more[at - 1], LS.more[at - 1] + 0.45);
    const yaw = p.yaw + [2.2, -1.1, 1.25, -2.3][at - 1] + 0.1 * k;
    const far2 = [4.6, 4.2, 4.4, 4.2][at - 1] - 0.3 * k;
    const x = p.x + Math.sin(yaw) * far2;
    const z = p.z + Math.cos(yaw) * far2;
    const y = Math.max(ground(x, z) + 0.6, up([0.35, 0.15, 0.6, 0.9][at - 1]));
    const [lx, lz] = [Math.sin(p.yaw) * 0.6, Math.cos(p.yaw) * 0.6];
    camAt(x, y, z, p.x + lx, up(f.how === TIPPED ? 0.95 : 0.72), p.z + lz, 10, [-0.08, 0.1, -0.05, 0.06][at - 1]);
    key(5, '#fff0cc', 9);
  } else if (t < LS.back) {
    // From straight over them: a clock, and every hand on it says the same.
    const k = sm(seg(LS.all, LS.back));
    camAt(FX(-7 + 1.5 * k, 2), gR + 31 - 5 * k, FZ(-7 + 1.5 * k, 2), FX(0.4), gR + 2, FZ(0.4), 20, 0.12 * (1 - k));
    light(FX(0), gR + 6, FZ(0), 5, 26, 0.08, '#fff0cc');
  } else if (t < LS.blow) {
    // Their back to it.
    const k = sm(seg(LS.back, LS.blow));
    const [x, z] = [FX(-D - 3.7 + 0.5 * k, 1.05), FZ(-D - 3.7 + 0.5 * k, 1.05)];
    let y = up(0.42);
    for (let i = 0; i <= 5; i++) y = Math.max(y, ground(lerp(x, p.x, i / 6), lerp(z, p.z, i / 6)) + 0.7);
    camAt(x, y, z, FX(-D, -0.55), up(0.98), FZ(-D, -0.55), 16, -0.02);
    key(4.5, '#fff0cc', 8);
  } else if (t < LS.late - 0.1) {
    const k = easeOut(seg(LS.blow, LS.clear));
    const e = lens(-17 - 9 * k, 12 + 4 * k, 5 + 3 * k, 1.4);
    camAt(e.x, e.y, e.z, FX(-1), gR + 5, FZ(-1), 20, 0.05 * (1 - k));
  } else {
    const yaw = c.yaw - 0.35;
    const k = sm(seg(LS.late, LS.end));
    const a = yaw - 0.28;
    const [x, z] = [p.x + Math.sin(a) * (4.3 - 0.4 * k), p.z + Math.cos(a) * (4.3 - 0.4 * k)];
    let y = up(0.7);
    for (let i = 0; i <= 5; i++) y = Math.max(y, ground(lerp(x, p.x, i / 6), lerp(z, p.z, i / 6)) + 0.7);
    camAt(x, y, z, p.x - Math.cos(yaw) * 0.5, up(0.7), p.z + Math.sin(yaw) * 0.5, 4, 0);
    key(4, '#e8f4ff', 8);
  }
}
/** `seg`, by another clock. */
const seg2 = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
defineMove('longsecond', 'The Long Second', longsecond, LS.end, 22, 14);
setBlast('longsecond', 38);
