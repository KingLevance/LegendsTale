/* Whiteout: snow comes down over the whole field, and lies; those standing in it are counted, a light of ice for each, and
   something gets up out of it to suit (snowfield.ts says what, for how many). (See moves.ts and spellcuts.ts for how a cut
   reads; snowway.ts for how each creature moves; props24.ts for what's seen; snow.ts for the snow lying about.) */
import {
  act, apart, aside, bareHands, beats, camAt, card, chip, crater, crush, type CutProp, type CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seg, seize, shake,
  showAll, slow, sm, sound, sparks, st, stand, streak, up,
} from './cutaway';
import { defineMove, setBoss } from './moves';
import { HUNG } from './moves8';
import { audience, krampus, roomFor } from './krampus';
import { BLOWS, HELD, KRAMPUS, KRAMPUS_LASTS, krampusPace } from './krampusway';
import { freshSnow, GRUDGE, lord, SNOW_REACH, SNOW_TIERS, snowComes, snowCount, snowTier, snowWorth, track } from './snowfield';
import { LONG, MAN, OLD, shineAt, TALL, TUSKS, WOLF, YETI } from './snowway';
import { type Beat, flow, REST as EASE, type Stance } from './stance';

const TAU = Math.PI * 2;
const ICE = '#8fd6ff';
const SNOW = '#f4faff';
const PALE = '#a9bfd8';
/** The northern lights: green, blue and violet. */
const NORTH = ['#2dffb4', '#3aa0ff', '#a455ff'];

const OP = {
  flake: 0.1, // one flake
  touch: 0.95, // on the end of a finger
  blow: 1.25, // blown off it
  lies: 2.35, // and it's all white
  count: 2.5, // who's in it?
  sum: 3.75,
  fall: 4.05,
  /** The creature's own time begins. */
  stir: 4.4,
};
/** How far off the middle of them all is, at least. */
const OFF = 12.5;

const REST: Partial<Stance> = { drop: 0.03, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0 };
const OFFERED: Partial<Stance> = { drop: 0.04, twist: 0.2, r: [-0.1, 0.16, 0.9], rp: 0.6, l: [0.38, -0.86, 0.02], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.12 };
const BLOWN: Partial<Stance> = { drop: 0.08, lean: 0.16, twist: 0.32, r: [-0.1, 0.2, 0.96], rp: 0.4, l: [0.45, -0.75, -0.25], rf: [-0.34, 0, -0.16], lf: [0.32, 0, 0.24], nod: -0.1 };
const WIDE: Partial<Stance> = { drop: 0.06, lean: -0.12, r: [-0.85, 0.42, 0.3], l: [0.85, 0.42, 0.3], rp: 0.7, lp: 0.7, rf: [-0.36, 0, 0.14], lf: [0.36, 0, -0.16], nod: -0.25 };
const DOWN: Partial<Stance> = { drop: 0.3, lean: 0.3, r: [-0.5, -0.45, 0.7], l: [0.5, -0.45, 0.7], rp: 0.8, lp: 0.8, rf: [-0.42, 0, 0.26], lf: [0.42, 0, -0.26], nod: 0 };
const WAVED: Partial<Stance> = { ...REST, r: [-0.5, 0.85, 0.2], rp: 0.4, nod: -0.25 };
const BOWED: Partial<Stance> = { drop: 0.06, lean: 0.55, r: [-0.05, -0.35, 0.6], l: [0.5, -0.75, -0.3], rf: [-0.24, 0, -0.14], lf: [0.26, 0, 0.12], nod: 0.35 };

/** Foes: cold, and looking about them; hit; and too great to be thrown, and knowing it. */
const COLD: Partial<Stance> = { drop: 0.12, lean: 0.22, r: [0.02, -0.38, 0.5], l: [-0.02, -0.34, 0.5], nod: 0.15 };
const WARY: Partial<Stance> = { drop: 0.16, lean: -0.05, r: [-0.6, -0.3, 0.55], l: [0.6, -0.2, 0.55], rf: [-0.4, 0, 0.25], lf: [0.4, 0, -0.25], nod: -0.2 };
const DAZED: Partial<Stance> = { drop: 0.2, lean: 0.35, tip: 0.2, r: [-0.4, -0.85, 0.3], l: [0.4, -0.85, 0.3], rf: [-0.36, 0, 0.1], lf: [0.36, 0, -0.14], nod: 0.4 };
const REELED: Partial<Stance> = { drop: 0.28, lean: -0.42, twist: 0.4, r: [-0.95, 0.1, 0.1], l: [0.9, 0.35, 0.1], rf: [-0.4, 0, -0.4], lf: [0.42, 0, 0.3], nod: -0.35 };
const KNEELED: Partial<Stance> = { drop: 0.55, lean: 0.6, r: [-0.45, -0.7, 0.45], l: [0.4, -0.65, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.3 };

/** One hopped, thrown or pushed about: each row a time, a place (x, z, from the middle of them all), and how high the way there
    goes over; [t, x, z, over]. Gives x, z, the height, and how far through a throw it is (0 while it's on the ground). */
type Hop = [number, number, number, number];
function hops(t: number, rows: Hop[]): [number, number, number, number] {
  let i = 0;
  while (i < rows.length - 1 && t >= rows[i + 1][0]) i++;
  const a = rows[i];
  const b = rows[i + 1];
  if (!b || t <= a[0]) return [a[1], a[2], 0, 0];
  const k = (t - a[0]) / (b[0] - a[0]);
  const e = b[3] > 0 ? k : sm(k);
  return [lerp(a[1], b[1], e), lerp(a[2], b[2], e), 4 * b[3] * k * (1 - k), b[3] > 0.4 ? k : 0];
}
/** `seg`, by the creature's own clock. */
const since = (s: number) => (a: number, b: number) => (s <= a ? 0 : s >= b ? 1 : (s - a) / (b - a));
/** How far round one turning to a new way is. */
const veer = (a: number, b: number, k: number) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * sm(k);

/** The place, for this frame: worked out once and used all through. */
export interface Here {
  fx: number;
  fz: number;
  gF: number;
  D: number;
  X(x: number, z: number): number;
  Z(x: number, z: number): number;
  /** The land there. */
  G(x: number, z: number): number;
  at(x: number, y: number, z: number, tx: number, ty: number, tz: number, fov?: number, roll?: number): void;
  /** The creature, at (x, z), turned `yaw` from straight away from the caster, `s` into its time. */
  kin(x: number, y: number, z: number, yaw: number, s: number, gone: number, melted?: number): CutProp;
  /** Someone caught, at (x, y, z): the great among them only ever on the ground. */
  put(v: CutVictim, x: number, y: number, z: number, spin?: number, scale?: number, flat?: boolean): void;
  /** Where one stood to begin with (having been driven back by the snow), no more than `r` from the middle. */
  home(v: CutVictim, i: number, r: number): [number, number];
  /** Snow thrown up at (x, z), from `t0` on (the creature's time). */
  puff(slot: number, t0: number, x: number, z: number, r: number, k: number, lift?: number, wx?: number, wz?: number): void;
}

const burst = (x: number, y: number, z: number, n: number, speed: number, size = 0.16) => sparks(x, y, z, n, speed, { life: 1, size, color: SNOW, fadeTo: ICE, gravity: 9, drag: 0.6, spread: 0.5 });

function whiteout() {
  const { c, t, sim } = st;
  c.color = ICE;
  c.core = SNOW;
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const f0 = c.victims[0];
  const far = f0 ? Math.hypot(f0.hx - c.px, f0.hz - c.pz) : 0;
  // Who's in it: counted once, and that settles what comes.
  if (!c.mem.length) {
    const foes = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - c.ax, u.z - c.az) <= SNOW_REACH);
    const count = snowCount(foes);
    const i = snowComes(foes);
    c.mem.push(i, count);
    c.voice = `whiteout.${SNOW_TIERS[i].kind}`;
    c.dur = OP.stir + LONG[SNOW_TIERS[i].kind];
    c.blast = SNOW_TIERS[i].blast;
    if (SNOW_TIERS[i].kind === 'krampus') {
      c.grudge = GRUDGE;
      c.lasts = OP.stir + KRAMPUS_LASTS + HELD;
      c.holds = BLOWS.filter((b) => b.hold).map(({ t, hold }) => [OP.stir + t, hold] as const);
    }
    c.swell = SNOW_TIERS[i].power;
    each((v) => (v.full *= SNOW_TIERS[i].power * (lord(v.u) ? (c.grudge ?? 1) : 1)));
  }
  const [tier, count] = c.mem;
  const it = SNOW_TIERS[tier];
  const boss = it.kind === 'krampus';
  const D = Math.max(OFF, far, boss ? roomFor(f0) : 0);
  /** (Those near enough to be in the way of what's coming are driven back through the snow.) */
  const back = f0 ? D - far : 0;
  const [fx, fz] = [c.px + sx * D, c.pz + cz * D];
  const s = t - OP.stir;
  if (boss) c.pace = c.mem[4] && s > KRAMPUS.lift ? 1.2 : krampusPace(s);

  const X = (x: number, z: number) => fx + cz * x + sx * z;
  const Z = (x: number, z: number) => fz - sx * x + cz * z;
  const G = (x: number, z: number) => ground(X(x, z), Z(x, z));
  const h: Here = {
    fx, fz, D, X, Z, G, gF: ground(fx, fz),
    at(x, y, z, tx, ty, tz, fov = 0, roll = 0) {
      camAt(X(x, z), Math.max(y, G(x, z) + 0.8), Z(x, z), X(tx, tz), ty, Z(tx, tz), fov, roll);
    },
    kin(x, y, z, yaw, when, gone, melted = 0) {
      const w = prop(0, 'snowkin', X(x, z), y, Z(x, z), TALL[it.kind], 1, SNOW);
      [w.nx, w.nz, w.h, w.ny, w.k, w.m] = [Math.sin(c.yaw + yaw), Math.cos(c.yaw + yaw), when, gone, melted, tier];
      return w;
    },
    put(v, x, y, z, spin = 0, scale = 1, flat = false) {
      if (v.big) return seize(v, X(x, z), G(x, z), Z(x, z));
      hold(v, X(x, z), y, Z(x, z), flat, spin, scale);
    },
    home(v, i, r) {
      if (boss && i) return audience(i, c.victims.length, f0);
      const [dx, dz] = [v.hx + sx * back - fx, v.hz + cz * back - fz];
      const [x, z] = [cz * dx - sx * dz, sx * dx + cz * dz];
      const d = Math.hypot(x, z);
      const k = d > r ? (r * (0.72 + 0.28 * rnd(i, 3))) / d : 1;
      return [x * k, z * k];
    },
    puff(slot, t0, x, z, r, k, lift = 0, wx = 0, wz = 0) {
      const age = s - t0;
      if (age <= 0 || age > 3.4) return;
      const w = prop(slot, 'snowburst', X(x, z), G(x, z) + lift, Z(x, z), r, 1, SNOW);
      [w.h, w.k, w.m, w.nx, w.nz] = [age, k, slot, cz * wx + sx * wz, -sx * wx + cz * wz];
    },
  };

  // (Once it's landed, what it threw up comes down again.)
  if (c.total && !c.mem[2]) c.mem[2] = t;
  slow(c.total ? lerp(0.6, 0.12, seg(c.mem[2] + 0.8, c.mem[2] + 1.8)) : 0.03);
  bareHands();
  stand(c.px, c.pz, c.yaw);

  // The snow itself.
  if (on(OP.blow)) sim.snow = freshSnow(fx, fz);
  const snow = sim.snow;
  if (snow && t >= OP.blow) {
    const k = easeOut(seg(OP.blow, OP.lies + 0.4));
    snow.reach = 6 + 84 * k;
    snow.deep = sm(seg(OP.blow, OP.lies + 0.9));
    // (Any water that's lying there is gone under it.)
    if (sim.flood) sim.flood.deep = Math.min(sim.flood.deep, 1 - snow.deep);
    snow.fall = seg(OP.blow, OP.lies) * (1 - 0.35 * seg(c.dur - 2, c.dur));
    snow.heap = snow.deep;
    const gust = 3 + 9 * (1 - seg(OP.blow, OP.count + 0.6)) + 1.5 * Math.sin(t * 0.9);
    snow.wind = [cz * gust * 0.35 + sx * gust, -sx * gust * 0.35 + cz * gust];
    snow.age = 0;
  }
  dark(0.24 * sm(seg(OP.blow, OP.lies)) * (1 - sm(seg(c.dur - 1.3, c.dur - 0.05))), PALE);

  if (t < OP.stir) opening(h, tier, count, back);
  else {
    // (Only those it takes hold of, while it has them; all who are in the snow feel the end of it.)
    if (!c.total) apart();
    [snowman, snowwolf, yeti, oldwinter, () => krampus(h, s, (x, z, wide, hard) => last(h, x, z, wide, hard, true))][tier](h, s);
  }
  if (on(c.dur - 0.12)) act('Idle', 0.3, true);
}

