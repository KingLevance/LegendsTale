/* Many Roots, One Tree (Commonwood's special move). You throw it, and it goes round everybody and ties them down; and it comes
   to rest a way behind you, flat on the ground, and something comes up through the middle of it. In a few breaths that's lived
   three hundred years. Then you ask for the ring back. It comes straight through the trunk; and you stand there, and don't look
   round, while the whole tree comes down past your shoulder on top of them.
   (See moves.ts and moves8.ts for how a move reads, woodprops.ts for what's seen, ringblows.ts for the ring in the air.) */
import {
  act, actOn, apart, aside, camAt, card, chip, crater, crush, type CutVictim, dark, defineAct, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd,
  seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand,
} from './cutaway';
import { see, shot } from './clearshot';
import { defineMove, setBlast, shock } from './moves';
import { DEEP, fly, RING_R, SAP } from './ringblows';
import { tieUp } from './rootties';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
/** How far up the tree it's cut, and how thick it is there, for each metre of its height (see woodprops.ts). */
const [CUT, GIRTH] = [0.03, 0.06];
const DUST = '#a08a66';
const LEAVES = '#7fc24c';

export const MR = {
  turn: 0.35, // round he goes, with it at the end of his arm
  loose: 1.45,
  round: 1.7, // the first of them
  tied: 3.05, // the last of them
  set: 3.6, // flat on the ground, behind him
  sprout: 3.75,
  grows: 4.65,
  great: 7.75, // three hundred years old
  shade: 8.0, // and they've seen it
  ask: 9.35, // his hand up
  shut: 9.95, // and shut; and so does the ring
  through: 10.2,
  caught: 10.75,
  creak: 11.35,
  tips: 12.0,
  under: 12.55, // from where they are
  land: 13.45,
  years: 14.75, // all of them, to be counted
  over: 15.75,
  sunk: 16.7,
  end: 17.3,
};
/** Where it grows, from the caster: so far on (behind them) and so far to the side; and how far off its head comes down. */
const [BACK, SIDE] = [-14, 11];
const OFF = 15;
/** How far up it the middle of its head is. */
const HEAD = 0.75;

