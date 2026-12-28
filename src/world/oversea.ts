/* Where Tidewyrm has everything when another spell comes in on it (thunderdeep.ts, wyrmglass.ts; see duets.ts): the sea in over
   the field, the night over that, and the wyrm wound round a ball of water with everybody in it. (tidewyrm.ts has how it got
   there.) */
import type { CutVictim } from './cutaway';
import { easeIn, easeOut, ground, lerp, prop, rnd, seg, st } from './cutaway';
import { stage } from './moves8';
import { HIGH, longOf, MARK, SNOUT } from './wyrmway';

export const WATER = '#2fa8ff';
export const FOAM = '#e8fbff';
const TIDE = 5;

export function overSea() {
  const s = stage();
  const { c, t, PX, PZ, from, sx, cz } = s;
  const MID = Math.max(12, -from) + from;
  const [fx, fz] = [PX(MID), PZ(MID)];
  // (Before anything's dug out of it.)
  c.mem[1] ??= ground(fx, fz);
  c.mem[2] ??= ground(c.px, c.pz);
  const [gF, gC] = [c.mem[1], c.mem[2]];
  const L = Math.max(gF, gC) + TIDE;
  const ballY = L + HIGH + 0.35 * Math.sin(t * 1.7);
  const S1 = MARK();
  const nose = SNOUT * 2.2;
  return {
    ...s, MID, fx, fz, gF, gC, L, ballY,
    /** The night over it, the moon the way they're looking. */
    night(a = 1, dawn = 0) {
      const p = prop(0, 'nightsky', fx, L, fz, 1, a, WATER);
      [p.nx, p.nz, p.h] = [sx, cz, dawn];
    },
    /** The sea itself; `kind`, and how far whatever's in it has got; sunk in the middle; a wave on it so far out, so tall. */
    sea(kind: 'sea' | 'voltsea' | 'icesea', level: number, far = 0, bright = 0, sunk = 0, ring = 0, tall = 0, a = 1) {
      const p = prop(1, kind, fx, level, fz, 330, a, WATER);
      [p.nx, p.nz, p.tx, p.tz, p.h, p.k, p.m, p.ny, p.ty] = [sx, cz, fx, fz, sunk, ring, tall, far, bright];
      return p;
    },
    /** Round what it's caught, from `a`; over the top at `turn`, down through the middle at `take`, and in at `slam`. */
    wyrm(turn: number, take: number, slam: number) {
      const at = t < turn ? lerp(lerp(S1.coil + 4, S1.coiled, 0.72), S1.coiled, seg(0, turn)) : t < take ? lerp(S1.coiled, S1.prey - nose, 0.35 * seg(turn, take) + 0.65 * easeIn(seg(turn, take))) : lerp(S1.prey - nose, S1.dive - nose + 4, seg(take, slam)) + 88 * Math.max(0, t - slam);
      const p = prop(2, 'wyrm', fx, L, fz, 2.2, 1, WATER);
      [p.nx, p.nz, p.h, p.tx, p.m, p.k, p.ty, p.tz] = [sx, cz, at, longOf(0), 0, 0, 0.25, 0];
      return { p, at };
    },
    /** Where each of them hangs in the ball (stopped, once `still`). */
    hung(v: CutVictim, i: number, still = 99) {
      const w = Math.min(t, still);
      const a = i * 2.4 + 1.2 * w;
      const r = 1.1 + 1.7 * rnd(i, 4);
      return { x: fx + Math.cos(a) * r, y: L + HIGH + 0.35 * Math.sin(w * 1.7) - 0.9 * v.u.def.scale + 2 * (rnd(i, 9) - 0.5) * 1.8, z: fz + Math.sin(a) * r };
    },
    ball(slot: number, a = 0.95) {
      return prop(slot, 'waterball', fx, ballY, fz, 4.6, a, WATER);
    },
    /** Water thrown up in a wall. */
    surge(slot: number, r: number, tall: number, out: number, torn: number, a: number, turn = 0, y = L - 1.5) {
      if (a <= 0.01) return;
      const p = prop(slot, 'surge', fx, y, fz, r, a, FOAM);
      [p.h, p.k, p.m, p.nx] = [tall, out, torn, turn];
    },
    /** A wall of it thrown up at `at`, and gone `long` after. */
    burst(slot: number, at: number, long: number, tall: number, wide: number) {
      if (t < at || t > at + long) return;
      const k = seg(at, at + long);
      this.surge(slot, 2.5 + wide * 0.4 * easeOut(k), tall * easeOut(Math.min(1, k * 3.4)) * (1 - easeIn(seg(at + long * 0.35, at + long))), 3 + wide * k, 0.55 + 0.45 * k, 1 - easeIn(seg(at + long * 0.5, at + long)), 0.3);
    },
    /** Their feet on the water. */
    afloat: (level: number) => Math.max(0, level - ground(st.p.x, st.p.z) + 0.15 * Math.sin(t * 1.9) - 0.05),
  };
}