// ---------------------------------------------------------------------------------------------------------------- the snow

/** Where the star comes down, and what's under it gets up. */
const BIRTH: [number, number][] = [[0, 3.6], [0, 9], [-8.5, 6], [0, 21], [-13, -1]];
const CASTER: Beat[] = [[0, REST], [OP.flake + 0.15, OFFERED], [OP.touch + 0.05, OFFERED], [OP.blow - 0.08, { ...OFFERED, lean: -0.08, nod: 0 }], [OP.blow + 0.08, BLOWN], [OP.lies - 0.5, BLOWN], [OP.count, WIDE], [OP.sum + 0.1, WIDE], [OP.fall + 0.12, DOWN], [OP.stir + 0.6, DOWN]];

function opening({ fx, fz, gF, D, X, Z, G, at, put, home }: Here, tier: number, count: number, driven: number) {
  const { c, t, p, sim } = st;
  pose(flow(t, CASTER));
  // (Krampus's, for a boss of any size.)
  const boss = SNOW_TIERS[tier].kind === 'krampus';
  const wide = boss ? roomFor(c.victims[0]) / 10.5 : 1;
  const g = p.y;
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const [hx, hy, hz] = [c.px - cz * 0.1 + sx * 0.72, up(0.66) - 0.24, c.pz + sx * 0.1 + cz * 0.72];

  // One flake, down on to the end of a finger; and blown off it.
  if (t < OP.blow + 0.12) {
    const k = seg(0, OP.touch);
    const sway = 0.28 * Math.sin(t * 5) * (1 - k);
    const off = easeIn(seg(OP.blow, OP.blow + 0.12)) * 3;
    const f = prop(1, 'snowstar', hx + cz * sway + sx * off, hy + 0.16 + 1.25 * (1 - easeOut(k)), hz - sx * sway + cz * off, 0.13, seg(0, 0.12), SNOW);
    [f.h, f.k, f.m, f.ny] = [2, 0, t * 1.1, 0.5 * seg(OP.touch, OP.touch + 0.12) * (1 - seg(OP.touch + 0.12, OP.blow))];
  }
  if (on(0)) sound('shimmer', c.px, c.pz, 60, 0.5);
  if (on(OP.touch)) {
    sound('cast_ice', c.px, c.pz, 70, 0.6);
    burst(hx, hy + 0.14, hz, 8, 0.9, 0.06);
  }
  if (on(OP.blow)) {
    sound('cast_wind', fx, fz, 160, 1);
    sound('cast_ice', c.px, c.pz, 120, 1);
    flash(0.25);
  }
  if (on(OP.blow + 0.35)) sound('rumble', fx, fz, 140, 0.5);
  if (t > OP.blow) {
    // The front of it, going out over the land.
    const w = prop(2, 'snowburst', c.px + sx * 2, g, c.pz + cz * 2, 26, 1 - seg(OP.lies + 0.5, OP.count + 0.6), SNOW);
    [w.h, w.k, w.m, w.nx, w.nz] = [t - OP.blow, 0, 2, sx * 15, cz * 15];
    const w2 = prop(3, 'snowburst', c.px + sx * 5, g, c.pz + cz * 5, 17, 1 - seg(OP.lies, OP.count + 0.2), SNOW);
    [w2.h, w2.k, w2.m, w2.nx, w2.nz] = [t - OP.blow - 0.12, 0.1, 5, sx * 22, cz * 22];
  }

  // Them: driven back, blinking, brushing it off.
  each((v, i) => {
    const come = easeOut(seg(OP.blow + 0.1, OP.lies));
    let [x, z] = home(v, i, 1e3);
    if (boss) {
      // (Where they were, to where they're to be: it isn't only back.)
      const [dx, dz] = [v.hx - fx, v.hz - fz];
      [x, z] = [lerp(cz * dx - sx * dz, x, come), lerp(sx * dx + cz * dz, z, come)];
    } else z -= driven * (1 - come);
    put(v, x, G(x, z), z);
    v.stance = flow(t, [[0, WARY], [OP.blow + 0.05, WARY], [OP.blow + 0.35, REELED], [OP.lies - 0.2, { ...REELED, lean: 0.4 }], [OP.count + 0.1, COLD], [OP.sum - 0.3, COLD], [OP.sum, WARY]]);
    v.look = 0.5 * Math.sin(t * 2.3 + i * 1.9) * seg(OP.lies, OP.count);
  });

  // A light of ice over each, and up to make the star.
  const [bx, bz] = [BIRTH[tier][0] * wide, BIRTH[tier][1] * wide];
  const [starX, starY, starZ] = [0, gF + 11, 6];
  const foes = countOf(sim, c);
  const gap = Math.min(0.2, 0.8 / Math.max(1, foes.length));
  let got = 0;
  let last = -9;
  foes.forEach((u, i) => {
    const t0 = OP.count + i * gap;
    if (t < t0) return;
    const there = t0 + 0.42;
    if (t >= there) {
      got += snowWorth(u);
      last = there;
      if (on(there)) sound('cast_ice', fx, fz, 160, 0.35 + 0.05 * Math.min(10, i));
      return;
    }
    if (i >= 24) return;
    const k = seg(t0, there);
    const [ux, uy, uz] = [u.x, u.y + 2.5 * u.def.scale, u.z];
    const e = easeIn(k);
    const f = prop(6 + (i % 24), 'snowstar', lerp(ux, X(starX, starZ), e), lerp(uy, starY, e) + 1.4 * Math.sin(Math.PI * k), lerp(uz, Z(starX, starZ), e), lerp(0.55, 0.3, k) * (snowWorth(u) > 1 ? 1.6 : 1), Math.min(1, k * 8), SNOW);
    [f.h, f.m, f.ny, f.k] = [1.6, t * 3 + i, 0.8, 0];
  });
  if (t > OP.count + 0.35 && t < OP.stir) {
    // (A finer star for more of them: as many kinds as there are things that might come.)
    const kinds = got > 0 || count === 0 ? (boss && t > OP.sum - 0.2 ? tier + 1 : snowTier(got) + 1) : 0;
    const drop = easeIn(seg(OP.fall, OP.stir - 0.08));
    const beat = Math.exp(-Math.max(0, t - last) * 9);
    const f = prop(5, 'snowstar', X(lerp(starX, bx, drop), lerp(starZ, bz, drop)), lerp(starY, G(bx, bz), drop), Z(lerp(starX, bx, drop), lerp(starZ, bz, drop)), (2 + 0.55 * kinds + 0.3 * beat) * (1 - 0.35 * drop), seg(OP.count + 0.35, OP.count + 0.6), SNOW);
    [f.h, f.k, f.m, f.ny] = [kinds, got, t * 0.35 + 5 * drop * drop, 0.5 * beat + seg(OP.sum, OP.fall) + drop];
  }
  if (on(OP.sum)) {
    c.note = `${boss ? 'A boss' : count} in the snow\n${SNOW_TIERS[tier].name}`;
    sound('shimmer', fx, fz, 160, 1);
    sound('gather', fx, fz, 160, 0.8);
  }
  if (on(OP.fall)) sound('dive', fx, fz, 160, 0.8);

  // The shots.
  if (t < OP.blow + 0.1) {
    const k = sm(seg(0, OP.touch));
    camAt(c.px + cz * lerp(1.25, 0.95, k) + sx * lerp(2.1, 1.75, k), up(0.72), c.pz - sx * lerp(1.25, 0.95, k) + cz * lerp(2.1, 1.75, k), c.px - cz * 0.05 + sx * 0.55, up(0.73), c.pz + sx * 0.05 + cz * 0.55, -10);
  } else if (t < OP.count - 0.05) {
    // Up and away over their shoulder, and it all goes white.
    const k = easeOut(seg(OP.blow + 0.1, OP.count));
    showAll();
    at(lerp(3, 9, k), g + lerp(3.5, 13, k), -D - lerp(4, 10, k), 0, gF + lerp(2, 0.5, k), lerp(-2, 5, k), 10);
  } else if (t < OP.fall) {
    // From down among them, up at it.
    const k = sm(seg(OP.count - 0.05, OP.fall));
    showAll();
    at(-3.5 + 1.2 * k, gF + 1.6, -Math.min(D - 2, 10.5) + 0.8 * k, 0, gF + lerp(5.2, 6, k), 2, 20, 0.03);
  } else {
    // Down it comes.
    const k = seg(OP.fall, OP.stir);
    showAll();
    const o = [9, 12, 13, 17, 9 * wide][tier];
    at(bx + 5 * wide, gF + 3, bz - o, lerp(starX, bx, k), lerp(starY, G(bx, bz) + 1.5, easeIn(k)), lerp(starZ, bz, k), 10);
  }
}
/** Those it counts, the nearest first. (The same ones all the way through the count: nobody goes anywhere.) */
function countOf(sim: typeof st.sim, c: typeof st.c) {
  const d = (u: { x: number; z: number }) => Math.hypot(u.x - c.ax, u.z - c.az);
  const held = new Set(c.victims.map((v) => v.u));
  return [...c.victims.map((v) => v.u), ...sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && !held.has(u) && d(u) <= SNOW_REACH).sort((a, b) => d(a) - d(b))];
}

/** The snow over it breaking open: a heap, swelling, and thrown off. */
function heap(h: Here, s: number, x: number, z: number, r: number, tall: number, from: number, open: number, down: number) {
  const seg = since(s);
  const k = seg(from, open);
  if (s < from || s > down) return;
  const shiver = 1 + 0.05 * Math.sin(s * 31) * k * (1 - seg(open, open + 0.1));
  const w = prop(1, 'drift', h.X(x, z), h.G(x, z), h.Z(x, z), r * (0.5 + 0.5 * easeOut(k)), 1, SNOW);
  [w.h, w.k, w.m, w.nx, w.nz, w.ny] = [tall * sm(k) * shiver * (1 - 0.55 * easeOut(seg(open, open + 0.35))) * (1 - 0.8 * sm(seg(open + 0.6, down))), easeOut(seg(open, open + 0.25)), 3, st.c.yaw ? Math.sin(st.c.yaw) : 0.01, Math.cos(st.c.yaw), 1];
}
/** Once the last blow's landed: everyone thrown from it, and how it looks and sounds. */
function last(h: Here, x: number, z: number, wide: number, hard: number, bare = false) {
  shake(1.4 + hard);
  // (Krampus sees to how his own looks: see krampus.ts.)
  if (!bare) {
    impact(0.18);
    flash(0.7);
    punch(1);
  }
  crater(h.X(x, z), h.Z(x, z), wide);
  each((v, i) => {
    finish(v, 0.5);
    fling(v, h.X(x, z) + 0.6 * Math.cos(i * 2.4), h.Z(x, z) + 0.6 * Math.sin(i * 2.4), 7, 7, 0.05);
  });
  sound('explosion', h.fx, h.fz, 180, 1);
  sound('finisher', h.fx, h.fz, 180, 1);
}
/** One of the great, struck and struck again where it stands: on its knees by the end of it. */
const battered = (s: number, blows: number[], end: number): Stance =>
  flow(s, [[0, WARY], ...blows.flatMap((b, i): Beat[] => [[b - 0.02, i ? DAZED : WARY], [b + 0.1, REELED], [b + 0.4, DAZED]]), [end, KNEELED], [end + 1.4, KNEELED], [end + 2.4, DAZED]]);