const EASY: Partial<Stance> = { drop: 0.04, r: [-0.62, -0.6, 0.4], rt: [-0.16, 0.96, -0.2], rk: [-0.26, 0.1, 0.96], l: [0.3, -0.75, 0.3], rf: [-0.34, 0, 0.1], lf: [0.34, 0, -0.1] };
const COIL: Partial<Stance> = { drop: 0.4, hip: -0.4, twist: -0.95, lean: 0.2, look: 1.1, r: [-0.72, -0.1, -0.5], rt: [-0.76, 0.25, 0.6], rk: [-0.62, 0.05, -0.78], l: [0.1, 0.05, 0.86], rf: [-0.4, 0, -0.4], lf: [0.34, 0, 0.36] };
const ROUND: Partial<Stance> = { drop: 0.42, hip: -0.12, twist: -0.4, lean: 0.24, look: 0.4, r: [-0.98, 0.02, 0.02], rt: [0, 0.25, 0.97], rk: [-0.99, 0, 0.05], l: [0.84, -0.05, 0.1], rf: [-0.42, 0.03, 0], lf: [0.4, 0, 0] };
const HURLED: Partial<Stance> = { drop: 0.42, hip: 0.32, twist: 0.6, lean: 0.36, look: -0.6, r: [0.16, 0.16, 0.97], rt: [0.97, 0.15, -0.15], rk: [0.15, 0.1, 0.98], l: [0.72, -0.2, -0.45], rf: [-0.32, 0.12, -0.62], lf: [0.38, 0, 0.5] };
const AFTER: Partial<Stance> = { drop: 0.34, hip: 0.4, twist: 0.95, lean: 0.3, look: -0.95, r: [0.66, 0.04, 0.4], rt: [0.35, 0.2, -0.9], rk: [0.9, 0, 0.4], l: [0.62, -0.3, -0.55], rf: [-0.3, 0.02, -0.4], lf: [0.38, 0, 0.52] };
/** Both hands low and open, as if there were something to be lifted; and lifted. */
const LOW: Partial<Stance> = { drop: 0.42, lean: 0.3, r: [-0.4, -0.72, 0.5], rt: [-0.95, 0.1, 0.1], rk: [-0.1, -0.35, 0.93], l: [0.4, -0.72, 0.5], rf: [-0.46, 0, -0.15], lf: [0.46, 0, 0.15], nod: -0.1 };
const RISING: Partial<Stance> = { drop: 0.16, lean: 0.02, r: [-0.62, 0.05, 0.72], rt: [-0.75, 0.2, -0.6], rk: [-0.5, 0.35, 0.78], l: [0.62, 0.05, 0.72], rf: [-0.46, 0, -0.15], lf: [0.46, 0, 0.15], nod: -0.1 };
const RISEN: Partial<Stance> = { drop: 0.02, lean: -0.16, r: [-0.66, 0.74, 0.18], rt: [-0.6, 0.35, -0.7], rk: [-0.5, 0.86, 0.1], l: [0.66, 0.74, 0.18], rf: [-0.48, 0, -0.15], lf: [0.48, 0, 0.15], nod: -0.12 };
const STILL: Partial<Stance> = { drop: 0.05, r: [-0.42, -0.86, 0.12], rt: [0.1, 0.1, 0.98], rk: [-0.2, -0.95, 0.1], l: [0.4, -0.86, 0.12], rf: [-0.4, 0, -0.08], lf: [0.4, 0, 0.1], nod: 0.12 };
/** Give it here: an open hand held out behind and to the side, without a look; and shut. */
const ASKED: Partial<Stance> = { drop: 0.1, twist: -0.25, lean: 0.02, r: [-0.88, 0.42, 0.02], rt: [0.1, 0.55, 0.82], rk: [-0.85, 0.5, -0.1], rp: 0.7, l: [0.4, -0.84, 0.2], rf: [-0.44, 0, -0.12], lf: [0.42, 0, 0.18], look: 0.1, nod: 0.05 };
const SHUT: Partial<Stance> = { drop: 0.24, twist: 0.12, lean: 0.12, r: [-0.62, 0.05, 0.42], rt: [0.15, 0.9, 0.4], rk: [-0.5, 0.2, 0.84], l: [0.4, -0.8, 0.28], rf: [-0.46, 0, -0.18], lf: [0.44, 0, 0.24], nod: 0.05 };
const OPEN: Partial<Stance> = { ...ASKED, r: [-0.9, 0.5, -0.02] };
/** (There's three hundred years behind it.) */
const TAKEN: Partial<Stance> = { drop: 0.44, hip: 0.1, twist: 0.4, lean: 0.24, look: -0.3, r: [-0.5, -0.2, 0.62], rt: [-0.24, 0.94, -0.1], rk: [-0.8, 0, 0.5], l: [0.55, -0.45, 0.3], rf: [-0.5, 0, -0.35], lf: [0.46, 0, 0.34] };
const HELD: Partial<Stance> = { drop: 0.05, r: [-0.66, -0.66, 0.1], rt: [-0.3, 0.94, 0.12], rk: [-0.94, -0.32, 0.1], l: [0.38, -0.86, 0.1], rf: [-0.42, 0, -0.1], lf: [0.42, 0, 0.14], nod: 0.14 };
const BRACED: Partial<Stance> = { ...HELD, drop: 0.16, lean: 0.06, nod: 0.2 };
const LAST: Partial<Stance> = { ...HELD, nod: -0.04, look: 0.1 };
const BODY: Beat[] = [
  [0, EASY], [0.22, COIL], [MR.turn, COIL], [MR.turn + 0.15, ROUND], [MR.loose - 0.09, ROUND], [MR.loose, HURLED], [MR.loose + 0.12, AFTER], [MR.tied, AFTER], [MR.set, LOW], [MR.grows - 0.2, LOW], [MR.grows + 1.1, RISING],
  [MR.great - 0.3, RISEN], [MR.shade, RISEN], [MR.shade + 0.7, STILL], [MR.ask - 0.15, STILL], [MR.ask + 0.12, ASKED], [MR.shut - 0.07, ASKED], [MR.shut, SHUT], [MR.through + 0.1, SHUT], [MR.caught - 0.12, OPEN], [MR.caught - 0.02, OPEN],
  [MR.caught + 0.12, TAKEN], [MR.caught + 0.3, TAKEN], [MR.creak + 0.1, HELD], [MR.land - 0.05, HELD], [MR.land + 0.08, BRACED], [MR.land + 0.7, BRACED], [MR.land + 1.3, LAST], [MR.end, LAST],
];
/** Foes: struck; tied; seeing it; and seeing it come. */
const STRUCK: Partial<Stance> = { drop: 0.3, lean: -0.2, twist: 0.4, r: [-0.8, 0.3, 0.2], l: [0.7, 0.4, 0.3], rf: [-0.4, 0, -0.3], lf: [0.44, 0, 0.3], nod: -0.2 };
const BOUND = (t: number, i: number): Partial<Stance> => ({ drop: 0.26, lean: 0.24 + 0.08 * Math.sin(t * 7 + i), twist: 0.35 * Math.sin(t * 5.3 + i * 2), r: [-0.34, -0.7, 0.4 + 0.15 * Math.sin(t * 8 + i)], l: [0.34, -0.7, 0.4 - 0.15 * Math.sin(t * 8 + i)], rf: [-0.3, 0, -0.1], lf: [0.3, 0, 0.1], nod: 0.15 });
const SEEN: Partial<Stance> = { drop: 0.1, lean: -0.2, r: [-0.44, -0.72, 0.2], l: [0.44, -0.7, 0.24], rf: [-0.34, 0, -0.16], lf: [0.34, 0, 0.1], nod: -0.45 };
const COMING: Partial<Stance> = { drop: 0.46, lean: -0.16, r: [-0.3, 0.66, 0.6], l: [0.3, 0.7, 0.55], rf: [-0.44, 0, -0.3], lf: [0.44, 0, 0.26], nod: -0.3 };

