/* Whiteout, when there's a boss in the snow: Krampus comes for him. He sets his sack down and isn't there; he's behind the
   boss; and it goes on from that. (whiteout.ts brings the snow down and hands over; krampusway.ts says where the two of them
   are, and when; props31.ts draws his sack, and the snow that does as he says.) The others in it are frozen where they've been
   driven back to, and the last blow goes through them all. */
import {
  act, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, flash, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seize, shake, showAll, sm, sound, sparks, st, streak, vanish,
} from './cutaway';
import { BAG, bossAt, EYE, F, KRAMPUS as K, krampusAt, N, SACK, SET_YAW } from './krampusway';
import { TALL } from './snowway';
import { type Beat, flow, type Stance } from './stance';
import type { Here } from './whiteout';

const TAU = Math.PI * 2;
const ICE = '#8fd6ff';
const SNOW = '#f4faff';
const STIR = 4.4;
const seg = (s: number, a: number, b: number) => (s <= a ? 0 : s >= b ? 1 : (s - a) / (b - a));

/** How tall he is, for a boss so tall: always the bigger of the two, till the boss is bigger than anything. */
export const hisHeight = (boss: number) => Math.max(3.6, Math.min(8.6, 1.35 * boss));
const heightOf = (v: CutVictim | undefined) => 2 * (v?.u.def.scale ?? 1);

/** How far off the middle of it whoever called him has to be; and where one of the others is driven back to (they're the ones it isn't about). */
export const roomFor = (v: CutVictim | undefined) => (hisHeight(heightOf(v)) / 5) * 10.5;
export function audience(i: number, n: number, v: CutVictim | undefined): [number, number] {
  const q = hisHeight(heightOf(v)) / 5;
  const row = i % 2;
  const k = n > 2 ? (i - 1) / (n - 2) : 0.6;
  return [lerp(-7.5, 8.5, k) * q + (rnd(i, 7) - 0.5) * 1.2, (7.2 + 1.9 * row) * q + (rnd(i, 8) - 0.5)];
}