/** Night coming on by `k`, over the whole field, for the northern lights to be seen by. */
const nightfall = (k: number) => dark(lerp(0.24, 0.8, k), k > 0.3 ? '#0a1636' : PALE);
/** The lights themselves: out by `sky`, and down in a thread to (x, y, z), its own measure and the world's height, by `down`; `R` off. */
function northern(h: Here, sky: number, down: number, hot: number, x: number, y: number, z: number, R = 46) {
  if (sky <= 0) return;
  const n = propTo(32, 'northlight', h.fx, h.gF - 1, h.fz, h.X(x, z), y, h.Z(x, z), R, 1, ICE);
  [n.h, n.m, n.k] = [sky, down, hot];
}
/** All the light there is in one of them, let go at once, at (x, z). */
function letGo(h: Here, x: number, z: number, k: number) {
  const [wx, wz, g] = [h.X(x, z), h.Z(x, z), h.G(x, z)];
  NORTH.forEach((color, i) => {
    card({ tile: 'column', x: h.X(x + (i - 1) * 0.8 * k, z), y: g, z: h.Z(x + (i - 1) * 0.8 * k, z), size: (5 - i) * k, tall: (26 - 4 * i) * k, life: 0.75 + 0.15 * i, delay: 0.03 * i, face: 'stand', hot: 0.7, color });
    card({ tile: 'shock', x: wx, y: g + 0.15 + 0.05 * i, z: wz, size: 3 * k, grow: 9 - 1.5 * i, life: 0.7 + 0.12 * i, delay: 0.05 * i, face: 'ground', hot: 0.6, color });
    sparks(wx, g + 1.5, wz, Math.round(26 * Math.min(1.3, k)), (11 - 2 * i) * k, { life: 1.6, size: 0.34, color: '#f2fffb', fadeTo: color, gravity: -1.2, drag: 1.5 });
  });
  light(wx, g + 4 * k, wz, 22, 40 * k, 0.5, NORTH[0]);
}
/** A ring of it going out over the ground from (x, z); a small thing, for a blow or a step. */
const ripple = (h: Here, x: number, z: number, size: number, i: number) =>
  card({ tile: 'shock', x: h.X(x, z), y: h.G(x, z) + 0.15, z: h.Z(x, z), size: size * 0.3, grow: 6, life: 0.6, face: 'ground', hot: 0.5, color: NORTH[i % 3] });
/** (It's light before it's gone, and that goes up: from `tall` of snow, `wide` across, at (x, y, z).) */
function goingUp(h: Here, s: number, melted: number, x: number, y: number, z: number, wide: number, tall: number) {
  if (melted <= 0 || melted >= 1 || st.dt <= 0) return;
  const n = Math.floor(s * 60);
  const [ox, oz] = [wide * (rnd(n, 21) - 0.5), wide * (rnd(n, 22) - 0.5)];
  sparks(h.X(x + ox, z + oz), y + tall * rnd(n, 23), h.Z(x + ox, z + oz), 6, 3, { life: 1.5, size: 0.3, color: '#f2fffb', fadeTo: NORTH[n % 3], gravity: -2.4, drag: 1.4, spread: 1.2 });
}
/** The way something at (x, y, z) has come (y the world's), hanging in the air behind it `long` seconds. */
function wake(slot: number, wx: number, wy: number, wz: number, wide: number, long: number, a = 1) {
  prop(28 + slot, 'northtrail', wx, wy, wz, wide, a, ICE).h = long;
}
/** Motes of it off a coat. */
function motes(h: Here, s: number, much: number, x: number, y: number, z: number, wide: number, tall: number) {
  if (st.dt <= 0 || much <= 0) return;
  const n = Math.floor(s * 60);
  if (rnd(n, 14) > much) return;
  const [ox, oz] = [wide * (rnd(n, 11) - 0.5), wide * (rnd(n, 13) - 0.5)];
  sparks(h.X(x + ox, z + oz), y + tall * rnd(n, 12), h.Z(x + ox, z + oz), 2, 0.9, { life: 1.1, size: 0.24, color: '#eafff8', fadeTo: NORTH[n % 3], gravity: -0.9, drag: 1.2, spread: 0.6 });
}

// ------------------------------------------------------------------------------------------------------------- the snowman

const M = MAN;
function snowman(h: Here, s: number) {
  const seg = since(s);
  const { c, dt } = st;
  const { G, X, Z, at, puff, fx, fz } = h;
  const g = h.gF;
  const home: [number, number] = [0, 3.6];
  const FLOP = -3.4;
  // Where it is: up out of its heap; over to them and down; and turned to whoever built it.
  const over = seg(M.leap, M.flop);
  const z = lerp(home[1], FLOP, over);
  const high = s < M.leap || s > M.flop ? 0 : 8.5 * (over < 0.62 ? easeOut(over / 0.62) : 1 - easeIn((over - 0.62) / 0.38));
  const melted = seg(M.gone + 0.05, M.end - 0.1);
  h.kin(0, G(0, z) - 0.05 + high, z, Math.PI, s, 0, melted);
  const me = st.c.props[0];
  me.ny = 0;
  // (There's a light in it, that goes about in it as it's knocked about; and it's evening, for that to be seen.)
  const LEN = c.dur - OP.stir;
  const evening = sm(seg(0.2, M.jab)) * (1 - sm(seg(LEN - 1, LEN - 0.05)));
  nightfall(0.62 * evening);
  northern(h, 0.8 * sm(seg(M.pop, M.jab)) * (1 - sm(seg(LEN - 1, LEN - 0.1))), 0, 0.3 * seg(M.flop, M.flop + 0.1) * (1 - seg(M.flop + 0.4, M.flop + 1)), 0, g, 0);
  const { spirit } = shineAt('snowman', s);
  if (spirit > 0.1 && melted < 1) light(X(0, z), G(0, z) + high + 2, Z(0, z), 2.2 * spirit, 10, 0.07, NORTH[Math.floor(s * 1.3) % 3]);
  // Its head: in its hand, down the lane, up off them, and home.
  const neck = G(0, home[1]) + 0.655 * TALL.snowman;
  if (s > M.bowl && s < M.caught) {
    const a = seg(M.bowl, M.crack);
    const b = seg(M.crack, M.caught);
    const from: [number, number, number] = [-0.35, G(0, 1) + 0.9, home[1] - 1.9];
    const [x1, y1, z1] = b > 0 ? [0, lerp(G(0, FLOP) + 0.8, neck, b) + 4 * 4.2 * b * (1 - b), lerp(FLOP, home[1], b)] : [lerp(from[0], 0, a), lerp(from[1], G(0, FLOP) + 0.8, a), lerp(from[2], FLOP, a)];
    [me.tx, me.ty, me.tz] = [X(x1, z1), y1, Z(x1, z1)];
    me.ny = b > 0 ? 9 * (1 - b) * TAU * 0.22 : -14 * a;
    if (a < 1 && a > 0) burst(X(x1, z1), G(x1, z1) + 0.2, Z(x1, z1), 3, 2.4);
    // It leaves a light behind it all the way there and back.
    wake(0, X(x1, z1), y1 + 0.2, Z(x1, z1), 0.85, 0.65);
  }
  if (s < M.swell + 0.12 && s > 0) shake(0.3);
  heap(h, s, home[0], home[1], 2.7, 2.1, M.swell, M.pop, M.land + 0.9);
  puff(2, M.pop, 0, home[1], 4, 0.75);
  puff(3, M.land, 0, home[1], 4.5, 0.05);
  puff(4, M.crack, 0, FLOP, 2.4, 0.6);
  puff(5, M.flop, 0, FLOP, 9, 0.12);
  puff(6, M.flop, 0, FLOP, 5, 0.85);
  puff(7, M.gone + 0.35, 0, FLOP, 3.4, 0.35);

  // Them.
  const n = Math.max(1, c.victims.length);
  each((v, i) => {
    if (s >= M.flop) return;
    const [x0, z0] = h.home(v, i, 12);
    const side = n === 1 ? 0 : i % 2 ? 1 : -1;
    const own = side * 0.8 + (i > 1 ? 0.5 * (rnd(i, 5) - 0.5) : 0);
    // (The first blow's for one of them, the second for the other; the third's for everybody.)
    const mine = n === 1 || i % 2 === 0;
    const jab = mine ? M.jab : M.hook;
    const rows: Hop[] = [
      [0, x0, z0, 0], [M.pop + 0.05, x0, z0, 0], [M.land + 0.02, own, 0.9, 2.2],
      [M.land + 0.3, own, 0.7, 0.7], [jab, own, 0.8, 0], [jab + 0.42, own - (mine ? 0.9 : -0.9), -1.7, 1.5], [M.clap - 0.16, own * 0.6, -0.4, 0.5],
      [M.clap, own * 0.25, 1.15, 1.2], [M.clap + 0.3, own * 0.25, 1.15, 0], [M.clap + 0.85, own * 0.9, FLOP, 2.6],
      [M.crack, own * 0.9, FLOP, 0], [M.crack + 1.15, own * 1.3, FLOP - 0.4, 4.6], [M.crack + 1.4, own * 1.4, FLOP - 0.5, 0.5],
    ];
    if (n === 1) rows.splice(7, 0);
    const [x, zz, y, k] = hops(s, rows);
    const held = s > M.clap - 0.02 && s < M.clap + 0.3;
    const flatK = held ? 1 : 0;
    const low = s > M.crack + 1.38;
    const spin = low || held ? 0 : k * TAU * (s > M.crack ? 2 : 1) * (mine ? 1 : -1) * (s < M.pop + 0.9 ? 0 : 1);
    h.put(v, x, G(x, zz) + y + (held ? 1.15 : low ? 0.2 : 0), zz, spin, 1 - 0.22 * flatK, low);
    v.u.yaw = c.yaw + (s < M.crack - 0.3 ? 0 : 0) + (s < M.peek ? Math.sin(s * 5 + i) * 0.6 : 0);
    v.stance = { ...EASE, ...(k > 0 && !held ? HUNG : held ? { drop: 0, r: [-0.1, -0.95, 0.1], l: [0.1, -0.95, 0.1], nod: 0, hang: 1, rf: [-0.1, -0.98, 0], lf: [0.1, -0.98, 0] } : s < M.pop ? WARY : DAZED) } as Stance;
    if (low) v.stance = null;
  });

  if (on(OP.stir + M.swell + 0.02)) sound('rumble', fx, fz, 140, 0.8);
  if (on(OP.stir + M.peek)) sound('poof', fx, fz, 140, 0.8);
  if (on(OP.stir + M.pop)) {
    each((v) => chip(v, 0.06));
    sound('poof', fx, fz, 160, 1);
    sound('boom', fx, fz, 150, 0.7);
    shake(0.7);
  }
  if (on(OP.stir + M.land)) {
    sound('slam', fx, fz, 160, 1);
    shake(0.9);
  }
  const hit = (when: number, who: (i: number) => boolean, frac: number, x: number, zz: number, big = 1) => {
    if (!on(OP.stir + when)) return;
    impact(0.07 * big);
    shake(0.8 * big);
    punch(0.45 * big);
    each((v, i) => who(i) && chip(v, frac));
    burst(X(x, zz), G(x, zz) + 1.6, Z(x, zz), 26, 6, 0.22);
    ripple(h, x, zz, 6 * big, Math.round(when * 7));
    sparks(X(x, zz), G(x, zz) + 1.6, Z(x, zz), 12, 7, { life: 0.9, size: 0.3, color: '#f2fffb', fadeTo: NORTH[Math.round(when * 7) % 3], gravity: 1, drag: 1.6 });
    sound('hit_heavy', fx, fz, 160, 1);
  };
  hit(M.jab, (i) => i % 2 === 0, 0.1, 0, 1);
  hit(M.hook, (i) => n === 1 || i % 2 === 1, 0.1, 0, 0.9);
  hit(M.clap, () => true, 0.12, 0, 1.2, 1.4);
  if (on(OP.stir + M.clap)) sound('clang_big', fx, fz, 120, 0.4);
  if (on(OP.stir + M.lift)) sound('poof', fx, fz, 140, 0.7);
  if (on(OP.stir + M.bowl)) sound('swing_heavy', fx, fz, 140, 1);
  hit(M.crack, () => true, 0.12, 0, FLOP, 1.5);
  if (on(OP.stir + M.crack)) sound('clang_big', fx, fz, 160, 0.9);
  if (on(OP.stir + M.caught)) sound('poof', fx, fz, 140, 0.8);
  if (on(OP.stir + M.leap)) sound('swing_heavy', fx, fz, 160, 1);
  if (s > M.over && s < M.flop) lines(0.6);
  if (on(OP.stir + M.flop)) {
    last(h, 0, FLOP, 3, 0.4);
    letGo(h, 0, FLOP, 0.7);
    sound('slam', fx, fz, 180, 1);
  }
  if (on(OP.stir + M.gone + 0.3)) sound('poof', fx, fz, 140, 0.8);
  goingUp(h, s, melted, 0, G(0, FLOP), FLOP, 2.4, TALL.snowman * 0.7);
  if (melted > 0 && melted < 1 && dt > 0) burst(X(0, FLOP), G(0, FLOP) + TALL.snowman * (0.9 - 0.8 * melted), Z(0, FLOP), 5, 1.6, 0.2);
  pose(flow(s, [[0, DOWN], [M.pop, DOWN], [M.pop + 0.4, WIDE], [M.lift, REST], [M.tip - 0.1, REST], [M.tip + 0.2, WAVED], [M.gone + 0.1, WAVED], [M.end - 0.2, REST]]));

  // The shots.
  showAll();
  if (s < M.pop - 0.04) {
    // Over their heads: what's that?
    const k = seg(0, M.pop);
    at(-2.7 + 0.4 * k, g + 3.7 - 0.3 * k, -4.2 + 0.7 * k, 0, g + 1.5, 3.2, 4);
  } else if (s < M.jab - 0.42) {
    const k = easeOut(seg(M.pop, M.jab - 0.42));
    at(-4.6, g + 1.1, -4.6 - 0.6 * k, 0.2, g + lerp(4, 2.6, sm(k)), 2.4, 10, -0.04);
  } else if (s < M.lift - 0.24) {
    // Toe to toe, from the side.
    const k = seg(M.jab - 0.42, M.lift - 0.24);
    at(7.4 - 0.7 * k, g + 1.9, -0.4 + 0.5 * k, 0, g + 2.2, 1.5, 6);
  } else if (s < M.bowl - 0.1) {
    // Its head, off.
    aside();
    at(2.3, g + 2.5, -2.6, 0, g + 3.5, 3.4, 6, -0.04);
  } else if (s < M.caught - 0.1) {
    // Down the lane after it.
    const k = seg(M.bowl - 0.1, M.caught);
    at(5.6, g + 2.1 + 0.5 * k, 6.4, -2, g + 1.9 + 1.2 * k, -1.4 + 1.2 * k, 6);
  } else if (s < M.leap + 0.05) {
    aside();
    at(-1.9, g + 2.6, -2.6, 0, g + 3.2, 3.4, 4, -0.03);
  } else if (s < M.flop + 0.62) {
    // Up at the seat of its... and down.
    const k = seg(M.leap + 0.05, M.flop);
    const o = easeOut(seg(M.flop, M.flop + 0.62));
    at(-7.6 - 1.8 * o, g + 1.3 + 0.8 * o, -6 - 1 * o, 0, g + lerp(5.2, 1.4, easeIn(k)), lerp(1, FLOP, k), 14, 0.05 * (1 - o));
  } else {
    // The two of them.
    const k = sm(seg(M.flop + 0.62, M.tip));
    const cg = st.p.y;
    at(lerp(3.4, 2.5, k), cg + lerp(2.4, 2.2, k), -h.D - lerp(4.6, 3.7, k), 0, cg + lerp(1.6, 2, k), FLOP, -2);
    key(3, '#ffffff', 14);
  }
}