/** The ring's way round them all and home to where it's planted: places, and how far along it each is. */
interface Road {
  key: number;
  at: [number, number, number][];
  far: number[];
  /** Which of the places is whose. */
  whose: number[];
}
let road: Road | null = null;
function along(r: Road, k: number): { x: number; y: number; z: number; vx: number; vz: number } {
  const L = r.far[r.far.length - 1] * Math.min(1, Math.max(0, k));
  let i = 0;
  while (i < r.at.length - 2 && r.far[i + 1] < L) i++;
  const u = (L - r.far[i]) / Math.max(0.001, r.far[i + 1] - r.far[i]);
  const g = (n: number) => r.at[Math.min(r.at.length - 1, Math.max(0, n))];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const w = (j: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
  return { x: w(0), y: w(1), z: w(2), vx: c[0] - b[0], vz: c[2] - b[2] };
}

function manyroots() {
  const { c, t, sim } = st;
  c.color = SAP;
  c.core = '#f4ffe0';
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const f0 = c.victims[0];
  const far = f0 ? Math.hypot(f0.hx - c.px, f0.hz - c.pz) : 0;
  const D = Math.max(OFF, far);
  if (c.mem[0] === undefined) {
    // (Whichever side of him there's more room on, and the ground's more nearly his own height.)
    const bad = (s: number) => {
      const [x, z] = [c.px + sx * BACK + cz * SIDE * s, c.pz + cz * BACK - sx * SIDE * s];
      let n = 1.2 * Math.abs(ground(x, z) - c.py);
      for (const o of sim.arena.obstacles) if (!o.broken && Math.hypot(o.x - x, o.z - z) < 9 + o.r) n += o.r * Math.max(1, o.h);
      return n;
    };
    c.mem[0] = bad(1) <= bad(-1) ? 1 : -1;
    c.mem[1] = ground(c.px, c.pz);
  }
  const S = c.mem[0];
  /** From the caster: `d` on, and `e` to the side the tree's on. */
  const X = (d: number, e = 0) => c.px + sx * d + cz * e * S;
  const Z = (d: number, e = 0) => c.pz + cz * d - sx * e * S;
  const G = (d: number, e = 0) => ground(X(d, e), Z(d, e));
  const g0 = c.mem[1];
  const [bx, bz, gB] = [X(BACK, SIDE), Z(BACK, SIDE), G(BACK, SIDE)];
  const [mx, mz, gM] = [X(D), Z(D), G(D)];
  /** How far it is from the foot of it to them; how tall it must be; and how far over that is. */
  const L = Math.hypot(mx - bx, mz - bz);
  const TALL = L / HEAD;
  const R = GIRTH * TALL;
  const FLAT = Math.PI / 2 + Math.atan2(gB + R * 0.8 - (gM + 1.2), L);
  const [ux, uz] = [(mx - bx) / L, (mz - bz) / L];
  const n = Math.floor(t * 30);
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const p = st.p;

  slow(t > MR.land + 0.05 ? lerp(0.85, 0.05, seg(MR.land + 1, MR.land + 1.4)) : 0.02);
  if (t < MR.land) apart();
  if (t < MR.loose + 0.2 || (t > MR.ask - 0.05 && t < MR.tips) || t > MR.over) aside();
  else showAll();
  // (Twice round and a half, and let go of facing them.)
  const spin = TAU * 2 * easeIn(seg(MR.turn, MR.loose - 0.02)) ** 0.8;
  stand(c.px, c.pz, c.yaw - (t < MR.loose ? spin : 0));
  if (on(0)) act('Idle', MR.end, true);
  pose(flow(t, BODY));

  // --- Round, and gone.
  if (t > MR.turn && t < MR.loose) {
    const k = seg(MR.turn, MR.loose);
    if (tick(20)) {
      const a = rnd(n, 1) * TAU;
      card({ tile: 'smoke', smoke: true, x: p.x + Math.sin(a) * 1.4, y: g0 + 0.25, z: p.z + Math.cos(a) * 1.4, size: 1, grow: 2, life: 0.6, color: DUST, alpha: 0.4 * k, vx: Math.cos(a) * 4, vz: -Math.sin(a) * 4 });
      sparks(p.x + Math.sin(a) * 1.5, g0 + 0.3 + 1.6 * rnd(n, 2), p.z + Math.cos(a) * 1.5, 2, 2, { life: 0.7, size: 0.24, color: LEAVES, fadeTo: '#d9c054', gravity: -2, drag: 1.5, glow: false, vx: Math.cos(a) * 6, vz: -Math.sin(a) * 6 });
    }
    shake(0.12 * k);
  }
  if (on(MR.turn)) sound('swing_heavy', p.x, p.z, 80, 0.7);
  if (on(MR.turn + 0.6)) sound('swing_heavy', p.x, p.z, 80, 1);
  if (on(MR.loose)) {
    sound('ringthrow', p.x, p.z, 120, 1);
    sound('dive', p.x, p.z, 120, 0.8);
    shock(p.x, p.z, 9, 0.45, 0, SAP, 'puffRing');
    shake(0.6);
    punch(0.6);
    lines(0.5);
  }

  // --- Where each of them is: as they stood, drawn in to where the head of it'll be.
  const placed = (v: CutVictim): [number, number] => {
    const [dx, dz] = f0 ? [v.hx - f0.hx, v.hz - f0.hz] : [0, 0];
    const d = Math.hypot(dx, dz);
    const k = d > 4.2 ? 4.2 / d : 1;
    return [mx + dx * k, mz + dz * k];
  };
  if (!road || road.key !== c.key) {
    const at: Road['at'] = [[X(1.2, -0.2), g0 + 1.4, Z(1.2, -0.2)]];
    const whose = [-1];
    const them = c.victims.slice(0, 7);
    them.forEach((v, i) => {
      const [x, z] = placed(v);
      const y = ground(x, z) + 1.1 * Math.min(2, v.u.def.scale);
      // (Two of them or one: it goes right round.)
      const wide = 1.5 + 0.5 * v.u.def.scale;
      const turns = them.length === 1 ? 10 : them.length === 2 ? 5 : 0;
      at.push([x + (i % 2 ? 0.7 : -0.7) * cz, y, z - (i % 2 ? 0.7 : -0.7) * sx]);
      whose.push(i);
      for (let j = 1; j <= turns; j++) {
        const a = c.yaw + Math.PI + j * 1.26;
        at.push([x + Math.sin(a) * wide, ground(x, z) + 0.4 + (1.7 * v.u.def.scale * j) / turns, z + Math.cos(a) * wide]);
        whose.push(-1);
      }
    });
    if (!them.length) for (const e of [-3, 0, 3]) {
      at.push([X(D, e), gM + 1.2, Z(D, e)]);
      whose.push(-1);
    }
    // Round the far side of them, over the caster's head, and down.
    at.push([X(D + 3, 6), gM + 3, Z(D + 3, 6)], [X(2, 9), g0 + 7.5, Z(2, 9)], [bx + ux * 4, gB + 6, bz + uz * 4], [bx, gB + 3, bz], [bx, gB + 0.25, bz]);
    whose.push(-1, -1, -1, -1, -1);
    const fars = [0];
    for (let i = 1; i < at.length; i++) fars.push(fars[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1], at[i][2] - at[i - 1][2]));
    road = { key: c.key, at, far: fars, whose };
  }
  const total = road.far[road.far.length - 1];
  /** It's among them from `round` till `tied`; the way out and the way home take the rest. */
  const last = road.whose.length - 6;
  const passes = (i: number) => {
    const [a, b] = [road!.far[1], road!.far[last]];
    const f = road!.far[i];
    return f <= a ? lerp(MR.loose, MR.round, f / a) : f <= b ? lerp(MR.round, MR.tied, (f - a) / Math.max(0.01, b - a)) : lerp(MR.tied, MR.set, (f - b) / (total - b));
  };
  if (t >= MR.loose && t < MR.set) {
    const [a, b] = [road.far[1], road.far[last]];
    const d = t < MR.round ? lerp(0, a, seg(MR.loose, MR.round)) : t < MR.tied ? lerp(a, b, seg(MR.round, MR.tied)) : lerp(b, total, sm(seg(MR.tied, MR.set)));
    const q = along(road, d / total);
    const v = Math.hypot(q.vx, q.vz) || 1;
    const flat = sm(seg(MR.tied, MR.set));
    fly(q.x, q.y, q.z, (q.vz / v) * 0.4 * (1 - flat), 1, (-q.vx / v) * 0.4 * (1 - flat), -TAU * 5 * (t - MR.loose), Math.min(1, seg(MR.loose, MR.loose + 0.05)), lerp(1.7, 2.6, flat));
    if (tick(24)) sparks(q.x, q.y, q.z, 2, 2, { life: 0.8, size: 0.24, color: LEAVES, fadeTo: '#d9c054', gravity: 4, drag: 2, glow: false });
  }
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.03);
    if (on(0)) actOn(v, 'Idle', MR.end, true);
    if (t >= MR.land) return;
    const [x, z] = placed(v);
    if (v.big) seize(v, x, ground(x, z), z);
    else hold(v, x, ground(x, z), z);
    v.u.yaw = c.yaw + Math.PI;
    const at = i < 7 ? passes(road!.whose.indexOf(i)) : MR.tied;
    const late = 0.25 * rnd(i, 30);
    if (on(at)) {
      chip(v, 0.08);
      const y = v.u.y + 1.1 * v.u.def.scale;
      card({ tile: 'spikes', x, y, z, size: 1.5 * v.u.def.scale, grow: 1.8, life: 0.16, color: SAP, hot: 0.8, rot: rnd(i) * TAU });
      sparks(x, y, z, 8, 6, { life: 0.7, size: 0.26, color: LEAVES, fadeTo: '#d9c054', gravity: 6, drag: 1.5, glow: false });
      sound('hit_heavy', x, z, 120, 0.7);
      sound('rootcreak', x, z, 120, 0.6);
      shake(0.3);
      const before = c.victims[i - 1];
      if (before && i < 9) tieUp((sim.ties ??= []), before.u, v.u);
    }
    v.stance = t < at ? null : flow(t, [[at, STRUCK], [at + 0.2, STRUCK], [at + 0.45, BOUND(t, i)], [MR.great + late, BOUND(t, i)], [MR.shade + 0.35 + late, SEEN], [MR.tips + 0.1 + late, SEEN], [MR.tips + 0.45 + late, COMING]]);
  });
  // (The ties grow while the world's stood still. One of them alone's held down by roots of their own.)
  for (const q of sim.ties ?? []) q.t += st.dt;
  if (t >= MR.round && t < MR.land && c.victims.length) {
    const wide = Math.min(6, 2 + 0.9 * (f0?.u.def.scale ?? 1) + (c.victims.length > 2 ? 2.4 : 0));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.4 * rnd(i, 11);
      const from = MR.round + 0.16 * i;
      const g = easeOut(seg(from, from + 0.5));
      if (g <= 0) continue;
      const [px, pz] = [mx + Math.sin(a) * wide, mz + Math.cos(a) * wide];
      const [qx, qz] = [mx - Math.sin(a + 0.7) * wide * 0.45, mz - Math.cos(a + 0.7) * wide * 0.45];
      const q = propTo(4 + i, 'root', px, ground(px, pz) - 0.25, pz, qx, ground(qx, qz) + 0.2, qz, 0.24 + 0.08 * rnd(i, 12), 1, DEEP);
      [q.h, q.k, q.m] = [g, (0.7 + 0.5 * rnd(i, 13)) * Math.min(2.2, f0?.u.def.scale ?? 1), i];
    }
  }
  if (on(MR.tied)) sound('rootcreak', mx, mz, 140, 1);

  // --- It's down; and something's coming up through the middle of it.
  if (on(MR.set)) {
    crush(bx, bz, 6);
    sound('slam', bx, bz, 140, 0.9);
    sound('ringcatch', bx, bz, 140, 1);
    shock(bx, bz, 7, 0.5, 0, SAP, 'puffRing');
    sparks(bx, gB + 0.2, bz, 16, 6, { life: 0.8, size: 0.26, color: '#6b4a2c', gravity: 10, drag: 1, glow: false }, true);
    shake(0.6);
  }
  const year = glide(t, [[MR.sprout, 0.3], [MR.grows, 0.42], [MR.grows + 0.9, 1.3], [MR.great, 4.5]], (k) => k)[0];
  const tall = t < MR.great ? Math.exp(glide(t, [[MR.sprout, Math.log(0.25)], [MR.sprout + 0.35, Math.log(1.1)], [MR.grows - 0.1, Math.log(1.9)], [MR.grows + 0.2, Math.log(3)], [MR.grows + 1, Math.log(9)], [MR.great - 0.9, Math.log(TALL * 0.72)], [MR.great, Math.log(TALL)]], (k) => k)[0]) : TALL;
  const girth = lerp(0.75, 1, sm(seg(MR.grows, MR.great)));
  // (Night and day go over it, and slow down as it's done.)
  const days = t > MR.grows && t < MR.great + 0.3 ? 0.5 - 0.5 * Math.cos(TAU * 1.7 * (t - MR.grows)) : 0;
  const night = days * seg(MR.grows, MR.grows + 0.4) * (1 - seg(MR.great - 0.2, MR.great + 0.3));
  const over = t < MR.creak ? 0 : t < MR.land ? FLAT * (0.03 * sm(seg(MR.creak, MR.creak + 0.3)) + 0.97 * seg(MR.creak + 0.25, MR.land) ** 2.4) : FLAT - 0.035 * Math.abs(Math.sin((t - MR.land) * 9)) * Math.exp(-(t - MR.land) * 5);
  const gone = sm(seg(MR.over - 0.2, MR.sunk + 0.1));
  if (t >= MR.sprout && gone < 1) {
    const w = propTo(0, 'greatwood', bx, gB - gone * R * 2.4, bz, mx, gM, mz, tall, 1, night > 0.02 ? mixed(night) : t > MR.shade && t < MR.land ? '#e9efe2' : '#ffffff');
    w.h = lerp(0.5, 1, sm(seg(MR.sprout, MR.grows + 1)));
    w.nx = girth;
    w.m = year;
    w.ny = t < MR.shut ? 0 : Math.max(0.001, seg(MR.shut, MR.through) * 0.3 + 0.7 * seg(MR.years - 0.35, MR.years + 0.5));
    w.k = over;
    w.nz = t < MR.land ? 0 : sm(seg(MR.land + 0.03, MR.land + 1.15));
    w.ty = sm(seg(MR.years + 0.15, MR.over + 0.3));
  }
  // The ring, lying round the foot of it, let out as it thickens; till it's asked for.
  if (t >= MR.set && t < MR.through) {
    const full = Math.max(2.6, ((GIRTH * tall * girth) / (RING_R * 0.78)) * 1.12);
    const shut = easeIn(seg(MR.shut, MR.through - 0.08));
    const settle = 1 - easeOut(seg(MR.set, MR.set + 0.3));
    const y = gB + lerp(0.2, CUT * TALL, sm(seg(MR.grows, MR.great)));
    const ready = seg(MR.ask, MR.shut);
    fly(bx, y + 0.12 * settle * Math.sin(t * 40), bz, 0.1 * settle * Math.sin(t * 34), 1, 0.1 * settle * Math.cos(t * 31), t < MR.ask ? 1 : 1 - TAU * 3 * ready * ready - TAU * 4 * shut, 1, t < MR.shut ? full : lerp(full, full * 0.5, shut), t < MR.ask);
    if (t > MR.ask && tick(24)) {
      const a = rnd(n, 21) * TAU;
      sparks(bx + Math.sin(a) * R * 1.2, y, bz + Math.cos(a) * R * 1.2, 3, 5, { life: 0.5, size: 0.24, color: t < MR.shut ? DUST : SAP, gravity: 6, drag: 1, glow: t >= MR.shut });
      shake(0.12 + 0.2 * ready);
    }
  }
  if (t > MR.sprout && t < MR.great && tick(16)) {
    // (What it lets fall, year after year.)
    const f = year % 1;
    const k = Math.min(1, tall / TALL);
    const col = f < 0.3 ? '#ffc4d4' : f < 0.6 ? LEAVES : '#f0a63a';
    if (tall > 3) sparks(bx + (rnd(n, 24) - 0.5) * tall * 0.4, gB + tall * (0.5 + 0.3 * rnd(n, 25)), bz + (rnd(n, 26) - 0.5) * tall * 0.4, 5, 3 + 5 * k, { life: 1.4, size: 0.3 + 0.35 * k, color: col, gravity: 5, drag: 1.4, glow: false });
    sparks(bx, gB + 0.2, bz, 3, 3 + 3 * k, { life: 0.6, size: 0.3, color: '#6b4a2c', gravity: 9, drag: 1, glow: false }, true);
    shake(0.08 + 0.3 * k);
  }
  if (on(MR.sprout)) sound('gather', bx, bz, 140, 0.6);
  if (on(MR.grows)) sound('rootcreak', bx, bz, 160, 0.8);
  if (on(MR.grows + 0.7)) sound('rumble', bx, bz, 200, 0.7);
  if (on(MR.grows + 1.6)) sound('rootcreak', bx, bz, 200, 1);
  if (on(MR.grows + 1.9)) sound('rumble', bx, bz, 200, 0.9);
  if (on(MR.great)) {
    sound('shimmer', bx, bz, 200, 0.8);
    shock(bx, bz, 26, 0.9, 0, '#e8f5c8', 'puffRing');
    punch(0.35);
  }
  dark(Math.max(0.42 * night, 0.34 * sm(seg(MR.shade, MR.shade + 0.6)) * (1 - sm(seg(MR.land - 0.1, MR.land + 0.4)))), night > 0.02 ? '#152350' : '#1c2a20');

  // --- Its shade over them, and a leaf or two on the air. Nobody says anything.
  if (t > MR.great - 0.4 && t < MR.land) {
    const f = prop(1, 'foliage', X(D * 0.45, 2), Math.min(g0, gM), Z(D * 0.45, 2), 13, 0.85 * seg(MR.great - 0.4, MR.great), LEAVES);
    f.h = 14;
    f.m = -(t - MR.great) * 0.12;
  }

  // --- Give it here.
  if (on(MR.ask)) sound('gather', p.x, p.z, 160, 0.8);
  if (on(MR.shut)) {
    sound('ringthrow', bx, bz, 200, 1);
    sound('clang_big', bx, bz, 200, 0.5);
  }
  if (on(MR.through - 0.05)) {
    sound('blast_earth', bx, bz, 200, 1);
    impact(0.05);
    shake(1.1);
    punch(0.6);
    light(bx + ux * R, gB + CUT * TALL, bz + uz * R, 9, 26, 0.5, SAP);
    shock(bx, bz, 16, 0.5, 0, SAP, 'shock');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      sparks(bx + Math.sin(a) * R, gB + CUT * TALL, bz + Math.cos(a) * R, 5, 11, { life: 0.8, size: 0.34, color: i % 2 ? '#d9a869' : SAP, gravity: 9, drag: 1, glow: i % 2 === 0, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6 });
    }
  }
  if (t >= MR.through && t < MR.caught) {
    const k = seg(MR.through, MR.caught);
    const [hx, hz] = [X(-0.1, -1.1 * S), Z(-0.1, -1.1 * S)];
    const [x, z] = [lerp(bx, hx, k) - uz * Math.sin(Math.PI * k) * 2 * S, lerp(bz, hz, k) + ux * Math.sin(Math.PI * k) * 2 * S];
    fly(x, lerp(gB + CUT * TALL, g0 + 1.9, k) + 1.4 * Math.sin(Math.PI * k), z, 0.2, 1, 0.1, -TAU * 6 * k, Math.min(1, (MR.caught - t) / 0.05), lerp(2.4, 1, k));
  }
  if (on(MR.caught)) {
    sound('ringcatch', p.x, p.z, 120, 1);
    sound('slam', p.x, p.z, 120, 0.7);
    shock(p.x, p.z, 6, 0.4, 0, DUST, 'puffRing');
    shake(0.8);
    punch(0.5);
  }

  // --- And down it comes.
  if (on(MR.creak)) sound('rootcreak', bx, bz, 200, 0.9);
  if (on(MR.creak + 0.45)) sound('rootcreak', bx, bz, 200, 1);
  if (on(MR.tips + 0.2)) sound('dive', p.x, p.z, 200, 1);
  if (t > MR.creak && t < MR.land) {
    const k = seg(MR.creak, MR.land);
    shake(0.08 + 0.55 * k * k);
    if (tick(20)) sparks(bx, gB + CUT * TALL, bz, 5, 7, { life: 0.7, size: 0.3, color: '#d9a869', gravity: 10, drag: 1, glow: false });
    if (t > MR.under) lines(0.6 * k);
  }
  if (on(MR.land)) {
    frame(0.05, '#f6ffe6');
    impact(0.16);
    flash(0.35);
    shake(2);
    punch(1);
    lines(1);
    for (const s of ['finisher', 'explosion', 'slam', 'blast_earth', 'rootcreak']) sound(s, mx, mz, 200, 1);
    crush(mx, mz, 8);
    // All the way along, wherever it lies.
    for (const k of [0.2, 0.38, 0.56]) {
      const [x, z] = [bx + ux * L * k, bz + uz * L * k];
      crush(x, z, 3.2);
    }
    crater(mx, mz, 6);
    shock(mx, mz, 40, 0.8, 0, '#f4ffe0', 'shock');
    shock(mx, mz, 28, 0.6, 0.06, SAP, 'puffRing');
    light(mx, gM + 3, mz, 12, 44, 0.8, SAP);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      sparks(mx + Math.sin(a) * 3, gM + 1.5, mz + Math.cos(a) * 3, 7, 15, { life: 1.6, size: 0.55, color: i % 3 ? LEAVES : '#ffc4d4', fadeTo: '#d9c054', gravity: 8, drag: 0.9, glow: false });
      card({ tile: 'smoke', smoke: true, x: mx + Math.sin(a) * 4, y: gM + 1.2, z: mz + Math.cos(a) * 4, size: 4.6, grow: 2.2, life: 1.5, color: DUST, alpha: 0.6, vx: Math.sin(a) * 8, vz: Math.cos(a) * 8, vy: 1.4, rot: a, spin: 0.3 });
    }
    for (let i = 0; i < 9; i++) {
      const [x, z] = [bx + ux * L * (0.12 + i * 0.09), bz + uz * L * (0.12 + i * 0.09)];
      for (const e of [-1, 1]) card({ tile: 'smoke', smoke: true, x: x + uz * e * R, y: ground(x, z) + 0.7, z: z - ux * e * R, size: 2.6, grow: 2, life: 1.1, color: DUST, alpha: 0.55, vx: uz * e * 6, vz: -ux * e * 6, vy: 0.8, rot: i, spin: 0.3 * e });
    }
  }
  each((v, i) => {
    if (!on(MR.land)) return;
    v.stance = null;
    finish(v, 0.75);
    fling(v, X(D - 9), Z(D - 9), 7 + 3 * rnd(i, 40), 5 + 2 * rnd(i, 41));
  });
  // Every leaf it had, all at once.
  if (t >= MR.land && t < MR.end) {
    const k = seg(MR.land, MR.land + 1.6);
    const f = prop(1, 'foliage', mx, lerp(gM + 1, gM - 0.5, k), mz, 5 + 13 * easeOut(k), 1 - seg(MR.end - 0.9, MR.end - 0.05), LEAVES);
    f.h = 5 + 8 * easeOut(k);
    f.m = 2.2 * easeOut(k);
    const b = prop(2, 'blossom', X(1.5, 1), g0 - 0.3, Z(1.5, 1), 7, 0.9 * seg(MR.over - 0.3, MR.over + 0.2) * (1 - seg(MR.end - 0.5, MR.end - 0.03)), '#ffd9a0');
    b.h = 5;
    b.m = t * 0.4;
  }
  if (t >= MR.years) {
    const u = propTo(3, 'undergrowth', X(BACK + 1, SIDE - 1), 0, Z(BACK + 1, SIDE - 1), mx, 0, mz, 2.6, 1);
    u.h = sm(seg(MR.years + 0.35, MR.sunk + 0.2));
  }
  if (on(MR.years - 0.3)) sound('gather', bx, bz, 160, 0.7);
  if (on(MR.over - 0.2)) {
    sound('shimmer', p.x, p.z, 160, 0.9);
    sound('rootcreak', p.x, p.z, 160, 0.5);
  }
  c.after = `manyroots.after${S}`;
  c.ax = mx;
  c.az = mz;

  // --- The lens. (`fill`: a light on his face, while the shot's looking a long way past him.)
  const fill = () => light(X(2.4, -1.5), g0 + 2.1, Z(2.4, -1.5), 3, 8, 0.08, '#f6ffe6');
  if (t < MR.loose + 0.08) {
    // Round he goes; and it comes past us.
    const k = sm(seg(0, MR.loose));
    shot(0, k, (q, s) => see(X(2.9 + 0.9 * q, s * (1.3 - 0.4 * q)), g0 + 0.95 + 0.1 * q, Z(2.9 + 0.9 * q, s * (1.3 - 0.4 * q)), X(0.2), g0 + 1.35, Z(0.2), 2 + 6 * q, 0.04 * q));
    key(2.8, '#f6ffe6', 9);
  } else if (t < MR.tied + 0.05) {
    // In and out of them.
    const k = seg(MR.loose, MR.tied);
    const big = Math.min(2.2, f0?.u.def.scale ?? 1);
    shot(1, k, (q, s) => see(X(D - 6.4 * (0.6 + 0.4 * big) + 1.5 * q, s * (4.4 + 1.6 * big - 1.5 * q)), gM + 2.1 + 0.5 * big, Z(D - 6.4 * (0.6 + 0.4 * big) + 1.5 * q, s * (4.4 + 1.6 * big - 1.5 * q)), mx, gM + 1.2 * big, mz, 8, 0.05 * (1 - q)));
    key(2.2, '#f6ffe6', 16);
  } else if (t < MR.grows + 0.12) {
    // Down on the grass by it. The rest of them are a long way off.
    const k = sm(seg(MR.tied, MR.grows));
    const [ex, ez] = [bx - ux * (3.6 - 0.7 * k) + uz * 1.2 * S, bz - uz * (3.6 - 0.7 * k) - ux * 1.2 * S];
    shot(2, k, () => see(ex, gB + 1.05, ez, bx + ux * 1.5, gB + lerp(0.7, 1, k), bz + uz * 1.5, 0, -0.02, 0.5));
    key(2, '#f6ffe6', 9);
  } else if (t < MR.shade + 0.1) {
    // Him, with his hands going up; and it, going up behind him. (From where it's to one side of him, not at his back.)
    const k = sm(seg(MR.grows, MR.great));
    shot(3, k, (q) => see(X(3.1 + 1.5 * q, -0.9 - 0.7 * q), g0 + 0.7, Z(3.1 + 1.5 * q, -0.9 - 0.7 * q), X(lerp(-1.4, -6, q), lerp(1.2, 4.8, q)), g0 + lerp(1.5, 8.3, q ** 1.4), Z(lerp(-1.4, -6, q), lerp(1.2, 4.8, q)), 6 - 2 * q, 0.03, 0.5));
    fill();
  } else if (t < MR.ask - 0.05) {
    // From where they are.
    const k = sm(seg(MR.shade, MR.ask));
    const big = Math.min(2.4, f0?.u.def.scale ?? 1);
    shot(4, k, (q) => see(X(D + 4.6 + 1.6 * big, -3.2 - 0.6 * q), gM + 0.85, Z(D + 4.6 + 1.6 * big, -3.2 - 0.6 * q), X(D - 8, 3.6), gM + 6.4 + 0.8 * q, Z(D - 8, 3.6), 4, -0.03, 0.5));
    key(1.8, '#f6ffe6', 16);
  } else if (t < MR.shut - 0.02) {
    const k = sm(seg(MR.ask, MR.shut));
    camAt(X(3.2 - 0.35 * k, -1.5), g0 + 1.05, Z(3.2 - 0.35 * k, -1.5), X(-0.2, 0.15), g0 + 1.6, Z(-0.2, 0.15), 2, 0.04);
    key(3, '#f6ffe6', 8);
  } else if (t < MR.through + 0.2) {
    // Straight through it.
    const k = seg(MR.shut, MR.through + 0.2);
    shot(6, k, (q) => see(bx + ux * 7.6 + uz * (6.4 - 0.8 * q) * S, gB + 1.7, bz + uz * 7.6 - ux * (6.4 - 0.8 * q) * S, bx + ux * 0.8, gB + 2.1, bz + uz * 0.8, 6, -0.05));
    key(2.6, '#f6ffe6', 18);
  } else if (t < MR.under - 0.1) {
    // He's got what he wanted. He doesn't look round.
    const k = sm(seg(MR.through + 0.2, MR.creak));
    const u = sm(seg(MR.creak, MR.under));
    shot(7, k, () => see(X(3.3 + 0.5 * u, -1.8 - 0.2 * u), g0 + 0.7, Z(3.3 + 0.5 * u, -1.8 - 0.2 * u), X(-0.6, 0.6 + 0.4 * u), g0 + lerp(1.65, 2.5, u), Z(-0.6, 0.6 + 0.4 * u), 6 + 12 * u, 0.03 * (1 - u)));
    fill();
  } else if (t < MR.land - 0.3) {
    // It's coming down on them, and on us.
    const k = seg(MR.under, MR.land - 0.3);
    const big = Math.min(2.4, f0?.u.def.scale ?? 1);
    // (Up at the head of it, more and more.)
    const [hd, hy] = [HEAD * TALL * Math.sin(over), HEAD * TALL * Math.cos(over)];
    const w = 0.42 + 0.3 * k;
    shot(8, k, () => see(X(D + 4 + 1.5 * big, -1.6), gM + 1.1 + 1.25 * big, Z(D + 4 + 1.5 * big, -1.6), lerp(mx, bx + ux * hd, w), lerp(gM + 1, gB + hy, w), lerp(mz, bz + uz * hd, w), 10, -0.06, 0.5));
    key(1.8, '#f6ffe6', 14);
  } else if (t < MR.years - 0.25) {
    // From far enough off to see all of it. He's stood right beside it.
    const k = sm(seg(MR.land, MR.years - 0.25));
    const u = sm(seg(MR.land - 0.4, MR.land + 0.1));
    shot(9, k, (q) => see(X(D * 0.36 - 1, -21 + 3 * q), Math.max(g0, gM) + 5, Z(D * 0.36 - 1, -21 + 3 * q), X(D * 0.4 - 1), Math.max(g0, gM) + lerp(8, 2.6, u), Z(D * 0.4 - 1), 18, 0.02, 2.5));
    key(2.2, '#f6ffe6', 30);
  } else if (t < MR.over - 0.05) {
    // Three hundred of them.
    const k = sm(seg(MR.years - 0.25, MR.over));
    shot(10, k, (q) => see(bx - ux * (5.2 - 0.7 * q) - uz * (3.6 - 0.5 * q) * -S, gB + CUT * TALL + 2.9 - 0.3 * q, bz - uz * (5.2 - 0.7 * q) + ux * (3.6 - 0.5 * q) * -S, bx + ux * 7, gB + 1.5, bz + uz * 7, 10, 0));
    key(2.4, '#f6ffe6', 16);
  } else {
    const k = sm(seg(MR.over, MR.end));
    camAt(X(3.4 - 0.4 * k, -1.2), g0 + 1.2, Z(3.4 - 0.4 * k, -1.2), X(0, 0.45), g0 + 1.45, Z(0, 0.45), 4, -0.02);
    key(1.9, '#f6ffe6', 7);
  }
}
/** What colour the light on it is, so far into the night. */
const NIGHTS = ['#ffffff', '#e4e8f8', '#c8d2f0', '#aabbe6', '#8ea4da', '#7690cf'];
const mixed = (k: number) => NIGHTS[Math.min(NIGHTS.length - 1, Math.round(k * (NIGHTS.length - 1)))];
defineMove('manyroots', 'Many Roots, One Tree', manyroots, MR.end, 20, 8, 30);
setBlast('manyroots', 17);

/* What's left: ferns and young trees all along where it lay, for a while. (Between the middle of it, `ax`, and the foot of it.) */
export const LEFT = 16;
for (const S of [1, -1])
  defineAct(`manyroots.after${S}`, LEFT, () => {
    const { c } = st;
    const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const x = c.px + sx * (BACK + 1) + cz * (SIDE - 1) * S;
    const z = c.pz + cz * (BACK + 1) - sx * (SIDE - 1) * S;
    propTo(0, 'undergrowth', x, 0, z, c.ax, 0, c.az, 2.6, 1).h = 1 - easeIn(seg(LEFT - 1.6, LEFT - 0.1));
  });
