/* Subjugate: the King's own trick, off the upper steps of his Stair. You look at them, and that's all you do. Whoever's a
   great deal weaker than you goes out like a candle; whoever's nearer to you is put on one knee; and whoever's a match for
   you is still standing there when it's over.

   It does no harm, so nothing about it is worked out in damage. How strong somebody is, is how much of your power it'd take
   to put them down (their whole health, over your power: being hurt already makes no odds). This has who that comes to
   what, and what it looks like; sim.ts (`subdue`) does it to them. */
import { act, aside, blaze, camAt, card, clamp01, type Cut, dark, drain, easeOut, ground, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, subdue, up } from './cutaway';
import { defineMove, setBlast, shock } from './moves';
import type { Unit } from './sim';
import { smoke } from './spells';
import { flow, type Stance } from './stance';

/** Weaker than this, they're out; than this, they kneel; past it they're a match for you. (A foot soldier of the last war's
    about 1.5 to a strong mage, a champion 4 to 6, a Warlord 20; whoever has a step of the Stair, 20 and up.) */
export const OUT = 4;
export const KNEELS = 16;
/** How far it's felt; how long they're on that knee; and how long it gives even a match for you pause. */
export const REACH = 42;
export const KNEEL_TIME = 4.5;
export const PAUSE = 0.9;

export type Fate = 'out' | 'knelt' | 'stood';
/** What becomes of somebody this strong. (`somebody`: they've a name, and don't faint for anyone.) */
export const fateOf = (strong: number, somebody = false): Fate => (strong > KNEELS ? 'stood' : strong > OUT || somebody ? 'knelt' : 'out');

/** How it came out, for the banner. */
export function tally(n: Record<Fate, number>): string {
  const rest = [n.knelt && `${n.knelt} on one knee`, n.stood && `${n.stood} still standing`].filter(Boolean).join(', ');
  if (!n.out && !rest) return 'Save it for a crowd\nNOBODY THERE';
  return `${rest || 'Nobody left standing'}\n${n.out || 'NOBODY'} OUT COLD`;
}

/** Your head comes up; your eyes light; the army stopped in front of you; it goes; along the ranks as it gets to them; past
    them; it's been as far as it goes; you, stood in the middle of it; whoever else is left; and done. */
export const SJ = { lift: 0.55, eyes: 1.25, wide: 1.8, go: 2.7, row: 2.92, past: 4.4, swept: 5.2, hero: 5.35, left: 6.35, end: 7.6 };
/** How fast the world goes, so far into it: it stops; goes again, slowly, as it goes by; and holds for the last look. */
const pace = (t: number) => {
  const k = (a: number, b: number) => clamp01((t - a) / (b - a));
  if (t < SJ.go) return lerp(0.12, 0.015, k(0, 0.5));
  return t < SJ.go + 0.1 ? 0.03 : t < SJ.hero ? 0.8 : lerp(0.35, 0.05, sm(k(SJ.hero, SJ.left + 0.3)));
};
/** How long there is of it left to go from there, as the world counts it. (What it does to anybody lasts from when you can move.) */
export function toGo(t: number): number {
  let all = 0;
  for (let x = t; x < SJ.end; x += 0.05) all += pace(x) * 0.05;
  return all;
}
/** The heart you hear (it's in the sound of it: see scripts/mix-look-voice.sh). */
const BEATS = [0.8, 1.5, 2.2];

const RED = '#ff1f38';
const PALE = '#ffd9cf';
const SOOT = '#0a0508';
const DUST = '#6f5f58';
/** (For the camera's `star`: it's on nobody but you, so whoever's up against it is left out, whichever side they're on.) */
const NOBODY = 1e9;
/** How far up you your eyes are. */
const EYES = 0.69;

const BOWED: Partial<Stance> = { drop: 0.06, lean: 0.1, nod: 0.5, r: [-0.36, -0.88, 0.06], l: [0.36, -0.88, 0.06], rf: [-0.34, 0, 0], lf: [0.34, 0, 0.05] };
const RAISED: Partial<Stance> = { drop: 0.06, lean: -0.06, nod: -0.12, r: [-0.42, -0.84, 0.02], l: [0.42, -0.84, 0.02], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.08] };
const LOOSED: Partial<Stance> = { drop: 0.14, lean: -0.1, nod: -0.08, r: [-0.72, -0.58, -0.12], l: [0.72, -0.58, -0.12], rf: [-0.42, 0, -0.1], lf: [0.42, 0, 0.16] };

