/* How whoever's in the last push of it stands (see `clash` in sunder.ts and king.ts): everything they have drawn back, driven
   out at the other, and then held there against what's coming the other way. What it comes out of is what's in their hands,
   if it's a thing that can be pointed; or their two hands, if it isn't. */
import type { WeaponKind } from '../engine/types';
import { between, blank, REST, type Stance, toward } from './stance';

export interface Spot {
  x: number;
  y: number;
  z: number;
}
/** What it's all let go with: a long thing in both hands, a blade in both, a wand in one, or nothing but the hands. */
export type Hold = 'pole' | 'blade' | 'wand' | 'palms';
/** One of them at it. (`at`: where it leaves them, as they were last drawn.) */
export interface Pour {
  /** The push: how it stands (0 at you, 1 at them), how long it's gone on, how lately you've pushed (1, dying away), and whether it's settled. */
  c: { k: number; t: number; press?: number; won?: boolean | null };
  /** On the far side of it: what's good for you isn't for them. */
  foe?: boolean;
  at?: Spot;
}

/** Drawn back until here, and driven out by here. */
export const DRAWN = 0.52;
export const DRIVEN = 0.66;
/** (His hands set off a little before: they go round him to get there, not through him, and it's a long way.) */
const OFF = DRAWN - 0.06;

const POLES = new Set<WeaponKind>(['staff', 'spear', 'scythe', 'hammer', 'axe']);
export const holdOf = (weapon: WeaponKind, id?: string): Hold => (id === 'wand' ? 'wand' : weapon === 'sword' ? 'blade' : POLES.has(weapon) ? 'pole' : 'palms');
/** What can't be pointed at anybody, and is only in the way: it's put away for this. */
const KEPT = new Set<WeaponKind>(['grimoire', 'gauntlets', 'chains']);
export const emptyHanded = (weapon: WeaponKind, id?: string) => holdOf(weapon, id) === 'palms' && !KEPT.has(weapon);

const of = (p: Partial<Stance>): Stance => ({ ...REST, ...p });
/** Feet: side-on, the left one forward, the right dug in behind. */
const DUG: Partial<Stance> = { lf: [0.26, 0, 0.42], rf: [-0.34, 0, -0.5] };
const SET: Record<Hold, { drawn: Stance; out: Stance; ahead: Stance; behind: Stance }> = {
  pole: {
    drawn: of({ ...DUG, drop: 0.34, lean: -0.08, twist: -0.55, look: 0.45, r: [-0.42, -0.42, -0.42], rt: [0.1, 0.22, 1], both: 1, grip: 0.62 }),
    out: of({ ...DUG, drop: 0.3, lean: 0.24, twist: -0.18, look: 0.14, nod: -0.14, r: [-0.02, -0.34, 0.5], rt: [0, 0.05, 1], both: 1, grip: 0.62 }),
    ahead: of({ ...DUG, drop: 0.36, lean: 0.42, twist: -0.05, look: 0.05, nod: -0.3, r: [0.04, -0.2, 0.72], rt: [0, 0.03, 1], both: 1, grip: 0.6, lf: [0.26, 0, 0.62] }),
    behind: of({ ...DUG, drop: 0.5, lean: -0.16, twist: -0.36, look: 0.3, nod: 0.12, r: [-0.2, -0.36, 0.16], rt: [0.04, 0.14, 1], both: 1, grip: 0.6, rf: [-0.36, 0, -0.66] }),
  },
  blade: {
    drawn: of({ ...DUG, drop: 0.34, lean: -0.05, twist: -0.6, look: 0.5, r: [-0.44, -0.2, -0.4], rt: [0.12, 0.15, 1], edge: 1, both: 1, grip: -0.14 }),
    out: of({ ...DUG, drop: 0.3, lean: 0.24, twist: -0.1, look: 0.08, nod: -0.14, r: [0.2, -0.16, 0.78], rt: [0, 0.04, 1], edge: 1, both: 1, grip: -0.14 }),
    ahead: of({ ...DUG, drop: 0.36, lean: 0.42, twist: 0, nod: -0.3, r: [0.26, -0.08, 0.92], rt: [0, 0.03, 1], edge: 1, both: 1, grip: -0.14, lf: [0.26, 0, 0.62] }),
    behind: of({ ...DUG, drop: 0.5, lean: -0.16, twist: -0.24, look: 0.2, nod: 0.12, r: [0.12, -0.2, 0.44], rt: [0.02, 0.16, 1], edge: 1, both: 1, grip: -0.14, rf: [-0.36, 0, -0.66] }),
  },
  wand: {
    drawn: of({ ...DUG, drop: 0.34, lean: -0.06, twist: -0.6, look: 0.5, r: [-0.4, 0.05, -0.55], rt: [0.1, 0.35, 0.9], l: [0.05, -0.15, 0.75], lp: 1 }),
    out: of({ ...DUG, drop: 0.3, lean: 0.24, twist: 0.12, look: -0.1, nod: -0.14, r: [0.12, 0, 0.98], rt: [0, 0.04, 1], l: [-0.3, -0.42, 0.6] }),
    ahead: of({ ...DUG, drop: 0.36, lean: 0.42, twist: 0.2, look: -0.18, nod: -0.3, r: [0.14, 0.06, 1], rt: [0, 0.03, 1], l: [-0.32, -0.3, 0.72], lf: [0.26, 0, 0.62] }),
    behind: of({ ...DUG, drop: 0.5, lean: -0.16, twist: -0.04, nod: 0.12, r: [0.14, -0.04, 0.6], rt: [0, 0.14, 1], l: [-0.34, -0.34, 0.4], rf: [-0.36, 0, -0.66] }),
  },
  palms: {
    drawn: of({ ...DUG, drop: 0.4, lean: 0.06, twist: -0.75, look: 0.65, r: [-0.3, -0.5, -0.34], l: [-0.86, -0.42, 0.02], rp: 0.4, lp: 0.4 }),
    out: of({ ...DUG, drop: 0.3, lean: 0.24, nod: -0.14, r: [0.2, -0.02, 0.94], l: [-0.2, -0.02, 0.94], rp: 1, lp: 1 }),
    ahead: of({ ...DUG, drop: 0.36, lean: 0.42, nod: -0.3, r: [0.2, 0.06, 0.99], l: [-0.2, 0.06, 0.99], rp: 1, lp: 1, lf: [0.26, 0, 0.62] }),
    behind: of({ ...DUG, drop: 0.5, lean: -0.16, nod: 0.12, r: [0.24, -0.06, 0.56], l: [-0.24, -0.06, 0.56], rp: 1, lp: 1, rf: [-0.36, 0, -0.66] }),
  },
};
const CLIP: Stance = { ...REST, drop: 0, walk: 1, rs: 1, ls: 1 };
const ease = (k: number) => {
  const q = Math.min(1, Math.max(0, k));
  return q * q * (3 - 2 * q);
};