// ---------------------------------------------------------------------------------------------------------------- the wolf

const W = WOLF;
/** Its three ways through them: from, to. */
const RUNS: [number, number, number, number][] = [[0, -6.2, 0, 11], [9.5, 5.5, -9.5, -5.5], [9, -5.2, -9, 5.2]];
const SPRUNG: [number, number] = [-7.2, 7.4];
const LANDED: [number, number] = [1.7, -5.8];
/** The colours of what it calls down. */
/** (x, z) taken `a` round the middle. */
const about = (x: number, z: number, a: number): [number, number] => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
function snowwolf(h: Here, s: number) {
  const seg = since(s);
  const { c, dt, sim } = st;
  const { G, X, Z, at, puff, fx, fz } = h;
  const g = h.gF;
  const L = TALL.snowwolf;
  /** Which way (x, z) lies. */
  const to = (x: number, z: number) => Math.atan2(x, z);
  let [x, z, y, yaw, gone] = [0, 9, 0, Math.PI, 0];
  let shown = s > W.burst - 0.05;
  const runs = W.pass.findIndex((b) => s >= b && s < b + W.through);
  const caster = to(0 - LANDED[0], -h.D - LANDED[1]);
  if (s < W.turn + 0.5) {
    // Over them all, and round.
    const k = seg(W.burst, W.land);
    const slide = easeOut(seg(W.land, W.turn));
    z = lerp(9, -4.6, k) - 1.6 * slide;
    y = 4 * 4 * k * (1 - k) - 2.2 * (1 - seg(W.burst - 0.05, W.burst + 0.16));
    yaw = veer(Math.PI, 0.001, seg(W.land + 0.12, W.turn + 0.12));
  } else if (s < W.pass[0]) {
    [x, z, yaw] = [0, -6.2, 0];
    z += 0.9 * easeIn(seg(W.run, W.pass[0]));
  } else if (s < W.skid) {
    // (Gone from sight between one time through them and the next: it's only ever a line in the snow.)
    shown = runs >= 0;
    if (shown) {
      const r = RUNS[runs];
      const k = seg(W.pass[runs], W.pass[runs] + W.through);
      const a = runs === 0 ? lerp(0.05, 1, 0.35 * k + 0.65 * easeIn(k)) : k;
      [x, z] = [lerp(r[0], r[2], a), lerp(r[1], r[3], a)];
      yaw = to(r[2] - r[0], r[3] - r[1]);
      gone = (Math.hypot(r[2] - r[0], r[3] - r[1]) * a) / L;
    }
  } else if (s < W.spring) {
    // Round in a long skid, to look at them.
    const r = RUNS[2];
    const k = easeOut(seg(W.skid, W.crouch));
    const u = [r[2] - 1.6 * Math.sin(Math.PI * k * 0.8), lerp(r[3], SPRUNG[1], k)];
    [x, z] = [lerp(u[0], SPRUNG[0], k), u[1]];
    yaw = veer(to(r[2] - r[0], r[3] - r[1]), to(-SPRUNG[0], -SPRUNG[1]), seg(W.skid, W.crouch));
  } else if (s > W.leap) {
    // At whoever called it, and over their head.
    const k = seg(W.leap, W.over);
    [x, z] = [lerp(LANDED[0], 0.2, k), lerp(LANDED[1], -h.D - 1.5, k)];
    y = 4 * 1.9 * k * (1 - k) + 2.6 * k;
    yaw = caster;
  } else {
    const k = seg(W.spring, W.settle - 0.1);
    [x, z] = [lerp(SPRUNG[0], LANDED[0], k), lerp(SPRUNG[1], LANDED[1], k)];
    y = 4 * 3 * k * (1 - k);
    yaw = veer(to(-SPRUNG[0], -SPRUNG[1]), caster, seg(W.settle + 0.1, W.shake - 0.1));
  }
  const melted = seg(W.gone, W.over + 0.1);

  // It gets dark; and at its cry the northern lights come out, and down into it.
  const LEN = c.dur - OP.stir;
  const night = sm(seg(0.2, W.howl)) * (1 - 0.35 * sm(seg(W.settle, W.look))) * (1 - sm(seg(LEN - 0.75, LEN - 0.05)));
  dark(lerp(0.24, 0.8, night), night > 0.3 ? '#0a1636' : PALE);
  const spirit = 0.32 * seg(W.burst, W.land) + 0.68 * seg(W.howl + 0.35, W.howl + 1);
  const sky = sm(seg(W.howl + 0.02, W.howl + 0.7)) * (1 - sm(seg(LEN - 0.9, LEN - 0.1)));
  if (sky > 0) {
    const down = sm(seg(W.howl + 0.18, W.howl + 0.55)) * (1 - sm(seg(W.drop - 0.05, W.run + 0.1))) + sm(seg(W.strike - 0.06, W.strike + 0.1)) * (1 - sm(seg(W.settle, W.settle + 0.5)));
    const struck = s > W.skid;
    const n = propTo(32, 'northlight', fx, g - 1, fz, struck ? fx : X(0, -4.7), struck ? g : G(0, -4.7) + L * 1.02, struck ? fz : Z(0, -4.7), 46, 1, ICE);
    [n.h, n.m, n.k] = [sky, down, Math.max(sm(seg(W.howl + 0.3, W.howl + 0.6)) * (1 - seg(W.drop, W.run)), seg(W.strike - 0.05, W.strike + 0.03) * (1 - sm(seg(W.settle, W.look))))];
  }
  if (shown && s < W.over + 0.12) {
    const [ax, az] = [Math.sin(yaw) * 1.4, Math.cos(yaw) * 1.4];
    const w = h.kin(x, (G(x + ax, z + az) + G(x - ax, z - az)) / 2 + y - 0.05, z, yaw, s, gone, melted);
    [w.tx, w.ty] = [0, spirit];
    if (spirit > 0.5) light(X(x, z), G(x, z) + y + 2.6, Z(x, z), 2.4 * spirit, 14, 0.07, NORTH[Math.floor(s * 1.3) % 3]);
    // (Snow off its heels.)
    if (dt > 0 && s > W.land && s < W.settle && (runs >= 0 || (s > W.skid && s < W.crouch))) burst(X(x - ax, z - az), G(x, z) + 0.3, Z(x - ax, z - az), 7, 5, 0.24);
  }

  // It's not alone. Two more, that are nothing but light: they get up at its cry, run with it, and come in with it from the
  // other points of the star.
  const pack = (i: number, px: number, pz: number, py: number, way: number, when: number, a: number) => {
    if (a <= 0.01) return;
    const w = prop(30 + i, 'snowkin', X(px, pz), G(px, pz) + py - 0.05, Z(px, pz), L * 0.94, a, ICE);
    [w.nx, w.nz, w.h, w.ny, w.k, w.m, w.tx, w.ty] = [Math.sin(c.yaw + way), Math.cos(c.yaw + way), when, gone + 0.35 * (i + 1), 0, 1, 1, 1];
  };
  for (const i of [0, 1]) {
    const side = i ? -1 : 1;
    if (s > W.howl + 0.45 && s < W.pass[0]) pack(i, x + side * 4.2, z - 2.6 - 0.8 * i, 0, yaw, s - 0.14 * (i + 1), 0.85 * sm(seg(W.howl + 0.45, W.howl + 0.85)));
    else if (runs >= 0) {
      const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
      const [aside1, back1] = [side * 2.9, 2.2 + 1.3 * i];
      pack(i, x + dz * aside1 - dx * back1, z - dx * aside1 - dz * back1, 0, yaw, s, 0.9);
    } else if (s > W.crouch - 0.1 && s < W.strike + 0.22) {
      const a = (side * TAU) / 3;
      const [px, pz] = about(x, z, a);
      pack(i, px, pz, y, yaw + a, s, 0.95 * sm(seg(W.crouch - 0.1, W.crouch + 0.2)) * (1 - seg(W.strike + 0.04, W.strike + 0.22)));
    }
  }
  // What they leave behind them hangs in the air, till it's all struck.
  W.pass.forEach((b, j) => {
    if (!on(OP.stir + b + W.through - 0.03)) return;
    const r = RUNS[j];
    for (let i = 0; i < 3; i++) {
      const [ox, oz] = [((r[3] - r[1]) / 17) * (i - 1) * 1.5, (-(r[2] - r[0]) / 17) * (i - 1) * 1.5];
      const up1 = 0.5 + 0.7 * i;
      streak(X(r[0] + ox, r[1] + oz), G(r[0] + ox, r[1] + oz) + up1, Z(r[0] + ox, r[1] + oz), X(r[2] + ox, r[3] + oz), G(r[2] + ox, r[3] + oz) + up1, Z(r[2] + ox, r[3] + oz), i === 1 ? 0.42 : 0.24, W.strike - b, NORTH[(i + j) % 3]);
    }
  });
  if (dt > 0 && spirit > 0.5 && shown && melted === 0) {
    const n = Math.floor(s * 60);
    sparks(X(x, z) + 2.6 * (rnd(n, 11) - 0.5), G(x, z) + y + 0.5 + 3.4 * rnd(n, 12), Z(x, z) + 2.6 * (rnd(n, 13) - 0.5), runs >= 0 ? 5 : 2, 0.9, { life: 1.1, size: 0.22, color: '#eafff8', fadeTo: NORTH[n % 3], gravity: -0.9, drag: 1.2, spread: 0.6 });
  }

  // Under the snow, round and round them: a ridge of it, and what that leaves behind.
  const round = (k: number): [number, number] => {
    const a = Math.PI / 2 - TAU * (1 - k);
    const r = lerp(11, 9, k);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const k0 = seg(0, W.burst);
  const kk = 0.25 * k0 + 0.75 * k0 * k0;
  if (s < W.burst + 0.5) {
    const [rx, rz] = round(kk);
    const [qx, qz] = round(Math.max(0, kk - 0.02));
    const w = prop(1, 'drift', X(rx, rz), G(rx, rz) - 0.05, Z(rx, rz), 1.5, 1, SNOW);
    const d = c.yaw + to(rx - qx, rz - qz);
    [w.h, w.k, w.m, w.nx, w.nz, w.ny] = [1.25 * sm(seg(0, 0.3)) * (1 - easeOut(seg(W.burst, W.burst + 0.4))), 0, s * 3, Math.sin(d), Math.cos(d), 1.9];
    if (dt > 0 && s < W.burst) burst(X(rx, rz), G(rx, rz) + 0.8, Z(rx, rz), 3, 2.6, 0.2);
    if (sim.snow && s < W.burst) {
      const i = Math.min(6, Math.floor(kk * 7));
      const [ax, az] = round(i / 7);
      track(sim.snow, X(ax, az), Z(ax, az), X(rx, rz), Z(rx, rz), 0.8, i);
    }
  }
  if (sim.snow && runs >= 0) track(sim.snow, X(RUNS[runs][0], RUNS[runs][1]), Z(RUNS[runs][0], RUNS[runs][1]), X(x, z), Z(x, z), 0.95, 7 + runs);
  puff(2, W.burst, 0, 9, 6, 0.8);
  puff(3, W.land, 0, -4.6, 4.2, 0.05, 0, 0, -3);
  puff(4, W.pass[0] + 0.2, 0, 0.5, 4.5, 0.5, 0, 0, 7);
  puff(5, W.pass[1] + 0.2, 0, 0, 4.5, 0.5, 0, -7, -4);
  puff(6, W.pass[2] + 0.2, 0, 0, 4.5, 0.5, 0, -7, 4);
  puff(7, W.skid, -8, 5.6, 4.5, 0.15, 0, -5, 3);
  puff(8, W.strike, 0, 0, 10, 0.12);
  puff(9, W.strike, 0, 0, 6, 0.9);
  puff(10, W.leap, LANDED[0], LANDED[1], 3, 0.1);
  puff(4, W.over - 0.06, 0.1, -h.D + 1.6, 3.2, 0.3, 1.2, 0, -7);

  // Them: back to back; bowled over; and all in a heap in the middle of the star.
  each((v, i) => {
    if (s >= W.strike) {
      if (v.big) h.put(v, ...spot(i));
      if (v.big) v.stance = battered(s, [], W.strike);
      return;
    }
    const [x0, z0] = h.home(v, i, 12);
    const a = (i / Math.max(1, c.victims.length)) * TAU + 0.6;
    const r = 1.2 + 0.9 * rnd(i, 7);
    const [ox, , oz] = v.big ? spot(i) : [Math.cos(a) * r, 0, Math.sin(a) * r];
    const mine = i % 3;
    const b = W.pass[mine] + 0.2;
    const run = RUNS[mine];
    const [dx, dz] = [(run[2] - run[0]) / 17, (run[3] - run[1]) / 17];
    const rows: Hop[] = [[0, x0, z0, 0], [W.burst - 0.1, lerp(x0, ox * 1.5, 0.4), lerp(z0, oz * 1.5, 0.4), 0], [W.burst + 0.65, ox * 1.5, oz * 1.5, v.big ? 0 : 1.2], [b, ox, oz, 0], [b + 0.8, ox * 0.8 + dx * 1.6, oz * 0.8 + dz * 1.6, 3.8], [W.crouch + 0.2, ox * 0.7, oz * 0.7, 0]];
    const [px, pz, py, k] = hops(s, rows);
    h.put(v, px, G(px, pz) + py, pz, s > b && k > 0 ? k * TAU * (i % 2 ? 1.5 : -1.5) : 0);
    v.stance = v.big ? battered(s, [W.pass[0] + 0.2, W.pass[1] + 0.2, W.pass[2] + 0.2], W.strike) : ({ ...EASE, ...(k > 0 ? HUNG : s < b ? WARY : DAZED) } as Stance);
    // (Watching it go round; then watching it.)
    const [rx, rz] = round(kk);
    if (s < b && k === 0) v.u.yaw = c.yaw + (s < W.burst ? to(rx - px, rz - pz) : to(-px, -6.2 - pz));
  });

  if (on(OP.stir + 0.02)) sound('rumble', fx, fz, 150, 1);
  if (s > 0.2 && s < W.burst) shake(0.12 + 0.2 * k0);
  if (on(OP.stir + W.burst)) {
    impact(0.06);
    shake(1);
    each((v) => chip(v, 0.06));
    sound('boom', fx, fz, 170, 0.9);
    sound('dive', fx, fz, 170, 0.8);
  }
  if (on(OP.stir + W.land)) {
    sound('slam', fx, fz, 160, 0.9);
    shake(0.7);
  }
  if (on(OP.stir + W.howl + 0.05)) {
    sound('charge', fx, fz, 200, 1);
    sound('cast_wind', fx, fz, 200, 1);
  }
  if (s > W.howl + 0.1 && s < W.drop - 0.1) {
    shake(0.22);
    // Its breath, going up.
    if (dt > 0) sparks(X(0, -4.9), G(0, -5) + 4.9, Z(0, -4.9), 2, 1.2, { life: 0.9, size: 0.5, color: SNOW, fadeTo: ICE, gravity: -2.5, drag: 1, alpha: 0.5, spread: 0.2 });
  }
  W.pass.forEach((b, j) => {
    if (on(OP.stir + b)) sound('swing_heavy', fx, fz, 180, 1);
    if (!on(OP.stir + b + 0.2)) return;
    impact(0.06);
    shake(0.9);
    punch(0.4);
    each((v, i) => (v.big || i % 3 === j) && chip(v, v.big ? 0.08 : 0.16));
    sound('hit_heavy', fx, fz, 180, 1);
  });
  if (runs >= 0) lines(0.75);
  if (on(OP.stir + W.skid)) sound('dive', fx, fz, 160, 0.6);
  if (on(OP.stir + W.spring)) sound('charge', fx, fz, 180, 1);
  if (s > W.spring && s < W.strike) lines(0.5);
  if (on(OP.stir + W.strike)) {
    // Three claws, across the lot of them.
    for (let i = -1; i <= 1; i++) streak(X(-3.6 + i * 0.9, 1.6 + i * 0.5), g + 5.2 + i * 0.5, Z(-3.6 + i * 0.9, 1.6 + i * 0.5), X(3 + i * 0.9, -1.8 + i * 0.5), g + 0.4 + i * 0.4, Z(3 + i * 0.9, -1.8 + i * 0.5), 0.55, 0.42, SNOW);
    last(h, 0, 0, 3.6, 0.6);
    sound('cast_ice', fx, fz, 180, 1);
    // And all that light, let go at once.
    letGo(h, 0, 0, 1);
  }
  if (on(OP.stir + W.settle)) sound('slam', fx, fz, 140, 0.6);
  if (s > W.shake && s < W.shake + 0.8 && dt > 0) burst(X(LANDED[0], LANDED[1]), g + 3, Z(LANDED[0], LANDED[1]), 9, 5, 0.22);
  if (on(OP.stir + W.shake)) sound('poof', fx, fz, 140, 0.8);
  if (on(OP.stir + W.leap)) sound('dive', c.px, c.pz, 140, 0.7);
  if (on(OP.stir + W.over - 0.1)) sound('cast_wind', c.px, c.pz, 140, 0.9);
  // (It's light before it's gone, and that goes up.)
  if (melted > 0 && melted < 1 && dt > 0) {
    const n = Math.floor(s * 60);
    sparks(X(x, z) + 2.6 * (rnd(n, 21) - 0.5), G(x, z) + y + L * 0.5, Z(x, z) + 2.6 * (rnd(n, 22) - 0.5), 8, 3, { life: 1.5, size: 0.3, color: '#f2fffb', fadeTo: NORTH[n % 3], gravity: -2.4, drag: 1.4, spread: 1.2 });
  }
  if (on(OP.stir + W.howl + 0.3)) {
    shake(0.6);
    sound('shimmer', fx, fz, 200, 1);
    NORTH.forEach((color, i) => card({ tile: 'shock', x: X(0, -5.2), y: G(0, -5.2) + 0.15, z: Z(0, -5.2), size: 2, grow: 11, life: 0.9, delay: 0.14 * i, face: 'ground', hot: 0.5, color }));
  }
  if (melted > 0 && melted < 1 && dt > 0) burst(X(x, z) + 2.4 * (rnd(Math.floor(s * 60), 2) - 0.5), G(x, z) + y + L * 0.5, Z(x, z) + 2.4 * (rnd(Math.floor(s * 60), 5) - 0.5), 14, 3.4, 0.26);
  pose(flow(s, [[0, DOWN], [W.burst - 0.3, DOWN], [W.burst + 0.2, WIDE], [W.drop, REST], [W.run - 0.1, REST], [W.run + 0.12, BLOWN], [W.skid, BLOWN], [W.settle, REST], [W.look - 0.1, REST], [W.look + 0.25, WAVED], [W.bow + 0.1, WAVED], [W.leap + 0.3, WIDE], [W.over + 0.2, BLOWN], [W.end - 0.15, REST]]));

  // The shots.
  showAll();
  if (s < W.burst - 0.2) {
    // Looking down at them, and it going round.
    const k = seg(0, W.burst);
    at(3 - 2 * k, g + 15 - 2 * k, -15 + 1.5 * k, 0, g, 0.6, 6, 0.05);
  } else if (s < W.land + 0.12) {
    // From under it.
    const k = seg(W.burst - 0.2, W.land);
    at(-4.8, g + 1.1, -5.6 - 1.6 * k, lerp(0.5, 0.2, k), g + lerp(2.2, 3.6, Math.sin(Math.PI * k)), lerp(7, -3.6, sm(k)), 18, -0.05);
  } else if (s < W.howl - 0.1) {
    at(6.4, g + 1.6, -9.4, 0, g + 2.4, -4, 8);
  } else if (s < W.drop + 0.02) {
    // Its whole throat to the sky. (And nobody in the way of it.)
    aside();
    const k = seg(W.howl - 0.1, W.drop);
    at(4.7 - 0.5 * k, g + 0.95, 0.4 - 0.6 * k, 0.1, g + 3.6 + 0.3 * k, -5.4, 8, 0.05);
  } else if (s < W.pass[0]) {
    // Its eyes.
    aside();
    at(-1.5, g + 1.5, -0.6, 0, g + 2.2, -5.4, 0);
  } else if (s < W.pass[1] - 0.04) {
    at(3.6, g + 1.2, 11.5, 0, g + 1.7, 0, 12, 0.05);
  } else if (s < W.pass[2] - 0.04) {
    at(-4.4, g + 1.3, -9.6, 0, g + 1.7, 0, 12, -0.06);
  } else if (s < W.skid - 0.02) {
    // And from over it: what it's drawn there.
    at(0.5, g + 21, -6, 0, g, 0.4, 6);
  } else if (s < W.spring) {
    const k = sm(seg(W.skid, W.spring));
    // (By the land it's on: it may have come round down a bank.)
    const low = G(SPRUNG[0], SPRUNG[1]);
    at(-3.2 - 0.5 * k, low + 2.3, 1.8 + 0.7 * k, -7.6, low + lerp(2.4, 2, k), 7.2, 8, 0.03);
  } else if (s < W.settle + 0.35) {
    const k = seg(W.spring, W.strike);
    const o = easeOut(seg(W.strike, W.settle + 0.35));
    at(8.2 + 1.2 * o, g + 1.6 + 0.8 * o, -7.2 - 1.6 * o, lerp(-4.5, 0.6, sm(k)), g + lerp(3.6, 1.8, k), lerp(4, -0.6, sm(k)), 10, -0.05 * (1 - o));
  } else {
    const k = sm(seg(W.settle + 0.35, W.look));
    const cg = st.p.y;
    // (Low, to have the whole of it against the sky as it comes.)
    const j = sm(seg(W.leap - 0.1, W.leap + 0.4)) * (1 - sm(seg(W.over, W.over + 0.35)));
    at(lerp(-3.4, -3, k), cg + 1.7 - 0.5 * j, -h.D - lerp(4.4, 3.6, k) - 0.8 * j, lerp(1.1, 0.3, sm(seg(W.leap, W.over + 0.3))), cg + 2.1 + 1.9 * j, lerp(LANDED[1], -h.D + 1, sm(seg(W.leap, W.over + 0.3))), 14 * j);
    key(3, '#ffffff', 14);
  }
}
/** Where one of the great stands, among the others. */
const spot = (i: number): [number, number, number] => (i === 0 ? [0, 0, 0] : [2.4 * Math.cos(i * 2.4), 0, 2.4 * Math.sin(i * 2.4)]);

// ---------------------------------------------------------------------------------------------------------------- the yeti

const Y = YETI;
/** Where it rolls them up: along this line, from here to here; and how big the ball gets. */
const LANE = { z: 6, from: -8.5, to: 3.2, small: 0.8, big: 2.75 };
function yeti(h: Here, s: number) {
  const seg = since(s);
  const { c, dt, sim } = st;
  const { G, X, Z, at, puff, fx, fz } = h;
  const g = h.gF;
  const L = TALL.yeti;
  const to = (x: number, z: number) => Math.atan2(x, z);
  const LAND: [number, number] = [2.9, 4];
  // The yeti.
  const push = seg(Y.push, Y.pushed);
  const pushed = 0.3 * push + 0.7 * push * push * (1.6 - 0.6 * push);
  const lane = lerp(LANE.from, LANE.to, pushed);
  const fly = seg(Y.spring, Y.meet);
  const drop = seg(Y.meet + 0.05, Y.land);
  const face = to(-LANE.to, -LANE.z);
  let [x, z, y] = [lane, LANE.z, 0];
  if (s > Y.spring) {
    [x, z] = [lerp(LANE.to, 2.1, sm(fly)), lerp(LANE.z, 3.2, sm(fly))];
    y = 8.6 * easeOut(fly) * (1 - easeIn(drop));
    [x, z] = [lerp(x, LAND[0], drop), lerp(z, LAND[1], drop)];
  }
  const rising = to(0.9, -1);
  const yaw = s < Y.stoop ? veer(rising, Math.PI / 2, seg(Y.roar + 0.9, Y.stoop + 0.1)) : s < Y.rise ? veer(Math.PI / 2, face, seg(Y.lift + 0.2, Y.spring)) : veer(face, to(-LAND[0], -h.D - LAND[1]), seg(Y.rise, Y.thump - 0.1));
  const melted = seg(Y.topple + 0.62, Y.end - 0.1);
  h.kin(x, G(x, z) - 0.08 + y, z, yaw, s, (lane - LANE.from) / L, melted);
  // It gets dark as it gets up. Every blow on its chest lights a quarter of it; and what's in there comes out of its mouth, and
  // is all over the sky.
  const LEN = c.dur - OP.stir;
  const night = sm(seg(0.3, Y.beat[0])) * (1 - 0.3 * sm(seg(Y.rise, Y.thump))) * (1 - sm(seg(LEN - 0.9, LEN - 0.05)));
  nightfall(night);
  const { spirit } = shineAt('yeti', s);
  const roared = seg(Y.roar + 0.08, Y.roar + 0.5);
  northern(h, (0.25 * seg(Y.beat[0], Y.beat[3]) + 0.75 * sm(roared)) * (1 - sm(seg(LEN - 1, LEN - 0.1))), 0, Math.max(roared * (1 - sm(seg(Y.roar + 0.8, Y.stoop + 0.4))), seg(Y.meet, Y.meet + 0.05) * (1 - seg(Y.meet + 0.2, Y.crash)), seg(Y.crash, Y.crash + 0.08) * (1 - sm(seg(Y.land, Y.rise)))), 0, g + 13.5, 0.4);
  if (spirit > 0.05 && melted < 1) light(X(x, z), G(x, z) + y + L * 0.6, Z(x, z), 3.4 * spirit, 20, 0.07, NORTH[Math.floor(s * 1.3) % 3]);
  // (The way it goes up there, and comes down.)
  if (s > Y.spring && s < Y.land + 0.1) wake(1, X(x, z), G(x, z) + y + L * 0.45, Z(x, z), 1.7, 0.75);
  if (s > Y.roar) motes(h, s, y > 0.5 ? 1 : 0.5, x, G(x, z) + y + 1, z, L * 0.8, L * 0.8);
  goingUp(h, s, melted, x + 0.5, G(x, z), z + 2, L, 3);
  heap(h, s, LANE.from, LANE.z, 5, 2.4, 0, Y.left + 0.25, Y.stand + 1.2);
  if (sim.snow && push > 0 && push < 1) track(sim.snow, X(LANE.from + 2, LANE.z), Z(LANE.from + 2, LANE.z), X(lane + 3, LANE.z), Z(lane + 3, LANE.z), 0.8 + 1.5 * pushed, 0);

  // The ball: rolled up, up over its head, away, and down.
  const R = lerp(LANE.small, LANE.big, sm(pushed));
  const ballX = (l: number) => l + 2.6 + lerp(LANE.small, LANE.big, sm((l - LANE.from) / (LANE.to - LANE.from)));
  const wide = (LANE.big - LANE.small) / (LANE.to - LANE.from);
  /** How far it's rolled, by the time the yeti's got to `l`. */
  const rolled = (l: number) => Math.log(1 + (wide * (l - LANE.from)) / LANE.small) / wide * 1.12;
  const up1 = seg(Y.lift + 0.05, Y.held);
  const over = G(LANE.to, LANE.z) + L * 0.98 + LANE.big;
  let [bx, by, bz] = [ballX(lane), G(ballX(lane), LANE.z) + R * 0.96, LANE.z];
  if (up1 > 0) {
    const e = sm(up1);
    [bx, by] = [lerp(ballX(LANE.to), LANE.to, e * e), lerp(by, over, easeOut(e)) - 1.1 * sm(seg(Y.held, Y.heave - 0.1)) * (1 - seg(Y.heave - 0.1, Y.heave + 0.03))];
  }
  const meetY = g + 12.6;
  if (s > Y.heave) {
    const k = seg(Y.heave, Y.meet);
    [bx, bz] = [lerp(LANE.to, 0, k), lerp(LANE.z, 0.4, k)];
    by = lerp(over, meetY, k) + 4 * 4.6 * k * (1 - k);
  }
  if (s > Y.meet) {
    const k = easeIn(seg(Y.meet, Y.crash));
    [bx, by, bz] = [0, lerp(meetY, g + LANE.big * 0.6, k), lerp(0.4, 0, k)];
  }
  const roll = rolled(lane) + (s > Y.heave ? 2.2 * (s - Y.heave) : 0);
  if (s > Y.stoop + 0.1 && s < Y.crash) {
    const w = prop(2, 'snowball', X(bx, bz), by, Z(bx, bz), R * seg(Y.stoop + 0.1, Y.push + 0.1), 1, SNOW);
    const d = c.yaw + Math.PI / 2;
    [w.nx, w.nz, w.m] = [Math.sin(d), Math.cos(d), roll];
    // (It takes the light off the yeti's hands as it's rolled; and it's cracked right through by its fists.)
    [w.k, w.ny] = [0.15 + 0.6 * pushed + 0.25 * seg(Y.held, Y.heave), 0.25 * seg(Y.heave, Y.meet - 0.03) + 0.75 * seg(Y.meet - 0.03, Y.meet + 0.05)];
    if (s > Y.pushed) light(X(bx, bz), by, Z(bx, bz), 3 + 6 * w.ny, 18, 0.07, NORTH[Math.floor(s * 2.3) % 3]);
    if (s > Y.heave) wake(0, X(bx, bz), by, Z(bx, bz), R * 0.8, 0.8);
    if (s > Y.heave && dt > 0) motes(h, s, 1, bx, by - R * 0.6, bz, R * 1.4, R * 1.2);
  }

  // Them: blown into a row by the breath of it; picked up one by one, arms and legs out of the snow; and down with it.
  const n = c.victims.length;
  each((v, j) => {
    const [x0, z0] = h.home(v, j, 9);
    if (s >= Y.crash) {
      if (!v.big) return;
      const [ox, , oz] = spot(j);
      h.put(v, ox, 0, oz);
      v.stance = battered(s, [], Y.crash);
      v.look = 0;
      return;
    }
    // (The great go into it along with the rest: there's a lot of it, and it's a yeti.)
    const big = v.big ? 1 : 0;
    const put = (x: number, y: number, z: number, spin: number, scale = 1) => {
      if (!big) return h.put(v, x, y, z, spin);
      seize(v, X(x, z), y, Z(x, z), scale);
      v.spin = spin;
    };
    const row = lerp(-1.6, 5.6, n > 1 ? j / (n - 1) : 0.3);
    // (When the ball's front comes to it.)
    let when = Y.push;
    while (when < Y.pushed && ((q) => ballX(lerp(LANE.from, LANE.to, 0.3 * q + 0.7 * q * q * (1.6 - 0.6 * q))) + 0.3)((when - Y.push) / (Y.pushed - Y.push)) < row) when += 0.02;
    const side = big ? 0 : (rnd(j, 12) - 0.5) * 1.3;
    if (s < when) {
      const [px, pz, py, k] = hops(s, [[0, x0, z0, 0], [Y.roar + 0.12, x0, z0, 0], [Y.roar + 0.75 + 0.1 * rnd(j, 2), row + 0.6, LANE.z + side, big ? 1 : 2.4], [Y.roar + 1.1, row, LANE.z + side, 0.5]]);
      put(px, G(px, pz) + py, pz, k > 0 && !big ? k * TAU : 0);
      v.u.yaw = c.yaw + to(lane - px, LANE.z - pz);
      v.stance = { ...EASE, ...(k > 0 ? HUNG : s < Y.roar ? WARY : DAZED) } as Stance;
      return;
    }
    const q = (when - Y.push) / (Y.pushed - Y.push);
    const l0 = lerp(LANE.from, LANE.to, 0.3 * q + 0.7 * q * q * (1.6 - 0.6 * q));
    // (Round with it: from where it met them, low in front, under, up the back and over.)
    const a = roll - rolled(l0) + 0.55;
    const o = side * 0.75;
    const flat = Math.sqrt(1 - Math.min(0.8, o * o));
    const [dx, dy] = [Math.cos(a) * flat, -Math.sin(a) * flat];
    const out = R * (big ? 0.7 : 0.93);
    // (And packed in tight.)
    const small = big ? lerp(1, Math.min(1, 2.3 / v.u.def.scale), sm(seg(when, when + 0.5))) : 1;
    put(bx + dx * out, by + dy * out - 0.95 * v.u.def.scale * small, bz + o * out, a + Math.PI / 2, small);
    v.u.yaw = c.yaw + Math.PI / 2;
    v.stance = { ...EASE, ...HUNG, r: [-0.8 + 0.3 * Math.sin(s * 17 + j), 0.4, 0.2], l: [0.8, 0.4 + 0.3 * Math.sin(s * 15 + j * 2), 0.1] } as Stance;
    if (on(OP.stir + when + 0.02)) {
      chip(v, 0.1);
      burst(v.x, v.y + 0.6, v.z, 10, 4, 0.2);
      sound('poof', fx, fz, 160, 0.8);
    }
  });

  puff(3, Y.left - 0.1, LANE.from + 2.6, LANE.z - 2.2, 3, 0.85);
  puff(4, Y.right - 0.1, LANE.from - 2.8, LANE.z - 1.6, 3, 0.85);
  puff(5, Y.haul + 0.4, LANE.from, LANE.z, 7, 0.5);
  puff(6, Y.roar + 0.08, LANE.from + 3.5, LANE.z - 2, 9, 0.1, 1.5, 11, -5);
  puff(7, Y.pushed, ballX(LANE.to), LANE.z, 5, 0.2, 0, 4, 0);
  puff(8, Y.meet, 0, 0.4, 4.5, 0.5, 11);
  puff(9, Y.crash, 0, 0, 13, 0.1);
  puff(10, Y.crash, 0, 0, 8, 0.9);
  puff(11, Y.land, LAND[0], LAND[1], 5, 0.1);
  puff(12, Y.topple + 0.58, LAND[0] + 1, LAND[1] + 3, 7, 0.12);
  puff(13, Y.end - 0.6, LAND[0] + 1, LAND[1] + 3, 4.5, 0.3);

  if (on(OP.stir + 0.02)) sound('rumble', fx, fz, 160, 1);
  for (const b of [Y.left + 0.16, Y.right + 0.16])
    if (on(OP.stir + b)) {
      sound('slam', fx, fz, 170, 0.9);
      shake(0.8);
    }
  if (on(OP.stir + Y.haul + 0.4)) sound('boom', fx, fz, 170, 0.8);
  if (s > Y.haul && s < Y.stand) shake(0.3);
  Y.beat.forEach((b, i) => {
    if (!on(OP.stir + b)) return;
    sound('drum', fx, fz, 180, 1);
    shake(0.45);
    // (Out over the snow from under it, further each time.)
    ripple(h, x, z, 7 + 2.5 * i, i);
    light(X(x, z), G(x, z) + L * 0.6, Z(x, z), 9 + 2 * i, 24, 0.22, NORTH[i % 3]);
  });
  if (on(OP.stir + Y.roar + 0.05)) {
    sound('charge', fx, fz, 200, 1);
    sound('cast_wind', fx, fz, 200, 1);
    each((v) => chip(v, 0.08));
    punch(0.5);
  }
  if (on(OP.stir + Y.roar + 0.1)) {
    sound('shimmer', fx, fz, 200, 1);
    NORTH.forEach((color, i) => card({ tile: 'shock', x: X(x, z), y: G(x, z) + 0.15 + 0.04 * i, z: Z(x, z), size: 3, grow: 12, life: 0.95, delay: 0.13 * i, face: 'ground', hot: 0.6, color }));
  }
  if (s > Y.roar + 0.05 && s < Y.roar + 0.9) {
    shake(0.6);
    lines(0.5);
    // What it's crying, going out of its mouth and up.
    if (dt > 0) {
      const n = Math.floor(s * 60);
      const [mx, mz] = [x + 2.2 * Math.sin(yaw), z + 2.2 * Math.cos(yaw)];
      sparks(X(mx, mz), G(x, z) + L * 0.8, Z(mx, mz), 5, 6, { life: 1.3, size: 0.42, color: '#f2fffb', fadeTo: NORTH[n % 3], gravity: -5, drag: 0.9, spread: 0.5 });
      if (n % 5 === 0) {
        // (Up, and off over them: never at the lens.)
        const [tx, tz] = [x + 26 * (rnd(n, 31) - 0.35), z + 4 + 14 * rnd(n, 32)];
        streak(X(mx, mz), G(x, z) + L * 0.8, Z(mx, mz), X(tx, tz), g + 15 + 12 * rnd(n, 33), Z(tx, tz), 0.16, 0.5, NORTH[Math.floor(n / 5) % 3]);
      }
    }
  }
  if (on(OP.stir + Y.push)) sound('rumble', fx, fz, 180, 1);
  if (push > 0 && push < 1) {
    shake(0.25 + 0.3 * push);
    if (dt > 0) burst(X(bx + R * 0.8, LANE.z), G(bx, LANE.z) + 0.3, Z(bx + R * 0.8, LANE.z), 6, 5, 0.26);
    beats(OP.stir + Y.push, OP.stir + Y.pushed, 5, () => sound('slam', fx, fz, 160, 0.5));
  }
  if (on(OP.stir + Y.held)) sound('clang_big', fx, fz, 120, 0.3);
  if (on(OP.stir + Y.heave)) sound('swing_heavy', fx, fz, 180, 1);
  if (on(OP.stir + Y.spring)) {
    sound('boom', fx, fz, 170, 0.8);
    shake(0.8);
  }
  if (on(OP.stir + Y.meet)) {
    impact(0.12);
    shake(1.2);
    punch(0.8);
    each((v) => chip(v, 0.14));
    sound('hit_heavy', fx, fz, 190, 1);
    sound('finisher', fx, fz, 190, 0.6);
    // It cracks, and there's all that in it.
    NORTH.forEach((color, i) => {
      card({ tile: 'shock', x: X(0, 0.4), y: meetY, z: Z(0, 0.4), size: 4, grow: 6 - i, life: 0.55 + 0.1 * i, delay: 0.04 * i, face: 'camera', hot: 0.7, color });
      sparks(X(0, 0.4), meetY, Z(0, 0.4), 22, 13 - 2 * i, { life: 1.2, size: 0.36, color: '#f2fffb', fadeTo: color, gravity: 2, drag: 1.2 });
    });
    light(X(0, 0.4), meetY, Z(0, 0.4), 24, 40, 0.4, NORTH[1]);
  }
  if (s > Y.meet && s < Y.crash) lines(0.9);
  if (on(OP.stir + Y.crash)) {
    last(h, 0, 0, 4.6, 0.8);
    letGo(h, 0, 0, 1.25);
  }
  if (on(OP.stir + Y.land)) {
    sound('slam', fx, fz, 170, 1);
    shake(0.8);
  }
  if (on(OP.stir + Y.thump)) {
    sound('drum', fx, fz, 160, 1);
    ripple(h, x, z, 9, 0);
  }
  if (on(OP.stir + Y.topple + 0.58)) {
    sound('slam', fx, fz, 170, 1);
    sound('poof', fx, fz, 170, 1);
    shake(0.9);
  }
  pose(flow(s, [[0, DOWN], [Y.haul, DOWN], [Y.stand, WIDE], [Y.stoop, REST], [Y.lift, REST], [Y.held, WIDE], [Y.heave, WIDE], [Y.meet - 0.1, WIDE], [Y.meet + 0.08, DOWN], [Y.rise, DOWN], [Y.rise + 0.5, REST], [Y.thump, REST], [Y.thump + 0.25, WAVED], [Y.topple + 0.2, WAVED], [Y.end - 0.3, REST]]));

  // The shots.
  showAll();
  const lz = LANE.z;
  if (s < Y.haul + 0.1) {
    // Hands.
    const k = seg(0, Y.haul);
    at(LANE.from + 7.4 - 0.8 * k, g + 1.5, lz - 8.6 + 0.6 * k, LANE.from, g + 2, lz - 0.6, 6, -0.03);
  } else if (s < Y.beat[0] - 0.12) {
    // Up, and up.
    const k = sm(seg(Y.haul + 0.1, Y.stand + 0.2));
    at(LANE.from + 11.4, g + 1.9, lz - 14.6, LANE.from + 0.6, g + lerp(2, 4.6, k), lz, 2, -0.05);
  } else if (s < Y.roar + 0.98) {
    const k = seg(Y.beat[0] - 0.12, Y.roar + 0.98);
    at(LANE.from + 4.6 - 0.8 * k, g + 3.2 + 0.9 * k, lz - 13 + 2.2 * k, LANE.from, g + 5.1 + 0.4 * k, lz, 2, 0.02);
  } else if (s < Y.push + 0.12) {
    // Them in a row; and it bending down at the end of it.
    at(9.4, g + 1.7, lz - 3, -3.5, g + 2.7, lz, 8);
  } else if (s < Y.pushed + 0.05) {
    // Alongside.
    const k = sm(seg(Y.push + 0.12, Y.pushed));
    const m = lerp(-3.5, 5, k);
    at(m + 3.2, g + 2.4, lz - 12.2, m, g + 3.2, lz, 6, 0.02);
  } else if (s < Y.heave - 0.08) {
    // Up over its head.
    const k = sm(seg(Y.pushed + 0.05, Y.held));
    at(LANE.to - 7.8, g + 1.3, lz - 9.4, LANE.to + 1.5 * (1 - k), g + lerp(3.4, 7.4, k), lz, 16, 0.05);
  } else if (s < Y.meet - 0.16) {
    // It, and then the yeti after it.
    const k = sm(seg(Y.heave - 0.08, Y.meet - 0.16));
    at(-9.5, g + 2, -9.5, lerp(3, 1, k), g + lerp(8.5, 13, k), lerp(5, 1.5, k), 20, -0.04);
  } else if (s < Y.meet + 0.1) {
    // Up there with them.
    at(-8.2, g + 14.6, -4.4, 0.9, g + 12.6, 1.6, 8, 0.1);
  } else if (s < Y.rise + 0.1) {
    const k = seg(Y.meet + 0.1, Y.crash);
    const o = easeOut(seg(Y.crash, Y.rise));
    at(-9.4 - 2.4 * o, g + 3 + 1.6 * o, -9.5 - 2 * o, 0.6, g + lerp(9, 2.6, easeIn(k)) + 0.5 * o, 1, 16, -0.05 * (1 - o));
  } else {
    // The two of them.
    const k = sm(seg(Y.rise + 0.1, Y.thump));
    const cg = st.p.y;
    at(lerp(-3.4, -2.4, k), cg + 2, -h.D - lerp(5.4, 4.2, k), lerp(1.4, 1.8, k), cg + lerp(3, 3.4, k), 2, 2);
    key(3, '#ffffff', 14);
  }
}

// ------------------------------------------------------------------------------------------------------------- Old Winter

const O = OLD;
const HILL = { from: 21, stop: 9.2, stamp: 5.4 };
function oldwinter(h: Here, s: number) {
  const seg = since(s);
  const { c, dt, sim } = st;
  const { G, X, Z, at, puff, fx, fz } = h;
  const g = h.gF;
  const L = TALL.mammoth;
  const walk = seg(O.walk, O.walked + 0.1);
  // (It gathers way, and keeps it, and stops.)
  const on1 = walk < 0.2 ? walk * walk * 2.5 : walk > 0.8 ? 1 - 2.5 * (1 - walk) * (1 - walk) * 1 : 0.1 + ((walk - 0.2) / 0.6) * 0.8;
  const z = lerp(HILL.from, HILL.stop, on1) - (HILL.stop - HILL.stamp) * sm(seg(O.rear + 0.05, O.high));
  // (On what the land comes to under the four of its feet.)
  const y = (G(-2.4, z - 4) + G(2.4, z - 4) + G(-2.4, z + 4) + G(2.4, z + 4)) / 4;
  const melted = seg(O.gone, O.end - 0.1);
  const me = h.kin(0, y - 0.15, z, Math.PI, s, (HILL.from - z) / L, melted);
  [me.tx, me.ty] = [0, 0];
  // Night comes with it. It calls, and the lights come out, and down to it; and there are others where it comes from.
  const LEN = c.dur - OP.stir;
  const night = sm(seg(0.2, O.stand)) * (1 - 0.35 * sm(seg(O.still, O.bow))) * (1 - sm(seg(LEN - 1, LEN - 0.05)));
  nightfall(night);
  const called = sm(seg(O.call + 0.15, O.call + 0.9));
  const thread = sm(seg(O.call + 0.3, O.call + 0.75)) * (1 - sm(seg(O.call + 1.15, O.walk + 0.25)));
  const struck = seg(O.stomp, O.stomp + 0.08) * (1 - sm(seg(O.stomp + 0.5, O.still + 0.4)));
  northern(h, called * (1 - sm(seg(LEN - 1.1, LEN - 0.1))), thread, Math.max(thread, struck), 0, y + L * 0.86, z - L * 0.55, 66);
  const { spirit } = shineAt('mammoth', s);
  if (spirit > 0.05 && melted < 1) light(X(0, z - 6), y + L * 0.55, Z(0, z - 6), 4 * spirit, 34, 0.07, NORTH[Math.floor(s * 1.1) % 3]);
  if (s > O.call + 0.6) motes(h, s, 0.8, 0, y + 2, z, 13, L * 0.8);
  goingUp(h, s, melted, 0, y, z, 11, L * 0.75 * (1 - melted));
  // The herd: two more, that are nothing but light, a step or so behind it. They do as it does; and when it comes down they're gone,
  // out over the snow.
  for (const i of [0, 1]) {
    const a = sm(seg(O.call + 0.75 + 0.2 * i, O.walk + 0.1 + 0.2 * i)) * (1 - seg(O.stomp + 0.02, O.stomp + 0.3));
    if (a <= 0.01) continue;
    const side = i ? -1 : 1;
    const [px, pz] = [side * (11.5 + 1.5 * i), z + 5.5 + 2.5 * i];
    const w = prop(30 + i, 'snowkin', X(px, pz), y - 0.15, Z(px, pz), L * (0.84 - 0.08 * i), 0.8 * a, ICE);
    [w.nx, w.nz, w.h, w.ny, w.k, w.m, w.tx, w.ty] = [Math.sin(c.yaw + Math.PI), Math.cos(c.yaw + Math.PI), s < O.high ? s - 0.12 * (i + 1) : s, (HILL.from - z) / L + 0.17 * (i + 1), 0, c.mem[0], 1, 1];
  }
  // Its tusks leave their way through the air behind them.
  if (TUSKS.seen && s > O.walk + 0.1 && s < O.stomp + 0.7) {
    const quick = Math.max(sm(seg(O.low - 0.1, O.toss)), 0) * (1 - 0.4 * seg(O.stomp, O.stomp + 0.7));
    [TUSKS.l, TUSKS.r].forEach((p, i) => wake(i, p.x, p.y, p.z, 0.7 + 0.8 * quick, 0.5 + 0.5 * quick, seg(O.walk + 0.1, O.walk + 0.4) * (1 - seg(O.stomp + 0.2, O.stomp + 0.7))));
  }
  // The hill it was: trees and all.
  heap(h, s, 0, HILL.from, 9.5, 6.2, 0, O.heave + 0.5, O.walk);
  if (on(OP.stir + 0.3)) crush(X(0, HILL.from), Z(0, HILL.from), 9);
  O.steps.forEach((b, i) => {
    if (on(OP.stir + b)) {
      const zz = lerp(HILL.from, HILL.stop, (i + 1) / O.steps.length) - 3.4;
      crush(X(0, zz), Z(0, zz), 6);
      shake(1.1);
      sound('slam', fx, fz, 200, 1);
      sound('boom', fx, fz, 200, 0.8);
      if (sim.snow) track(sim.snow, X(i % 2 ? 2.6 : -2.6, zz), Z(i % 2 ? 2.6 : -2.6, zz), X(i % 2 ? 2.6 : -2.6, zz - 0.4), Z(i % 2 ? 2.6 : -2.6, zz - 0.4), 1.7, i);
      each((v) => chip(v, 0.04));
      // (Light, out of the ground, wherever it treads.)
      for (const k of [0, 1]) ripple(h, i % 2 ? 2.6 : -2.6, zz, 12 + 5 * k, i + k);
    }
    puff(3 + i, b, i % 2 ? 2.6 : -2.6, lerp(HILL.from, HILL.stop, (i + 1) / O.steps.length) - 3.4, 5, 0.1);
  });
  puff(2, O.heave, 0, HILL.from, 15, 0.25);
  puff(6, O.heave + 0.9, 0, HILL.from - 3, 11, 0.4);
  puff(7, O.call + 0.4, 0, HILL.from - 9, 10, 0.1, 5, 0, -14);
  puff(8, O.toss + 0.02, 0, 0, 8, 0.85, 0, 0, 2);
  puff(9, O.stomp, 0, 0, 22, 0.06);
  puff(10, O.stomp, 0, 0, 13, 0.7);
  puff(11, O.stomp + 0.12, 0, 0, 30, 0.02);
  puff(12, O.gone + 0.2, 0, z, 13, 0.35);
  puff(13, O.gone + 0.6, 0, z - 4, 10, 0.2);
  // (Snow off its back whenever it moves.)
  if (dt > 0 && s > O.heave && s < O.gone && Math.floor(s * 20) !== Math.floor((s - dt) * 20)) {
    const n = Math.floor(s * 20);
    burst(X(6 * (rnd(n, 1) - 0.5), z + 7 * (rnd(n, 2) - 0.5)), y + L * (0.55 + 0.3 * rnd(n, 3)) * sm(seg(O.heave, O.stand)), Z(6 * (rnd(n, 1) - 0.5), z + 7 * (rnd(n, 2) - 0.5)), 5, 1.4, 0.4);
  }

  // Them: shaken together by its coming; up off its tusks; and down where its feet are going.
  each((v, i) => {
    const [x0, z0] = h.home(v, i, 9);
    const a = i * 2.4;
    const r = 0.8 + 0.85 * Math.sqrt(i);
    const [ox, , oz] = v.big ? spot(i) : [Math.cos(a) * r, 0, Math.sin(a) * r * 0.7];
    if (s >= O.stomp) {
      if (v.big) h.put(v, ox, 0, oz);
      if (v.big) v.stance = battered(s, [], O.stomp);
      return;
    }
    const near = (k: number): [number, number] => [lerp(x0, ox, k), lerp(z0, oz, k)];
    const high = 11 + 5 * rnd(i, 8);
    const rows: Hop[] = [[0, x0, z0, 0], [O.steps[0], x0, z0, 0], [O.steps[0] + 0.45, ...near(0.35), 0.8], [O.steps[1], ...near(0.35), 0], [O.steps[1] + 0.45, ...near(0.7), 1], [O.steps[2], ...near(0.7), 0], [O.steps[2] + 0.45, ox, oz, 1.2], [O.toss + 0.03 * rnd(i, 4), ox, oz, 0], [O.stomp - 0.02, ox * 0.8, oz * 0.8, high]];
    const [px, pz, py, k] = hops(s, rows);
    const up1 = s > O.toss;
    h.put(v, px, G(px, pz) + py, pz, up1 ? k * TAU * (1.5 + rnd(i, 6)) * (i % 2 ? 1 : -1) : 0);
    if (v.big) {
      // (Even one of the great goes up off those: not far, and it knows about it when it's down.)
      const k1 = seg(O.toss, O.toss + 0.95);
      if (k1 > 0 && k1 < 1) seize(v, X(ox, oz), G(ox, oz) + 4 * 4.5 * k1 * (1 - k1), Z(ox, oz));
      if (on(OP.stir + O.toss + 0.95)) {
        sound('slam', fx, fz, 160, 1);
        shake(0.8);
      }
      v.stance = k1 > 0 && k1 < 1 ? ({ ...EASE, ...HUNG } as Stance) : k1 >= 1 ? ({ ...EASE, ...KNEELED } as Stance) : battered(s, [...O.steps], O.stomp);
    } else v.stance = { ...EASE, ...(up1 || k > 0 ? HUNG : s < O.stand ? WARY : REELED) } as Stance;
    if (!up1) v.u.yaw = c.yaw;
  });

  if (on(OP.stir + 0.02)) sound('rumble', fx, fz, 200, 1);
  if (s > O.stir && s < O.stand) shake(0.25 + 0.35 * seg(O.stir, O.heave));
  if (on(OP.stir + O.heave)) {
    sound('explosion', fx, fz, 200, 0.9);
    sound('rumble', fx, fz, 200, 1);
  }
  if (on(OP.stir + O.stand)) sound('slam', fx, fz, 200, 1);
  if (on(OP.stir + O.call)) {
    sound('charge', fx, fz, 240, 1);
    sound('thunder', fx, fz, 240, 0.7);
  }
  if (s > O.call + 0.2 && s < O.call + 1.1) {
    shake(0.55);
    lines(0.35);
    if (dt > 0) sparks(X(0, z - L * 0.75), y + L * 0.85, Z(0, z - L * 0.75), 4, 5, { life: 1.4, size: 0.6, color: '#f2fffb', fadeTo: NORTH[Math.floor(s * 60) % 3], gravity: -5, drag: 0.9, spread: 0.8 });
  }
  if (on(OP.stir + O.call + 0.45)) {
    sound('shimmer', fx, fz, 220, 1);
    NORTH.forEach((color, i) => card({ tile: 'shock', x: X(0, z - 6), y: G(0, z - 6) + 0.15, z: Z(0, z - 6), size: 5, grow: 9, life: 1.1, delay: 0.15 * i, face: 'ground', hot: 0.5, color }));
  }
  if (on(OP.stir + O.toss - 0.1)) sound('swing_heavy', fx, fz, 200, 1);
  if (on(OP.stir + O.toss)) {
    impact(0.12);
    shake(1.4);
    punch(0.7);
    each((v) => chip(v, 0.16));
    sound('hit_heavy', fx, fz, 200, 1);
  }
  if (on(OP.stir + O.rear + 0.3)) sound('charge', fx, fz, 240, 0.9);
  if (s > O.high + 0.12 && s < O.stomp) lines(0.8);
  if (on(OP.stir + O.stomp)) {
    last(h, 0, 0, 6.5, 1.4);
    letGo(h, 0, 0, 1.7);
    // And over the whole field, one after another.
    NORTH.forEach((color, i) => card({ tile: 'shock', x: fx, y: g + 0.3 + 0.1 * i, z: fz, size: 8, grow: 11, life: 1.3, delay: 0.12 + 0.16 * i, face: 'ground', hot: 0.6, color }));
    sound('thunder', fx, fz, 240, 1);
  }
  if (on(OP.stir + O.gone + 0.1)) {
    sound('rumble', fx, fz, 180, 0.8);
    sound('cast_wind', fx, fz, 180, 1);
  }
  if (melted > 0 && melted < 1 && dt > 0) for (let i = 0; i < 3; i++) burst(X(7 * (rnd(Math.floor(s * 60), i) - 0.5), z + 5 * (rnd(Math.floor(s * 60), i + 5) - 0.5)), y + L * 0.8 * (1 - melted) * rnd(Math.floor(s * 60), i + 9), Z(0, z), 8, 3, 0.5);
  pose(flow(s, [[0, DOWN], [O.heave, DOWN], [O.stand, WIDE], [O.call + 0.6, WIDE], [O.walk, REST], [O.low, REST], [O.toss + 0.06, WAVED], [O.high, WAVED], [O.stomp + 0.05, DOWN], [O.still, DOWN], [O.still + 0.5, REST], [O.bow, REST], [O.bow + 0.4, BOWED], [O.gone, BOWED], [O.gone + 0.6, REST]]));

  // The shots.
  showAll();
  if (s < O.heave - 0.05) {
    // A hill, behind them. Wasn't there a moment ago.
    const k = seg(0, O.heave);
    at(4.6, g + 2.2, -9.4, 0.6, g + 3.2 + 0.8 * k, 14, 8);
  } else if (s < O.call - 0.1) {
    // Up it gets.
    const k = sm(seg(O.heave, O.stand + 0.1));
    at(-13.5 + 1.5 * k, g + 2 + 0.6 * k, -0.5, 0, g + lerp(4, 8.6, k), HILL.from - 2, 16, 0.04);
  } else if (s < O.walk) {
    const k = seg(O.call - 0.1, O.walk);
    at(8.5 - 1.5 * k, g + 3, 1.5, 0, y + 11.4, HILL.from - 4, 12, -0.05);
  } else if (s < O.low - 0.1) {
    // It comes: from behind them, small.
    const k = seg(O.walk, O.low);
    at(-3.2 + 0.6 * k, g + 1.7, -9.4 - 0.6 * k, 0, g + lerp(6.2, 7, k), 8, 20, 0.03);
  } else if (s < O.rear + 0.15) {
    // Its tusks, and all of them off the end of them.
    const k = seg(O.low - 0.1, O.rear);
    at(14.5, g + 3.2 + 1 * k, -5.5, 0, g + lerp(4.4, 8.6, easeOut(k)), 3.4, 18, -0.04);
  } else if (s < O.stomp - 0.2) {
    // Up on its hind legs, right over the lens.
    const k = seg(O.rear + 0.15, O.stomp - 0.2);
    at(-8.6 + 0.6 * k, g + 1.2, -11.5, 0, g + lerp(9, 13, sm(k)), 3, 26, 0.06);
  } else if (s < O.still + 0.1) {
    const o = easeOut(seg(O.stomp, O.still));
    at(-9.5 - 1.5 * o, g + 5 + 2.5 * o, -14.5 - 2 * o, 0, g + 6.2 - 0.4 * o, 2, 22, -0.04 * (1 - o));
  } else {
    // The two of them.
    const k = sm(seg(O.still + 0.1, O.touch));
    const cg = st.p.y;
    at(lerp(4.2, 2.6, k), cg + lerp(2.2, 1.6, k), -h.D - lerp(6.5, 4.6, k), 0, cg + lerp(6.4, 5, k), 0, 12);
    key(3, '#ffffff', 14);
  }
}

defineMove('whiteout', 'Whiteout', whiteout, OP.stir + LONG.snowman, 24, 12);
setBoss('whiteout', SNOW_REACH);