// The boss, all through it.
const WATCHES: Partial<Stance> = { drop: 0.1, lean: 0.06, r: [-0.45, -0.7, 0.3], l: [0.45, -0.65, 0.35], rf: [-0.34, 0, 0.12], lf: [0.34, 0, -0.14], nod: 0 };
const LOOKS: Partial<Stance> = { drop: 0.16, lean: 0.12, r: [-0.6, -0.35, 0.5], l: [0.6, -0.3, 0.5], rf: [-0.4, 0, 0.2], lf: [0.4, 0, -0.2], nod: -0.1 };
const HURLED: Partial<Stance> = { lean: -0.55, twist: 0.35, r: [-0.85, 0.35, 0.4], l: [0.7, 0.55, 0.5], rf: [-0.3, -0.6, 0.6], lf: [0.3, -0.75, 0.4], hang: 1, nod: -0.5 };
const FOLDED: Partial<Stance> = { lean: 0.75, twist: -0.3, r: [-0.6, 0.1, 0.8], l: [0.65, -0.1, 0.85], rf: [-0.25, -0.7, -0.4], lf: [0.3, -0.55, -0.55], hang: 1, nod: -0.4 };
const SKIDS: Partial<Stance> = { drop: 0.5, lean: 0.75, twist: 0.25, r: [-0.45, -0.85, 0.35], l: [0.85, 0.05, -0.3], rf: [-0.45, 0, 0.5], lf: [0.4, 0, -0.55], nod: -0.5 };
const KNEELS: Partial<Stance> = { drop: 0.55, lean: 0.6, r: [-0.45, -0.7, 0.45], l: [0.4, -0.65, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: -0.2 };
const GUARD: Partial<Stance> = { drop: 0.2, lean: 0.12, twist: 0.25, r: [-0.1, 0.05, 0.62], l: [0.12, 0.12, 0.72], rf: [-0.36, 0, -0.25], lf: [0.34, 0, 0.28], nod: 0.15 };
const CROSSED: Partial<Stance> = { drop: 0.26, lean: -0.1, r: [0.12, 0.22, 0.55], l: [-0.12, 0.12, 0.6], rf: [-0.4, 0, -0.35], lf: [0.38, 0, 0.35], nod: 0.25 };
const ROCKED: Partial<Stance> = { drop: 0.25, lean: -0.35, twist: 0.5, r: [-0.9, 0.05, 0.05], l: [0.85, 0.3, 0.1], rf: [-0.42, 0, -0.35], lf: [0.4, 0, 0.3], nod: -0.4 };
const BOUND: Partial<Stance> = { drop: 0.34, lean: 0.12, r: [-0.88, -0.28, 0.22], l: [0.88, -0.28, 0.22], rf: [-0.42, 0, 0.08], lf: [0.42, 0, -0.08], nod: -0.25 };
const BOSS: Beat[] = [
  [0, WATCHES], [K.gone - 0.1, WATCHES], [K.gone + 0.2, LOOKS], [K.turn, LOOKS], [K.one - 0.06, { ...LOOKS, twist: 0.4, nod: -0.35 }], [K.one + 0.05, { ...ROCKED, twist: 0.9 }], [K.one + 0.25, HURLED], [K.two - 0.02, HURLED], [K.two + 0.07, FOLDED],
  [K.ground, FOLDED], [K.bounce - 0.08, HURLED], [K.bounce + 0.06, { ...SKIDS, drop: 0.62 }], [K.slid, SKIDS], [K.slid + 0.2, SKIDS], [K.clash - 0.22, GUARD],
  [K.clash - 0.04, CROSSED], [K.clash + 0.2, { ...CROSSED, drop: 0.34, lean: 0.1 }],
  [K.duck - 0.13, { ...GUARD, twist: -0.75, r: [-0.75, 0.3, -0.45] }], [K.duck, { ...GUARD, lean: 0.3, twist: 0.6, r: [0.15, 0.2, 0.95] }], [K.duck + 0.12, { ...GUARD, lean: 0.25, twist: 0.95, r: [0.55, 0.1, 0.65] }],
  [K.whip - 0.02, { ...GUARD, twist: 0.4 }], [K.whip + 0.08, { ...ROCKED, tip: 0.45 }],
  [K.hook - 0.02, { ...ROCKED, tip: 0.1 }], [K.hook + 0.07, { ...GUARD, drop: 0.3, lean: 0.8, r: [-0.1, -0.35, 0.5], l: [0.1, -0.35, 0.5], nod: 0.35 }],
  [K.caught - 0.15, { ...GUARD, drop: 0.24, lean: 0.35, twist: 0.85, r: [0.55, 0.05, 0.45] }], [K.caught, { ...GUARD, lean: 0.05, twist: -0.45, r: [-0.8, 0.28, 0.6] }], [K.caught + 0.12, { ...GUARD, twist: -0.8, r: [-1, 0.25, -0.1] }],
  [K.wall - 0.18, { ...GUARD, drop: 0.08, lean: -0.32, r: [-0.12, 0.92, -0.25], l: [0.12, 0.92, -0.25], nod: -0.1 }], [K.wall, { ...GUARD, drop: 0.28, lean: 0.6, r: [-0.12, 0.05, 0.95], l: [0.12, 0.05, 0.95] }],
  [K.upper - 0.05, { ...GUARD, drop: 0.24, lean: 0.4 }], [K.upper + 0.06, { ...HURLED, lean: -0.5, nod: -0.75 }], [K.lash - 0.02, HURLED],
  [K.lash + 0.08, { ...HURLED, twist: 0.8, tip: 0.5, nod: 0.1 }], [K.lash2 - 0.02, { ...HURLED, twist: 0.4, tip: 0.2 }], [K.lash2 + 0.08, { ...HURLED, twist: -0.8, tip: -0.5, nod: 0.1 }], [K.lash2 + 0.24, { ...ROCKED, drop: 0.4 }],
  [K.butt - 0.02, { ...GUARD, lean: 0.1, nod: -0.05 }], [K.butt + 0.08, { ...ROCKED, twist: 0, lean: -0.55, nod: -0.8 }], [K.root, { ...ROCKED, lean: 0.25, twist: 0.1, drop: 0.3, nod: 0.3 }],
  [K.held, BOUND], [K.wind + 0.35, { ...BOUND, twist: 0.35, lean: 0.25 }], [K.wind + 0.65, { ...BOUND, twist: -0.35, lean: 0.2 }], [K.blow - 0.25, { ...BOUND, twist: 0, lean: -0.12, nod: -0.3 }],
  [K.blow, { ...BOUND, lean: -0.1 }], [K.blow + 0.07, { ...HURLED, twist: 0, lean: 0.75, hang: 0, drop: 0.3, rf: [-0.4, 0, 0.35], lf: [0.4, 0, 0.35] }], [K.blow + 0.5, { ...SKIDS, lean: 0.8 }], [K.blow + 1, KNEELS], [K.end, KNEELS],
];
const FROZEN: Partial<Stance>[] = [LOOKS, { ...LOOKS, twist: 0.4, r: [-0.5, 0.35, 0.6] }, { drop: 0.12, lean: 0.22, r: [0.02, -0.38, 0.5], l: [-0.02, -0.34, 0.5], nod: 0.15 }];

export function krampus(h: Here, s: number, last: (x: number, z: number, wide: number, hard: number) => void) {
  const { c, dt } = st;
  const { X, Z, G, at, puff, fx, fz, gF } = h;
  const boss = c.victims[0];
  const tall = hisHeight(heightOf(boss));
  const q = tall / 5;
  const B = bossAt(s);
  const M = krampusAt(s);
  /** The top of the boss, in the same measure. */
  const bh = heightOf(boss) / q;
  const g = (x: number, z: number) => G(x * q, z * q);
  /** Something seen from (x, y, z), all in his fifths, up from the ground in the middle. */
  const see = (x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 0, roll = 0) => at(x * q, gF + y * q, z * q, tx * q, gF + ty * q, tz * q, fov, roll);
  const hear = (id: string, vol = 1) => sound(id, fx, fz, 200, vol);
  const now = (t: number) => on(STIR + t);
  const spray = (x: number, y: number, z: number, n: number, speed: number, size = 0.2, col = SNOW) => sparks(X(x * q, z * q), g(x, z) + y * q, Z(x * q, z * q), n, speed * q, { life: 0.8, size: size * q, color: col, fadeTo: ICE, gravity: 9, drag: 0.6, spread: 0.4 });

  // Him.
  if (M.step < 0.995) {
    const w = h.kin(M.x * q, g(M.x, M.z) - 0.02 * tall * (M.y > 0 ? 0 : 1) + M.y * q, M.z * q, M.yaw, s, (M.gone * q) / TALL.krampus / q, 0);
    w.r = tall;
    w.tx = M.step;
    w.ty = Math.max(0.7 * seg(s, 0.2, 0.6) * (1 - 0.5 * seg(s, K.set, K.look - 0.1)), seg(s, K.look, K.look + 0.12) * (1 + 0.8 * Math.exp(-(s - K.look) * 5)), 2.2 * seg(s, K.back, K.found) * (1 - seg(s, K.step, K.step + 0.1))) + 0.8 * seg(s, K.wind, K.blow) * (1 - seg(s, K.blow, K.rise));
  }

  // His sack: on his shoulder, down in the snow, and back up.
  const bag = SACK;
  const off = seg(s, K.stop + 0.1, K.set);
  const back = seg(s, K.lift, K.glance - 0.08);
  if (s < K.away) {
    const w = prop(1, 'sack', X(bag[0] * q, bag[1] * q), g(bag[0], bag[1]) - 0.05 * tall, Z(bag[0] * q, bag[1] * q), 0.45 * tall * (1 - seg(s, K.away - 0.09, K.away)), 1, SNOW);
    w.k = s < K.set ? 1 - off : back;
    // (It comes down hard, and settles.)
    w.h = s > K.set && s < K.lift ? 0.24 * Math.exp(-(s - K.set) * 6) * Math.cos((s - K.set) * 22) + 0.015 * Math.sin(s * 3) : 0;
    w.m = s > K.set && s < K.lift ? 0.5 + 1.1 * Math.exp(-6 * (s - K.set - 0.3) ** 2) + (s > K.gone && s < K.left + 0.4 ? 0.6 : 0) : 0.2;
  }

  // The boss.
  if (boss) {
    seize(boss, X(B.x * q, B.z * q), g(B.x, B.z) + B.y * q, Z(B.x * q, B.z * q));
    boss.spin = B.spin;
    // (He's chilled to the bone, and he'll have it back when it's over; till then he's to be seen for who he is.)
    c.mem[3] = Math.max(c.mem[3] ?? 0, boss.u.slow);
    boss.u.slow = s > K.end - 0.12 ? c.mem[3] : 0;
    boss.u.yaw = c.yaw + B.yaw;
    const strain = s > K.held && s < K.blow ? 0.05 * Math.sin(s * 34) : 0;
    const stance = flow(s, BOSS);
    boss.stance = { ...stance, twist: stance.twist + strain };
    boss.look = s > K.gone + 0.2 && s < K.turn ? 0.75 * Math.sin((s - K.gone) * 3.1) : 0;
  }
  // The rest of them: as the snow left them.
  each((v, i) => {
    if (!i || c.total) return;
    const [x, z] = audience(i, c.victims.length, boss);
    h.put(v, x, G(x, z), z);
    v.iced = true;
    v.u.yaw = c.yaw + Math.atan2(-x, -z) + 0.4 * (rnd(i, 4) - 0.5);
    v.stance = flow(0, [[0, FROZEN[i % 3]]]);
    v.look = 0;
  });

  // The living snow. (Slots 2 to 6; each let go of falls to powder.)
  /** From the ground at (x, z) to (tx, ty, tz): up between `a` and `b`, let go at `z0`, gone by `z1`. */
  const arm = (slot: number, a: number, b: number, z0: number, z1: number, x: number, z: number, tx: number, ty: number, tz: number, wide: number, bow: [number, number, number]) => {
    if (s < a || s > z1) return;
    const w = propTo(slot, 'snowarm', X(x * q, z * q), g(x, z) - 0.3 * q, Z(x * q, z * q), X(tx * q, tz * q), g(tx, tz) + ty * q, Z(tx * q, tz * q), wide * q, 1 - seg(s, z0, z1), SNOW);
    w.h = easeIn(seg(s, a, b)) * 0.7 + 0.3 * seg(s, a, b);
    w.k = 0;
    w.m = slot * 1.3 + Math.floor(a * 3);
    const [cs, sn] = [Math.cos(c.yaw), Math.sin(c.yaw)];
    [w.nx, w.ny, w.nz] = [(cs * bow[0] + sn * bow[2]) * q, bow[1] * q, (-sn * bow[0] + cs * bow[2]) * q];
    return w;
  };
  /** Off to the side of the two of them, `n` toward the camera, `f` toward him. */
  const by = (n: number, f: number): [number, number] => [B.x + N[0] * n + F[0] * f, B.z + N[1] * n + F[1] * f];
  /** A whip of it, over and into him from the side: `n` which side. */
  const whip = (slot: number, hit: number, n: number) => {
    const [x, z] = by(3.6 * n, 0.6);
    const k = seg(s, hit - 0.12, hit);
    const past = seg(s, hit, hit + 0.18);
    const [tx, tz] = by(lerp(2.6, 0.55, easeIn(k)) * n - 1.5 * past * n, 0.15);
    arm(slot, hit - 0.42, hit - 0.08, hit + 0.1, hit + 0.45, x, z, tx, lerp(bh * 1.35, bh * 0.68, easeIn(k)) - bh * 0.3 * past, tz, 0.42, [N[0] * n * 1.4, 3.4 * (1 - 0.5 * k), N[1] * n * 1.4]);
  };
  whip(2, K.whip, -1);
  whip(3, K.lash, 1);
  whip(4, K.lash2, -1);
  // A wall of it, up between them, as the boss's fists come down.
  for (const [i, n] of [1.5, 0, -1.5].entries()) {
    const [x, z] = by(n * 1.15, 1.15);
    const [tx, tz] = by(n * -0.7, 0.8);
    arm(2 + i + (i === 0 ? 3 : 0), K.wall - 0.3 + i * 0.03, K.wall - 0.03, K.wall + 0.03, K.wall + 0.36, x, z, tx, bh * (0.86 + 0.1 * (i === 1 ? 1 : 0)), tz, 0.62, [N[0] * n * 0.6, 1.3, N[1] * n * 0.6]);
  }
  // What holds him: round his legs and up, and one to each wrist.
  if (s > K.root && s < K.blow + 0.4) {
    const loose = seg(s, K.blow, K.blow + 0.28);
    const tight = sm(seg(s, K.root + 0.1, K.held));
    const [bx, bz] = by(0, 0);
    const w = prop(2, 'snowarm', X(bx * q, bz * q), g(B.x, B.z) - 0.1 * q, Z(bx * q, bz * q), (0.27 + 0.03 * Math.sin(s * 9)) * q, 1 - loose, SNOW);
    [w.h, w.k, w.m] = [easeOut(seg(s, K.root, K.held)), 2.7, 1];
    [w.nx, w.ny, w.nz] = [lerp(2.1, 1.25, tight) * 0.24 * bh * q, 0.46 * bh * q, lerp(1.6, 0.92, tight) * 0.24 * bh * q];
    for (const n of [1, -1]) {
      const [x, z] = by(1.7 * n, -0.5);
      const [tx, tz] = by(0.355 * bh * n, 0.09 * bh);
      arm(n > 0 ? 3 : 4, K.root + 0.06, K.held - 0.05, K.blow, K.blow + 0.28, x, z, tx, 0.52 * bh, tz, 0.24, [N[0] * n * 0.5, 1.1, N[1] * n * 0.5]);
    }
  }
  // And up out of the ground to his fist, for as long as he's drawing it back.
  for (const n of [1, -1]) {
    const [x, z] = [M.x + F[0] * 0.9 + N[0] * 1.5 * n, M.z + F[1] * 0.9 + N[1] * 1.5 * n];
    const w = arm(n > 0 ? 5 : 6, K.wind + 0.05, K.wind + 0.5, K.blow - 0.03, K.blow + 0.12, x, z, x, 3, z, 0.26, [N[0] * n * 1.3 + F[0] * 1.2, 1.5, N[1] * n * 1.3 + F[1] * 1.2]);
    if (w) w.ty = -1000;
  }

  effects();
  shots();
  pose(flow(s, [[0, CALLS], [1.2, CALLS], [2.4, STANDS], [K.one, STANDS], [K.one + 0.1, FLINCH], [K.two + 0.3, STANDS], [K.end, STANDS]]));
  if (now(0)) act('Idle', 0.3, true);

  // ---------------------------------------------------------------------------------------- what's thrown up, heard and felt

  function effects() {
    /** (Snow thrown up, in his fifths.) */
    const up = (slot: number, t0: number, x: number, z: number, r: number, k: number, lift = 0, wx = 0, wz = 0) => puff(slot, t0, x * q, z * q, r * q, k, lift * q, wx * q, wz * q);
    /** He's gone from there, or come: a line of light, and the snow drawn up after it. */
    const flashed = (t: number, x: number, y: number, z: number) => {
      if (!now(t)) return;
      const [wx, wy, wz] = [X(x * q, z * q), g(x, z) + y * q, Z(x * q, z * q)];
      for (let i = 0; i < 5; i++) {
        const [ox, oz, o] = [(rnd(i, t) - 0.5) * 1.5 * q, (rnd(i, t + 1) - 0.5) * 1.5 * q, rnd(i, t + 2)];
        streak(wx + ox, wy + o * 1.5 * q, wz + oz, wx + ox, wy + (3.2 + o * 2.4) * q, wz + oz, (0.05 + 0.07 * o) * q, 0.16 + 0.12 * o, i ? ICE : '#ffffff');
      }
      card({ x: wx, y: wy + 2.6 * q, z: wz, tile: 'glint', size: 4.5 * q, grow: 0.1, life: 0.16, color: '#dff4ff' });
      spray(x, y + 2, z, 22, 4, 0.12, ICE);
      light(wx, wy + 2.5 * q, wz, 7, 12 * q, 0.2, ICE);
      hear('blink', 1);
    };
    const landed = (t: number, x: number, y: number, z: number, size: number) => {
      if (!now(t)) return false;
      const [wx, wy, wz] = [X(x * q, z * q), g(x, z) + y * q, Z(x * q, z * q)];
      card({ x: wx, y: wy, z: wz, tile: 'burst', size: 1.2 * size * q, grow: 3, life: 0.18, color: '#ffffff' });
      card({ x: wx, y: wy, z: wz, tile: 'shock', size: 0.8 * size * q, grow: 6, life: 0.3, color: ICE });
      spray(x, y, z, Math.round(16 * size), 7 * size, 0.16);
      light(wx, wy, wz, 6 * size, 10 * q, 0.14, '#dff4ff');
      return true;
    };
    const hit = (frac: number) => boss && chip(boss, frac);

    // Out of the white.
    // (Behind him, so that he's dark against it.)
    up(10, -0.05, -13.6, 0.6, 6, 0.7, 0, 0.5, 0);
    up(11, 0.25, -12, 2.2, 6.5, 0.6, 0, 0.8, 0);
    if (now(K.bells)) hear('rumble', 0.6);
    for (let i = 0; i < 4; i++)
      if (now(0.1 + i * 0.53)) {
        // (Each foot, and what's on his belt.)
        const m = krampusAt(0.1 + i * 0.53);
        hear('bell', 0.5 + 0.12 * i);
        hear('slam', 0.35 + 0.1 * i);
        spray(m.x + 0.3, 0.1, m.z, 10, 2, 0.16);
        shake(0.14 + 0.06 * i);
      }
    if (now(K.heave)) hear('swing_heavy', 0.7);
    up(12, K.set - 0.02, bag[0], bag[1], 3, 0.2);
    if (now(K.set)) {
      hear('slam', 1);
      hear('bell', 0.9);
      hear('boom', 0.6);
      shake(1.1);
      crater(X(bag[0] * q, bag[1] * q), Z(bag[0] * q, bag[1] * q), 0.8 * q);
    }
    if (now(K.look)) {
      hear('charge', 0.7);
      hear('shimmer', 0.8);
    }
    dark(0.24 + 0.2 * seg(s, K.look, K.gone) * (1 - seg(s, K.gone, K.gone + 0.2)) + 0.16 * sm(seg(s, K.back, K.found)) * (1 - seg(s, K.one - 0.05, K.one)) + 0.34 * sm(seg(s, K.wind, K.blow - 0.1)) * (1 - seg(s, K.blow, K.blow + 0.05)) - 0.24 * seg(s, K.end - 1.3, K.end), s > K.wind && s < K.blow ? '#16233f' : '#7f97b8');

    flashed(K.gone, BAG[0], 0, BAG[1]);
    up(13, K.gone, BAG[0], BAG[1], 2.6, 0.5);
    // Where is he? (The wind; and a bell, once, from the wrong side.)
    if (now(K.left)) hear('cast_wind', 0.5);
    if (now(K.left + 0.35)) hear('bell', 0.35);
    if (now(K.right + 0.1)) hear('swing_1', 0.6);
    if (now(K.back + 0.1)) hear('bell', 0.9);
    if (now(K.found)) {
      hear('gather', 1);
      hear('charge', 0.6);
    }
    if (now(K.one - 0.2)) hear('swing_heavy', 1);

    const at1 = bossAt(K.one);
    if (landed(K.one, at1.x + 0.2, bh * 0.8, at1.z + 0.2, 1.5)) {
      impact(0.15);
      flash(0.45);
      shake(1.8);
      punch(1);
      hear('hit_heavy');
      hear('explosion', 0.8);
      hear('finisher', 0.5);
      hit(0.08);
    }
    up(14, K.one, 0, 0, 5, 0.15);
    if (s > K.one + 0.05 && s < K.two) {
      lines(0.8);
      if (dt > 0) spray(B.x, B.y + 1.4, B.z, 4, 3, 0.2);
    }
    const behind = krampusAt(K.step - 0.1);
    flashed(K.step, behind.x, behind.y, behind.z);
    const there = krampusAt(K.there + 0.1);
    flashed(K.there, there.x, there.y, there.z);
    const at2 = bossAt(K.two);
    if (landed(K.two, at2.x + 0.3, at2.y + bh * 0.5, at2.z, 1.6)) {
      impact(0.15);
      flash(0.45);
      shake(2);
      punch(1);
      hear('hit_heavy');
      hear('explosion', 0.9);
      hit(0.08);
    }
    if (s > K.two + 0.05 && s < K.ground) lines(0.9);
    const g1 = bossAt(K.ground);
    const g2 = bossAt(K.bounce);
    up(15, K.ground, g1.x, g1.z, 5.5, 0.12, 0, -3, 1.5);
    up(16, K.bounce, g2.x, g2.z, 4.5, 0.2, 0, -4, 2);
    for (const [t, p, r] of [[K.ground, g1, 1.7], [K.bounce, g2, 1.2]] as const)
      if (now(t)) {
        crush(X(p.x * q, p.z * q), Z(p.x * q, p.z * q), 3 * q);
        crater(X(p.x * q, p.z * q), Z(p.x * q, p.z * q), r * q);
        hear('slam');
        hear('boom', 0.8);
        shake(1.3);
        if (p === g1) hit(0.03);
      }
    if (s > K.bounce && s < K.slid && dt > 0) {
      spray(B.x - F[0] * 0.6, 0.2, B.z - F[1] * 0.6, 7, 5, 0.24);
      shake(0.35);
    }
    if (now(K.bounce + 0.05)) hear('rumble', 0.9);
    const lands = krampusAt(K.two + 0.5);
    up(17, K.two + 0.44, lands.x, lands.z, 4, 0.15);
    if (now(K.two + 0.44)) {
      hear('slam', 0.8);
      shake(0.6);
    }
    if (now(K.charge - 0.4)) hear('swing_2', 0.6);

    // At him.
    if (now(K.charge)) hear('charge', 1);
    if (s > K.charge && s < K.clash) {
      if (dt > 0) spray(M.x + F[0] * 0.8, 0.2, M.z + F[1] * 0.8, 9, 6, 0.26);
      shake(0.3 + 0.4 * seg(s, K.charge, K.clash));
      lines(0.5 * seg(s, K.charge, K.clash));
    }
    for (let i = 0; i < 4; i++) {
      const t = K.charge + 0.16 + i * 0.2;
      const m = krampusAt(t);
      up(18 + i, t, m.x, m.z, 2.6, 0.45, 0, F[0] * 2, F[1] * 2);
      if (now(t)) hear('slam', 0.6);
    }
    const front = (t: number, f: number): [number, number] => {
      const b = bossAt(t);
      return [b.x + F[0] * f, b.z + F[1] * f];
    };
    const [cx, cz] = front(K.clash, 0.7);
    if (landed(K.clash, cx, bh * 0.75, cz, 1.3)) {
      // (And whatever else was standing about there isn't.)
      crush(X(cx * q, cz * q), Z(cx * q, cz * q), 7 * q);
      flash(0.25);
      shake(1.3);
      punch(0.7);
      hear('clang_big', 0.7);
      hear('hit_heavy');
      hit(0.02);
    }
    up(22, K.clash, cx, cz, 5, 0.1);
    if (now(K.duck - 0.06)) hear('swing_heavy', 0.8);
    /** One of the blows they trade: what it's worth, how loud, how big. */
    const blow = (t: number, f: number, y: number, size: number, frac: number, id = 'hit_2') => {
      const [x, z] = front(t, f);
      if (!landed(t, x, y, z, size)) return;
      hear(id);
      hear('hit_heavy', 0.4 + 0.3 * size);
      shake(0.5 + 0.5 * size);
      punch(0.35 * size);
      if (frac) hit(frac);
    };
    for (const t of [K.whip, K.lash, K.lash2]) if (now(t - 0.36)) hear('cast_ice', 0.8);
    blow(K.whip, 0.1, bh * 0.7, 1.1, 0.04, 'hit_spell');
    blow(K.hook, 0.55, bh * 0.52, 0.9, 0.04, 'hit_1');
    // (His, for once.)
    if (now(K.caught)) {
      const [x, z] = front(K.caught, 0.75);
      landed(K.caught, x, 4, z, 0.8);
      hear('hit_3');
      hear('bell', 0.6);
      shake(0.8);
    }
    if (now(K.wall - 0.3)) hear('cast_ice', 1);
    const [wx, wz] = front(K.wall, 1);
    up(23, K.wall, wx, wz, 5, 0.35, 0.8);
    if (landed(K.wall, wx, bh * 0.7, wz, 1.2)) {
      hear('blast_frost', 0.8);
      hear('block', 1);
      shake(1);
    }
    blow(K.upper, 0.45, bh * 0.92, 1.3, 0.05, 'hit_2');
    if (now(K.upper)) impact(0.07);
    blow(K.lash, 0.1, bh * 0.9, 1.1, 0.04, 'hit_spell');
    blow(K.lash2, 0.1, bh * 0.75, 1.1, 0.04, 'hit_spell');
    blow(K.butt, 0.6, bh * 0.95, 1.35, 0.05, 'hit_3');
    if (now(K.butt)) {
      hear('clang_big', 0.5);
      impact(0.07);
    }
    if (s > K.butt && s < K.butt + 0.32 && dt > 0) spray(B.x, 0.15, B.z, 6, 4, 0.22);

    // Held.
    if (now(K.root)) {
      hear('cast_ice', 1);
      hear('rumble', 1);
    }
    if (now(K.held)) {
      hear('hit_magic', 0.9);
      shake(0.7);
    }
    if (s > K.wind && s < K.blow) {
      const k = seg(s, K.wind, K.blow);
      shake(0.12 + 0.4 * k * k);
      // All of it about them, coming in to his hand.
      if (dt > 0)
        for (let i = 0; i < 3; i++) {
          const a = rnd(Math.floor(s * 60), i) * TAU;
          const r = 2.5 + 3 * rnd(Math.floor(s * 60), i + 5);
          const [x, z] = [M.x + F[0] * 1.1 + Math.cos(a) * r, M.z + F[1] * 1.1 + Math.sin(a) * r];
          streak(X(x * q, z * q), g(x, z) + (0.3 + 3 * rnd(i, s)) * q, Z(x * q, z * q), X(lerp(x, M.x + F[0] * 1.1, 0.45) * q, lerp(z, M.z + F[1] * 1.1, 0.45) * q), g(x, z) + 3 * q, Z(lerp(x, M.x + F[0] * 1.1, 0.45) * q, lerp(z, M.z + F[1] * 1.1, 0.45) * q), 0.045 * q, 0.14, i ? ICE : '#ffffff');
        }
      lines(0.35 * k);
      const f = fist();
      card({ x: f[0], y: f[1], z: f[2], tile: 'flare', size: (0.8 + 2.4 * k) * q, life: 0.06, color: ICE });
      light(f[0], f[1], f[2], 3 + 6 * k, 9 * q, 0.06, ICE);
    }

    // And that.
    const [bx, bz] = front(K.blow, 0.3);
    if (now(K.blow)) {
      // (The hole it leaves is where the boss is driven to: they're both to be seen.)
      last((bx - F[0] * 4.6) * q, (bz - F[1] * 4.6) * q, 2.6 * q, 1.3);
      landed(K.blow, bx, bh * 0.6, bz, 2.2);
      hear('blast_frost', 1);
      hear('bell', 1);
      for (let i = 0; i < 12; i++) {
        // (Out through the back of him.)
        const a = (rnd(i, 1) - 0.5) * 1.1;
        const [dx, dz] = [-(F[0] * Math.cos(a) - F[1] * Math.sin(a)), -(F[1] * Math.cos(a) + F[0] * Math.sin(a))];
        const far = 5 + 7 * rnd(i, 2);
        const y = bh * (0.35 + 0.5 * rnd(i, 3));
        streak(X((bx + dx) * q, (bz + dz) * q), g(bx, bz) + y * q, Z((bx + dx) * q, (bz + dz) * q), X((bx + dx * far) * q, (bz + dz * far) * q), g(bx, bz) + y * 1.2 * q, Z((bx + dx * far) * q, (bz + dz * far) * q), (0.08 + 0.14 * rnd(i, 4)) * q, 0.22 + 0.2 * rnd(i, 5), i % 3 ? ICE : '#ffffff');
      }
    }
    // (All of it the way he's hitting, and none of it in front of him.)
    up(25, K.blow + 0.02, bx - F[0] * 5 - N[0] * 1.5, bz - F[1] * 5 - N[1] * 1.5, 6.5, 0.3, 0, -F[0] * 12, -F[1] * 12);
    up(26, K.blow + 0.05, bx - F[0] * 8 - N[0] * 3, bz - F[1] * 8 - N[1] * 3, 8, 0.6, 0, -F[0] * 10, -F[1] * 10);
    if (s > K.blow && s < K.blow + 0.5) {
      lines(0.9 * (1 - seg(s, K.blow + 0.2, K.blow + 0.5)));
      if (dt > 0) spray(B.x, 0.2, B.z, 6, 6, 0.24);
    }

    // Home.
    if (now(K.dash)) {
      hear('dive', 0.9);
      flash(0.12);
    }
    if (s > K.dash && s < K.bag) {
      const p = krampusAt(Math.max(K.dash, s - 0.09));
      if (dt > 0) {
        spray(p.x, 0.3, p.z, 10, 5, 0.24);
        for (const y of [1, 2.2, 3.6]) streak(X(p.x * q, p.z * q), g(p.x, p.z) + y * q, Z(p.x * q, p.z * q), X(M.x * q, M.z * q), g(M.x, M.z) + y * q, Z(M.x * q, M.z * q), 0.09 * q, 0.2, ICE);
      }
      lines(0.5);
    }
    up(27, K.bag, BAG[0], BAG[1], 3.4, 0.25);
    if (now(K.bag)) hear('slam', 0.7);
    if (now(K.lift + 0.1)) {
      hear('swing_2', 0.7);
      hear('bell', 0.7);
    }
    if (now(K.glance + 0.1)) hear('shimmer', 0.6);
    flashed(K.away, BAG[0], 0, BAG[1]);
    up(28, K.away, BAG[0], BAG[1], 3.4, 0.55);
    if (now(K.away)) hear('bell', 0.9);
    if (now(K.away + 0.35)) hear('bell', 0.3);
  }
  /** About where his right fist is as he draws it back. */
  function fist(): [number, number, number] {
    const [x, z] = [M.x + F[0] * 1.15 + N[0] * -0.95, M.z + F[1] * 1.15 + N[1] * -0.95];
    return [X(x * q, z * q), g(x, z) + 3.0 * q, Z(x * q, z * q)];
  }

  // ------------------------------------------------------------------------------------------------------------- the shots

  function shots() {
    showAll();
    // (How the ground lies under what's looked at, against the middle: he may be down a bank, or up one.)
    const rise = (x: number, z: number) => (g(x, z) - gF) / q;
    /** Along the fight. */
    const fight = (n: number, f: number): [number, number] => {
      const mid = [(B.x + M.x) / 2, (B.z + M.z) / 2];
      return [mid[0] + N[0] * n + F[0] * f, mid[1] + N[1] * n + F[1] * f];
    };
    const view = (n: number, f: number, y: number, ty: number, fov = 0, roll = 0, tn = 0, tf = 0) => {
      const [x, z] = fight(n, f);
      const [tx, tz] = fight(tn, tf);
      const r = rise(tx, tz);
      see(x, y + r, z, tx, ty + r, tz, fov, roll);
    };
    if (s < 1.2) {
      // Over the boss's shoulder: something's coming.
      const k = seg(s, 0, 1.2);
      see(3.6 - 0.4 * k, bh * 0.86, 3.5, -8.6, 2.5, -2.3, -6);
    } else if (s < K.stop + 0.1) {
      // From down in the snow, and he comes right up to it.
      const k = seg(s, 1.2, K.stop + 0.1);
      see(-4.9 + 0.5 * k, 0.9, -5.0 - 1.1 * k, M.x + 0.2, 2.8 + 0.1 * k, M.z, 8, -0.04);
    } else if (s < K.look - 0.16) {
      // It comes down in front of you.
      const k = sm(seg(s, K.stop + 0.1, K.set));
      see(-4.4, 1.5 + 0.2 * k, -8.6 + 0.7 * k, lerp(-7.3, -6.8, k), lerp(2.9, 2.2, k), -2.2, 2);
    } else if (s < K.gone - 0.22) {
      // Those eyes.
      const k = seg(s, K.look - 0.16, K.gone - 0.22);
      const d = 4.6 - 0.8 * k;
      see(BAG[0] + (Math.sin(SET_YAW) - 0.18) * d, 3.95, BAG[1] + Math.cos(SET_YAW) * d, BAG[0] + 0.12, 4.15, BAG[1], -14, 0.03);
      key(2.2, '#cfe8ff', 6 * q);
    } else if (s < K.turn + 0.12) {
      // Where...? Left; right, straight past the boss; and back.
      const to = (p: readonly [number, number]) => Math.atan2(p[0] - EYE[0], p[1] - EYE[1]);
      const [bag1, him] = [to(BAG), to([0.2, 0.4])];
      const rows: [number, number][] = [[K.gone + 0.22, bag1], [K.left + 0.5, bag1 - 0.62], [K.left + 0.62, bag1 - 0.64], [K.back - 0.2, him + 0.88], [K.back + 0.06, him + 0.9], [K.found, him]];
      vanish();
      let a = rows[0][1];
      for (let i = 1; i < rows.length; i++) if (s > rows[i - 1][0]) a = lerp(rows[i - 1][1], rows[i][1], sm(seg(s, rows[i - 1][0], rows[i][0])));
      // (Held by somebody whose hands aren't steady.)
      const jit = seg(s, K.gone, K.left) * (1 - seg(s, K.found, K.found + 0.2));
      a += 0.012 * Math.sin(s * 11) * jit;
      const near = sm(seg(s, K.found - 0.05, K.turn + 0.1));
      const [ex, ez] = [EYE[0] + 2.2 * near, EYE[1] + 3.0 * near];
      const d = 9;
      const [tx, tz] = [lerp(EYE[0] + Math.sin(a) * d, 0.35, near), lerp(EYE[1] + Math.cos(a) * d, 0.8, near)];
      const over = sm(seg(s, K.back, K.found));
      see(ex, 2.1 - 0.5 * near, ez, tx, lerp(2.3, lerp(3.6, 4.0, near), over) + 0.05 * Math.sin(s * 8.3) * jit, tz, 6 - 11 * near, 0.03 * Math.sin(s * 2.2) * jit);
    } else if (s < K.one + 0.1) {
      see(3.9, 1.3, -5.6, 0.5, 3.3, 0.7, 6, -0.06);
    } else if (s < K.two - 0.1) {
      // Along with the boss; and look who's there.
      const k = seg(s, K.one + 0.1, K.two - 0.1);
      const [x, z] = [B.x + N[0] * 7.6 + F[0] * (0.6 + 1.2 * k), B.z + N[1] * 7.6 + F[1] * (0.6 + 1.2 * k)];
      const r = rise(B.x, B.z);
      see(x, 2.2 + r, z, B.x + F[0] * (0.4 + 1.4 * k), B.y + bh * 0.52 + 0.3 + r, B.z + F[1] * (0.4 + 1.4 * k), 12, 0.05);
    } else if (s < K.ground - 0.02) {
      const p = bossAt(K.two);
      const k = easeIn(seg(s, K.two + 0.04, K.ground));
      const r = rise(p.x, p.z);
      see(p.x + N[0] * 6.4 - F[0] * 2.2, 1.0 + r, p.z + N[1] * 6.4 - F[1] * 2.2, lerp(p.x + F[0] * 0.8, B.x, k), lerp(p.y + 2.6, B.y + 2, k) + r, lerp(p.z + F[1] * 0.8, B.z, k), 14, -0.08);
    } else if (s < K.slid + 0.05) {
      // End over end, and away from you.
      const e = bossAt(K.slid);
      const r = rise(e.x, e.z);
      see(e.x + N[0] * 7 - F[0] * 1.4, 1.2 + r, e.z + N[1] * 7 - F[1] * 1.4, B.x + F[0] * 0.3, 1.7 + 0.5 * B.y + r, B.z + F[1] * 0.3, 10, 0.05);
    } else if (s < K.clash - 0.1) {
      // Past the boss, getting up: here he comes.
      const k = seg(s, K.slid + 0.05, K.clash - 0.1);
      const r = rise(B.x, B.z);
      see(B.x - F[0] * 3.6 + N[0] * (3.7 - 0.4 * k), 1.5 + 0.4 * k + r, B.z - F[1] * 3.6 + N[1] * (3.7 - 0.4 * k), B.x + F[0] * 4, 2.3 + 0.3 * k + r, B.z + F[1] * 4, 6, 0.04);
    } else if (s < K.hook - 0.2) {
      const k = seg(s, K.clash - 0.1, K.hook - 0.2);
      view(8.0 - 0.9 * k, -1.2 + 2.2 * k, 2.0, 2.5, 6, 0.03);
    } else if (s < K.wall - 0.36) {
      // Round behind the boss's shoulder, and in: his face, when he's hit.
      const k = seg(s, K.hook - 0.2, K.wall - 0.36);
      view(5.6 - 0.5 * k, -3.0 + 0.3 * k, 2.9, 3.2, 0, -0.05, 0, 0.4);
    } else if (s < K.upper + 0.1) {
      const k = seg(s, K.wall - 0.36, K.upper + 0.1);
      view(5.6 + 0.5 * k, 4.4 - 1.6 * k, 1.5, 2.8, 6, 0.05);
    } else if (s < K.butt - 0.2) {
      // From underneath.
      const k = seg(s, K.upper + 0.1, K.butt - 0.2);
      view(7.6 - 0.4 * k, -0.4 - 1.2 * k, 0.9, 3.1, 14, -0.05);
    } else if (s < K.root - 0.02) {
      view(5.4, 0.4, 3.4, 3.4, 2, 0.06);
    } else if (s < K.wind + 0.32) {
      // Down where it's coming up from.
      const k = sm(seg(s, K.root, K.held));
      const r = rise(B.x, B.z);
      see(B.x - F[0] * 0.6 + N[0] * 6.4, 1.4 + 0.3 * k + r, B.z - F[1] * 0.6 + N[1] * 6.4, B.x + F[0] * 0.9, lerp(1.9, 2.5, k) + r, B.z + F[1] * 0.9, 6, -0.03);
    } else if (s < K.blow - 0.1) {
      // Up past the boss at him, and that hand going back.
      const k = seg(s, K.wind + 0.32, K.blow - 0.1);
      const r = rise(M.x, M.z);
      const d = 5.6 - 1.3 * k;
      see(M.x - F[0] * d * 0.86 + N[0] * d * 0.5, 1.5 + 0.3 * k + r, M.z - F[1] * d * 0.86 + N[1] * d * 0.5, M.x, 3.3 + 0.35 * k + r, M.z, 6 - 6 * k, 0.05 + 0.05 * k);
    } else if (s < K.rise + 0.1) {
      // All of it: him, and the boss, and everyone who was watching.
      const p = bossAt(K.blow);
      const k = easeOut(seg(s, K.blow, K.rise));
      const r = rise(p.x, p.z);
      const n = 6.6 + 1.9 * k;
      see(p.x + N[0] * n + F[0] * (1.4 - 0.6 * k), 3.2 + 1.1 * k + r, p.z + N[1] * n + F[1] * (1.4 - 0.6 * k), p.x + F[0] * (0.9 - 1.7 * k), 2.6 - 0.7 * k + r, p.z + F[1] * (0.9 - 1.7 * k), 6, -0.05 * (1 - k));
    } else if (s < K.lift + 0.12) {
      // From beside his sack: he's a long way off, and then he isn't.
      const k = sm(seg(s, K.dash, K.bag));
      see(BAG[0] - 3.6, 1.6, BAG[1] - 5.8, lerp(M.x, BAG[0] + 0.8, 0.45), 2.3 + 0.6 * k, lerp(M.z, BAG[1] - 0.4, 0.45), 8, 0.03);
    } else {
      // A look back; and just the snow.
      const k = sm(seg(s, K.lift + 0.12, K.glance + 0.2));
      const o = sm(seg(s, K.away + 0.05, K.end));
      see(-10.4 + 0.6 * k, 2.1 + 0.4 * k, -9.4 + 1.1 * k, lerp(-6.7, -6.0, o), lerp(3.1, 2.3, o), -1.6 + 0.8 * o, 4, 0);
      key(2, '#dcecff', 12 * q);
    }
  }
}
const STANDS: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0 };
const CALLS: Partial<Stance> = { drop: 0.3, lean: 0.3, r: [-0.5, -0.45, 0.7], l: [0.5, -0.45, 0.7], rp: 0.8, lp: 0.8, rf: [-0.42, 0, 0.26], lf: [0.42, 0, -0.26], nod: 0 };
const FLINCH: Partial<Stance> = { drop: 0.16, lean: -0.15, r: [-0.4, 0.25, 0.5], l: [0.4, 0.3, 0.5], rf: [-0.36, 0, -0.2], lf: [0.36, 0, 0.12], nod: 0.1 };