/** How they have themselves, just now. (`clock`: for the shake in it. `seed`: nobody shakes with anybody else.) */
export function pouring(hold: Hold, p: Pour, clock: number, seed = 0, out: Stance = blank()): Stance {
  const { c } = p;
  const s = SET[hold];
  if (c.t < OFF) return Object.assign(out, between(CLIP, s.drawn, ease(c.t / (DRAWN - 0.12))));
  const press = p.foe ? 0 : (c.press ?? 0);
  // (How it's going for them, as far as it shows: it's in the shoulders and the knees before it's over.)
  const going = Math.min(1, Math.max(-1, ((p.foe ? 0.5 - c.k : c.k - 0.5) / 0.38) * ease((c.t - 1) / 0.5) + 0.45 * press));
  const held = going >= 0 ? between(s.out, s.ahead, going) : between(s.out, s.behind, -going);
  // (Driven out past where it's held, and settling back.)
  const drive = (c.t - OFF) / (DRIVEN - OFF);
  const over = Math.max(0, 1 - Math.abs(c.t - DRIVEN - 0.05) / 0.2);
  toward(out, s.drawn, held, drive >= 1 ? 1 : Math.max(0, drive) ** 1.5);
  const shake = (0.012 + 0.02 * Math.max(0, -going)) * Math.min(1, drive);
  const w = clock * 47 + seed * 2.1;
  const [jx, jy, jz] = [Math.sin(w) * shake, Math.sin(w * 1.31 + 1) * shake, 0.07 * press + 0.05 * over];
  for (const h of [out.r, out.l]) {
    h[0] += jx;
    h[1] += jy;
    h[2] += jz;
  }
  out.lean += 0.07 * press + 0.1 * over + 0.02 * Math.sin(w * 0.37);
  out.drop += 0.05 * press + 0.012 * Math.sin(w * 0.23);
  return out;
}

/** ...and letting go of it, once it's over: `k` still in it (1..0). */
export const lettingGo = (last: Stance, k: number, out: Stance) => toward(out, CLIP, last, ease(k));

/** Which way to have the two of you stand, `far` either side of `at`: as near as can be to `a` (from you to them), but not
    with either of you down a hole, nor with a heap of earth between you. (By then the field's full of both.) */
export function levelest(heightAt: (x: number, z: number) => number, at: { x: number; z: number }, a: number, far: number): number {
  let [best, least] = [a, Infinity];
  for (let i = 0; i <= 16; i++) {
    const turn = Math.ceil(i / 2) * 0.17 * (i % 2 ? 1 : -1);
    const h = (k: number) => heightAt(at.x + Math.sin(a + turn) * far * k, at.z + Math.cos(a + turn) * far * k);
    const [you, them] = [h(-1), h(1)];
    let over = 0;
    for (let k = -0.8; k < 0.9; k += 0.2) over = Math.max(over, h(k) - lerp(you, them, (k + 1) / 2));
    const cost = over + 0.5 * Math.abs(them - you) + 0.12 * Math.abs(turn);
    if (cost < least - 1e-6) [best, least] = [a + turn, cost];
  }
  return best;
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