/** Those it's on its way to, the nearest first, how many it's got to, and how each came out. */
interface Sweep {
  who: { u: Unit; d: number }[];
  at: number;
  n: Record<Fate, number>;
  /** The strongest of those still standing; or, if there's nobody, of those on a knee. */
  best: Unit | null;
  kneels: Unit | null;
  /** The thick of them: where, how far off, and which way that is from you. */
  row: { x: number; z: number; d: number } | null;
  way: [number, number];
}
const SWEEPS = new WeakMap<Cut, Sweep>();

/** The thick of them, near enough to see you past them: where most are close about one. */
function thick(who: Sweep['who']): Sweep['row'] {
  let best: Sweep['row'] = null;
  let most = 0;
  for (const { u, d } of who) {
    if (d < 6 || d > 24) continue;
    const n = who.filter((o) => Math.hypot(o.u.x - u.x, o.u.z - u.z) < 5).length - d * 0.05;
    if (n > most) [most, best] = [n, { x: u.x, z: u.z, d }];
  }
  return best;
}

/** How far out it's got. Slower as it goes through the thick of them, so you see them go. */
function front(t: number, row: Sweep['row']): number {
  const S = SJ;
  if (!row) return REACH * clamp01((t - S.go) / (S.swept - S.go));
  const [a, b] = [Math.max(1.5, row.d - 6), row.d + 8.5];
  if (t < S.row) return a * easeOut(seg(S.go, S.row));
  if (t < S.past) return lerp(a, b, seg(S.row, S.past));
  return lerp(b, REACH, seg(S.past, S.swept));
}

/** Black lightning, `n` of it from prop `i` on, each put where `at` says (`j`: which; `q`: a new number whenever it jumps). */
function black(i: number, n: number, wide: number, thickness: number, a: number, at: (j: number, q: number) => [number, number, number, number, number, number]) {
  if (a <= 0.01) return;
  for (let j = 0; j < n; j++) {
    const q = Math.floor(st.t * 7 + j * 0.37) + j * 50;
    const [x, y, z, tx, ty, tz] = at(j, q);
    Object.assign(propTo(i + j, 'blackbolt', x, y, z, tx, ty, tz, wide, a, RED), { h: thickness, k: 1, m: j + 1, nx: Math.abs(ty - y) < 0.7 * Math.hypot(tx - x, tz - z) ? 1 : 0 });
  }
}

