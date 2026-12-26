/* Subjugate: the King's own trick, off the upper steps of his Stair. You look at them, and that's all you do. Whoever's a
   great deal weaker than you goes out like a candle; whoever's nearer to you is put on one knee; and whoever's a match for
   you is still standing there when it's over.

   It does no harm, so nothing about it is worked out in damage. How strong somebody is, is how much of your power it'd take
   to put them down (their whole health, over your power: being hurt already makes no odds). This has who that comes to
   what, and what it looks like; sim.ts (`subdue`) does it to them. */
import { act, aside, blaze, camAt, card, clamp01, type Cut, dark, drain, easeOut, ground, impact, key, lerp, light, lines, on, pose, punch, rnd, seg, shake, slow, sm, sound, sparks, st, subdue, up } from './cutaway';
import { defineMove, setBlast, shock } from './moves';
import type { Unit } from './sim';
import { ringOut, smoke } from './spells';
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

/** Your head comes up; your eyes light; it goes; it's been as far as it goes; the look at whoever's left; and done. */
export const SJ = { lift: 0.75, eyes: 1.25, go: 1.95, swept: 3.25, left: 3.4, end: 5.1 };
const FAST = REACH / (SJ.swept - SJ.go);

const GOLD = '#ffc23c';
const PALE = '#fff0c4';
const SOOT = '#120a06';
const DUST = '#8a7458';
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
}
const SWEEPS = new WeakMap<Cut, Sweep>();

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
    /** Off from where you stand: `d` the way you face, `e` to the side, `h` up. */
    const eye = (d: number, e: number, h: number, low = 0.5) => {
      const [x, z] = [c.px + fx * d + fz * e, c.pz + fz * d - fx * e];
      return { x, y: Math.max(ground(x, z) + low, feet + h), z };
    };
    const n = Math.floor(t * 24);
    const tick = n !== Math.floor((t - st.dt) * 24);
    const gone = seg(S.swept, S.end);
    // Everything stops for it; and goes again, slowly, as it goes by.
    // (And holds again for the last look, once they've all come down.)
    slow(t < S.go ? lerp(0.12, 0.02, seg(0, 0.4)) : t < S.go + 0.12 ? 0.05 : lerp(0.8, 0.06, sm(seg(S.left + 0.2, S.left + 0.6))));
    dark(t < S.go ? 0.66 * sm(seg(0, S.eyes)) : 0.5 * (1 - sm(gone)), SOOT);
    drain(t < S.go ? 0.85 * sm(seg(0, S.eyes)) : 0.6 * (1 - sm(gone)));
    pose(flow(t, [[0, BOWED], [S.lift, BOWED], [S.eyes, RAISED], [S.go - 0.06, RAISED], [S.go + 0.1, LOOSED], [S.left, LOOSED], [S.end, RAISED]]));
    blaze(0.6 * seg(S.eyes, S.go) * (1 - gone));

    if (on(0)) act('Idle', c.dur, true);
    // --- Before: grit coming up off the ground round you, faster and faster.
    if (t < S.go && tick) {
      const k = seg(0, S.go);
      for (let i = 0; i < 2 + Math.floor(3 * k); i++) {
        const a = rnd(n, i) * Math.PI * 2;
        const r = 0.9 + 4.6 * rnd(n, i + 9);
        const [x, z] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r];
        card({ tile: 'debris', x, y: ground(x, z) + feet - g + 0.05, z, size: 0.12 + 0.2 * rnd(n, i + 5), life: 0.7, vy: 0.8 + 3.4 * k * rnd(n, i + 3), spin: 4, rot: a, color: DUST });
      }
      shake(0.1 + 0.22 * k * k);
    }
    if (on(S.eyes)) {
      sound('clang_big', p.x, p.z, 120, 0.4);
      for (const e of [-1, 1]) {
        const [x, z] = [c.px + fx * 0.36 + fz * 0.13 * e, c.pz + fz * 0.36 - fx * 0.13 * e];
        card({ tile: 'glint', x, y: up(EYES), z, size: 0.62, grow: 1.5, life: 0.4, hot: 1, color: PALE });
      }
      light(c.px + fx, up(EYES), c.pz + fz, 3, 6, 0.5, GOLD);
    }

    // --- It goes. One look, and a wave of it out over the ground.
    if (on(S.go)) {
      const who = st.sim.units
        .filter((u) => u.team === 1 && u.state !== 'dead')
        .map((u) => ({ u, d: Math.hypot(u.x - c.px, u.z - c.pz) }))
        .filter((o) => o.d <= REACH)
        .sort((a, b) => a.d - b.d);
      SWEEPS.set(c, { who, at: 0, n: { out: 0, knelt: 0, stood: 0 }, best: null, kneels: null });
      c.total = true;
      impact(0.14);
      punch(1);
      shake(1);
      lines(1);
      ringOut(c.px, c.pz, 2, REACH * 2, S.swept - S.go, { color: GOLD });
      for (let i = 0; i < 3; i++) shock(c.px, c.pz, 18 + 16 * i, 0.55 + 0.15 * i, 0.09 * i, i % 2 ? GOLD : PALE);
      light(c.px, g + 3, c.pz, 16, 46, 0.5, GOLD);
      sparks(c.px, feet + 0.6, c.pz, 40, 18, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: GOLD, gravity: 9, drag: 0.9 }, true);
    }
    const s = SWEEPS.get(c);
    if (s) {
      const far = (t - S.go) * FAST;
      if (far < REACH) {
        // (Its front: the line of light is laid down as it goes; this is the dark coming along behind that.)
        if (tick)
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + rnd(n, 3) * 6;
            const [x, z] = [c.px + Math.sin(a) * far, c.pz + Math.cos(a) * far];
            card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 0.7, z, size: 2.6 + 0.1 * far, grow: 1.8, life: 0.6, alpha: 0.8, color: SOOT, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9 });
          }
        shake(0.35 * (1 - far / REACH));
      }
      while (s.at < s.who.length && s.who[s.at].d <= far) {
        const { u } = s.who[s.at++];
        const fate = subdue(u);
        if (!fate) continue;
        s.n[fate]++;
        const near = s.at < 26;
        const y = u.y + 1.2 * u.def.scale;
        if (fate === 'out') {
          if (near) smoke(u.x, u.y + 0.2, u.z, 1.5 * u.def.scale, 2, 0.7, s.at, DUST);
          if (s.at % 5 === 1) sound('hit_heavy', u.x, u.z, 60, 0.4);
        } else if (fate === 'knelt') {
          if (!s.kneels || u.maxHp > s.kneels.maxHp) s.kneels = u;
          shock(u.x, u.z, 4 * u.def.scale, 0.45, 0, GOLD);
          if (near) smoke(u.x, u.y + 0.2, u.z, 1.6 * u.def.scale, 3, 0.8, s.at, DUST);
          sound('slam', u.x, u.z, 60, 0.6);
        } else {
          // (It breaks on them, and goes by on either side.)
          if (!s.best || u.maxHp > s.best.maxHp) s.best = u;
          card({ tile: 'flare', x: u.x, y, z: u.z, size: 3.4 * u.def.scale, grow: 1.5, life: 0.35, hot: 0.8, color: PALE });
          sparks(u.x, y, u.z, 18, 9, { life: 0.7, size: 0.24, color: PALE, fadeTo: GOLD, gravity: 8, drag: 1 });
          sound('clang_big', u.x, u.z, 80, 0.8);
        }
      }
      if (on(S.swept + 0.05)) c.note = tally(s.n);
    }

    // --- The lens: up at your face as it lifts; high behind you to see it go; and then whoever's still on their feet.
    const best = s?.best ?? s?.kneels;
    if (t < S.go) {
      aside();
      const k = sm(seg(0, S.go));
      const e = eye(lerp(3.3, 1.75, k), lerp(0.9, 0.25, k), lerp(0.55, 1.1, k), 0.35);
      camAt(e.x, e.y, e.z, c.px, up(lerp(0.6, 0.7, k)), c.pz, 0, lerp(0.05, 0, k));
      key(3.2, '#ffe9c0', 9);
    } else if (t < S.left || !best) {
      const k = easeOut(clamp01((t - S.go) / 1.25));
      const e = eye(lerp(-3.2, -11.5, k) - 1.2 * gone, lerp(0.8, 3, k), lerp(1.7, 11, k), 1.2);
      const [x, z] = [c.px + fx * lerp(4, 9, k), c.pz + fz * lerp(4, 9, k)];
      camAt(e.x, e.y, e.z, x, lerp(feet + 1.4, g, k), z, lerp(14, 4, k));
    } else {
      // (From down among the ones who aren't; and nobody of yours in the way.)
      c.star = best.uid;
      const k = sm(seg(S.left, S.end));
      const w = Math.max(1, best.def.scale);
      const d = Math.hypot(c.px - best.x, c.pz - best.z) || 1;
      const [ux, uz] = [(c.px - best.x) / d, (c.pz - best.z) / d];
      const off = lerp(5.4, 4.5, k) * w;
      const side = lerp(1.5, 1, k) * w;
      const [x, z] = [best.x + ux * off + uz * side, best.z + uz * off - ux * side];
      camAt(x, Math.max(ground(x, z) + 0.5, best.y + 0.75 * w), z, best.x, best.y + (s!.best ? 1.25 : 0.85) * w, best.z, 0, -0.04);
      key(1.4, '#ffe9c0', 8 * w);
    }
  },
  SJ.end,
  REACH,
  REACH,
  0,
  true,
);
setBlast('subjugate', 0);