defineMove(
  'subjugate',
  'Subjugate',
  () => {
    const { c, p, t } = st;
    const S = SJ;
    const g = ground(c.px, c.pz);
    /** Where your feet are: well off the ground, if you did it in the middle of a jump or on the wing. */
    const feet = Math.max(g, c.py);
    const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    /** Off from where you stand: `d` along (x,z) (the way you face, unless told), `e` to the side of that, `h` up. */
    const eye = (d: number, e: number, h: number, low = 0.5, [wx, wz] = [fx, fz]) => {
      const [x, z] = [c.px + wx * d + wz * e, c.pz + wz * d - wx * e];
      return { x, y: Math.max(ground(x, z) + low, feet + h), z };
    };
    const n = Math.floor(t * 24);
    const tick = n !== Math.floor((t - st.dt) * 24);
    const s = SWEEPS.get(c);
    const gone = seg(S.left, S.end);

    slow(pace(t));
    dark(t < S.go ? 0.72 * sm(seg(0, S.eyes)) : 0.62 * (1 - sm(gone)), SOOT);
    drain(t < S.go ? sm(seg(0, S.eyes)) : 1 - sm(gone));
    pose(flow(t, [[0, BOWED], [S.lift, BOWED], [S.eyes, RAISED], [S.go - 0.06, RAISED], [S.go + 0.1, LOOSED], [S.past, LOOSED], [S.hero, RAISED]]));
    blaze(0.4 * seg(S.eyes, S.go) * (1 - gone));
    if (on(0)) act('Idle', c.dur, true);

    // --- Before. Your heart, and nothing else; grit coming up off the ground; the first of the lightning.
    for (const b of BEATS)
      if (on(b)) {
        punch(0.35);
        shake(0.3);
        shock(c.px, c.pz, 9, 0.5, 0, RED);
      }
    if (t < S.go && tick) {
      const k = seg(0, S.go);
      for (let i = 0; i < 2 + Math.floor(4 * k); i++) {
        const a = rnd(n, i) * Math.PI * 2;
        const r = 0.9 + (4 + 7 * k) * rnd(n, i + 9);
        const [x, z] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r];
        card({ tile: 'debris', x, y: ground(x, z) + feet - g + 0.05, z, size: 0.14 + 0.3 * k * rnd(n, i + 5), life: 0.9, vy: 0.8 + 3 * k * rnd(n, i + 3), spin: 4, rot: a, color: DUST });
      }
    }
    if (t < S.wide)
      black(0, 5, 0.34, 0.1, seg(S.lift - 0.25, S.eyes), (j, q) => {
        const a = c.yaw + Math.PI * (0.35 + 1.3 * rnd(q, 1)); // (behind you, and to the sides: not over your face)
        const [r, r2] = [0.5 + 0.5 * rnd(q, 2), 1.1 + 1.1 * rnd(q, 3)];
        return [c.px + Math.sin(a) * r, feet + 0.35 + 1.4 * rnd(q, 4), c.pz + Math.cos(a) * r, c.px + Math.sin(a + 0.5) * r2, feet + 0.4 + 2.4 * rnd(q, 5), c.pz + Math.cos(a + 0.5) * r2];
      });
    if (on(S.eyes)) {
      sound('clang_big', p.x, p.z, 120, 0.4);
      for (const e of [-1, 1]) {
        const [x, z] = [c.px + fx * 0.36 + fz * 0.13 * e, c.pz + fz * 0.36 - fx * 0.13 * e];
        card({ tile: 'glint', x, y: up(EYES), z, size: 0.66, grow: 1.5, life: 0.4, hot: 0.8, color: RED });
      }
      light(c.px + fx, up(EYES), c.pz + fz, 4, 6, 0.6, RED);
    }

    // (And they stay lit.)
    if (t > S.eyes && t < S.wide && tick)
      for (const e of [-1, 1]) card({ tile: 'flare', x: c.px + fx * 0.35 + fz * 0.13 * e, y: up(EYES), z: c.pz + fz * 0.35 - fx * 0.13 * e, size: 0.2 + 0.05 * rnd(n, e + 4), life: 0.14, hot: 0.75, color: RED });

    // --- The whole army, stopped in front of you: it climbing off you, the clouds drawing back.
    const build = seg(S.wide, S.go);
    if (t >= S.wide && t < S.go) {
      black(0, 14, 1.1, 0.075, 0.35 + 0.65 * build, (j, q) => {
        const a = rnd(q, 1) * Math.PI * 2;
        const [r, high] = [(3 + 5.5 * build) * (0.5 + 0.6 * rnd(q, 2)), j % 3 ? 0.25 : 3.5 + 4.5 * rnd(q, 3)];
        const [x, z] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r];
        return [c.px + Math.sin(a) * 0.5, feet + (j % 3 ? 0.2 : 1.2), c.pz + Math.cos(a) * 0.5, x, ground(x, z) + high, z];
      });
      shake(0.12 + 0.35 * build * build);
    }
    const open = seg(S.wide, S.go) * (1 - seg(S.hero, S.left));
    if (open > 0) prop(20, 'skyhole', c.px, g + 44, c.pz, 44, 0.6 * open, RED).h = open;

    // --- It goes. One look, and the weight of it out over the ground.
    if (on(S.go)) {
      const who = st.sim.units
        .filter((u) => u.team === 1 && u.state !== 'dead')
        .map((u) => ({ u, d: Math.hypot(u.x - c.px, u.z - c.pz) }))
        .filter((o) => o.d <= REACH)
        .sort((a, b) => a.d - b.d);
      const row = thick(who);
      SWEEPS.set(c, { who, at: 0, n: { out: 0, knelt: 0, stood: 0 }, best: null, kneels: null, row, way: row ? [(row.x - c.px) / row.d, (row.z - c.pz) / row.d] : [fx, fz] });
      c.total = true;
      impact(0.16);
      punch(1);
      shake(1);
      lines(0.8);
      for (let i = 0; i < 2; i++) shock(c.px, c.pz, 16 + 12 * i, 0.4 + 0.12 * i, 0.07 * i, i ? PALE : RED);
      light(c.px, g + 3, c.pz, 12, 40, 0.5, RED);
      sparks(c.px, feet + 0.6, c.pz, 40, 18, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: RED, gravity: 9, drag: 0.9 }, true);
    }
    if (s) {
      const far = front(t, s.row);
      if (t < S.swept + 0.25) {
        prop(22, 'pall', c.px, g, c.pz, Math.max(0.5, far), 1 - seg(S.swept - 0.25, S.swept + 0.25), RED);
        if (tick && far < REACH)
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + rnd(n, 3) * 6;
            const [x, z] = [c.px + Math.sin(a) * far, c.pz + Math.cos(a) * far];
            card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 0.5, z, size: 1.6 + 0.07 * far, grow: 1.8, life: 0.6, alpha: 0.55, color: DUST, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6 });
          }
        // (It comes off the front of it, the way the lens is looking.)
        const lead = Math.atan2(s.way[0], s.way[1]);
        black(0, 12, 0.8, 0.09, 1 - seg(S.swept - 0.2, S.swept), (j, q) => {
          const a = lead + (rnd(q, 1) - 0.5) * (j % 4 ? 1.5 : 5);
          const [r, r2] = [far * (0.86 + 0.1 * rnd(q, 2)), far + 1 + 3 * rnd(q, 3)];
          const b = a + (rnd(q, 5) - 0.5) * (5 / Math.max(5, far));
          const [x, z, x2, z2] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r, c.px + Math.sin(b) * r2, c.pz + Math.cos(b) * r2];
          return [x, ground(x, z) + 0.3 + 3 * rnd(q, 6), z, x2, ground(x2, z2) + 0.2 + (j % 2 ? 0 : 2.4 * rnd(q, 7)), z2];
        });
        // (And some of it's still going about among them, once it's by.)
        const mid = s.row ?? { x: c.px, z: c.pz, d: 0 };
        black(12, 8, 0.7, 0.09, seg(S.past - 0.5, S.past) * (1 - seg(S.swept, S.swept + 0.2)), (j, q) => {
          const a = rnd(q, 1) * Math.PI * 2;
          const [r, long] = [1 + 7 * rnd(q, 2), 3 + 3.5 * rnd(q, 3)];
          const [x, z, b] = [mid.x + Math.sin(a) * r, mid.z + Math.cos(a) * r, rnd(q, 4) * Math.PI * 2];
          const [x2, z2] = [x + Math.sin(b) * long, z + Math.cos(b) * long];
          return [x, ground(x, z) + 0.35, z, x2, ground(x2, z2) + 0.35 + (j % 3 ? 0 : 1.5), z2];
        });
        shake(0.2 + 0.35 * seg(S.row, S.past) * (1 - seg(S.past, S.swept)));
      }
      while (s.at < s.who.length && s.who[s.at].d <= far) {
        const { u } = s.who[s.at++];
        const fate = subdue(u);
        if (!fate) continue;
        s.n[fate]++;
        const near = s.at < 30;
        const y = u.y + 1.2 * u.def.scale;
        if (fate === 'out') {
          if (near) {
            smoke(u.x, u.y + 0.2, u.z, 1.4 * u.def.scale, 2, 0.7, s.at, DUST);
            card({ tile: 'flare', x: u.x, y: u.y + 1.6 * u.def.scale, z: u.z, size: 0.9, grow: 1.6, life: 0.22, hot: 0.4, color: RED });
          }
          if (s.at % 4 === 1) sound('hit_heavy', u.x, u.z, 60, 0.4);
        } else if (fate === 'knelt') {
          if (!s.kneels || u.maxHp > s.kneels.maxHp) s.kneels = u;
          shock(u.x, u.z, 4 * u.def.scale, 0.45, 0, RED);
          if (near) smoke(u.x, u.y + 0.2, u.z, 1.6 * u.def.scale, 3, 0.8, s.at, DUST);
          sound('slam', u.x, u.z, 60, 0.6);
        } else {
          // (It breaks on them, and goes by on either side.)
          if (!s.best || u.maxHp > s.best.maxHp) s.best = u;
          card({ tile: 'flare', x: u.x, y, z: u.z, size: 3.4 * u.def.scale, grow: 1.5, life: 0.35, hot: 0.8, color: PALE });
          sparks(u.x, y, u.z, 18, 9, { life: 0.7, size: 0.24, color: PALE, fadeTo: RED, gravity: 8, drag: 1 });
          sound('clang_big', u.x, u.z, 80, 0.8);
        }
      }
      if (on(S.swept + 0.05)) c.note = tally(s.n);
    }
    // --- After: the last of it, going out of you into the ground.
    if (t >= S.hero)
      black(0, 5, 0.4, 0.09, 1 - seg(S.hero + 0.5, S.left + 0.4), (j, q) => {
        const a = rnd(q, 1) * Math.PI * 2;
        const r = 1.2 + 1.8 * rnd(q, 2);
        const [x, z] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r];
        return [c.px + Math.sin(a) * 0.45, feet + 0.4 + 1.2 * rnd(q, 3), c.pz + Math.cos(a) * 0.45, x, ground(x, z) + 0.2, z];
      });

    // --- The lens. Up at your hat as it lifts; right in on your eyes; behind you, and all of them in front.
    const best = s?.best ?? s?.kneels;
    if (t < S.eyes) {
      aside();
      const k = sm(seg(0, S.eyes));
      const e = eye(lerp(3.4, 2.5, k), lerp(1, 0.5, k), lerp(0.4, 0.75, k), 0.3);
      camAt(e.x, e.y, e.z, c.px, up(lerp(0.55, 0.66, k)), c.pz, 0, lerp(0.07, 0.02, k));
      key(3, '#ffe9e0', 9);
    } else if (t < S.wide) {
      aside();
      const k = seg(S.eyes, S.wide);
      const e = eye(lerp(1.62, 1.4, k), 0.12, 1.35, 0.35);
      camAt(e.x, e.y, e.z, c.px, up(EYES), c.pz, -8, -0.03);
      key(2.6, '#ffd8d0', 8);
    } else if (t < S.go) {
      c.star = NOBODY;
      const k = sm(build);
      const e = eye(lerp(-4.6, -3.7, k), lerp(1.5, 1.1, k), lerp(0.75, 0.95, k), 0.4);
      const o = eye(6, 0, 1.9);
      camAt(e.x, e.y, e.z, o.x, lerp(feet, o.y, 0.9), o.z, lerp(10, 4, k), 0.03);
    } else if (!s?.row && t < S.hero) {
      const k = easeOut(seg(S.go, S.swept));
      const e = eye(lerp(-3.2, -11.5, k), lerp(0.8, 3, k), lerp(1.7, 11, k), 1.2);
      const o = eye(lerp(4, 9, k), 0, 0);
      camAt(e.x, e.y, e.z, o.x, lerp(feet + 1.4, g, k), o.z, lerp(14, 4, k));
    } else if (s?.row && t < S.past) {
      // From in behind them, looking back at you: it comes for them, row by row, and then for the lens.
      showAll();
      const k = seg(S.go, S.past);
      const [ux, uz] = s.way;
      const d = s.row.d + lerp(6, 7.4, k);
      const [x, z] = [c.px + ux * d + uz * 1.6, c.pz + uz * d - ux * 1.6];
      const y = Math.max(ground(x, z), s.row.d > 0 ? ground(s.row.x, s.row.z) : g) + lerp(4.1, 3.3, k);
      // (Aimed at a spot a step ahead on the way to you, so nobody's cleared out of the picture as being in the way.)
      const [tx, ty, tz] = [c.px - x, up(0.5) - y, c.pz - z];
      const far = Math.hypot(tx, ty, tz) || 1;
      camAt(x, y, z, x + (tx / far) * 1.5, y + (ty / far) * 1.5 + 0.02, z + (tz / far) * 1.5, lerp(-14, -2, k), lerp(0.05, -0.02, k));
    } else if (s && t < S.hero) {
      const k = easeOut(seg(S.past, S.hero));
      const e = eye(s.row!.d * 0.5 - lerp(6, 8, k), lerp(5.5, 4.5, k), lerp(7.5, 10.5, k), 1.2, s.way);
      const o = eye(s.row!.d * 0.75, 0, 0, 0, s.way);
      camAt(e.x, e.y, e.z, o.x, o.y - feet + g, o.z, 4, 0.04);
    } else if (t < S.left || !best) {
      // Down among them, looking up at the only one who's not.
      c.star = NOBODY;
      const k = sm(seg(S.hero, best ? S.left : S.end));
      const e = eye(lerp(5, 4.1, k), lerp(-1.9, -1.4, k), 0.35, 0.3, s?.way);
      camAt(e.x, e.y, e.z, c.px, up(0.62), c.pz, 0, lerp(-0.05, -0.01, k));
      key(3, '#ffe9e0', 10);
    } else {
      // (And then at the other one, from down there; and nobody of yours in the way.)
      c.star = best.uid;
      const k = sm(seg(S.left, S.end));
      const w = Math.max(1, best.def.scale);
      const d = Math.hypot(c.px - best.x, c.pz - best.z) || 1;
      const [ux, uz] = [(c.px - best.x) / d, (c.pz - best.z) / d];
      const off = lerp(3.8, 3, k) + 1.6 * w;
      const side = lerp(1.5, 1, k) * w;
      const [x, z] = [best.x + ux * off + uz * side, best.z + uz * off - ux * side];
      camAt(x, Math.max(ground(x, z) + 0.5, best.y + 0.75 * w), z, best.x, best.y + (s!.best ? 1.25 : 0.85) * w, best.z, 0, -0.04);
      key(1.4, '#ffe9e0', 8 * w);
    }
  },
  SJ.end,
  REACH,
  REACH,
  0,
  true,
);
setBlast('subjugate', 0);
