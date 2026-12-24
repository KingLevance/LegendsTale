/* Cuts with a sword, as somebody who knew how would make them. The clips swing the arm and the sword goes along with it,
   flat of the blade first, like somebody after a wasp. In these the blow starts at the feet: the hips turn into it, the
   trunk after them, the hand after that, and the blade trails the hand till the last moment and then comes round past it.
   It goes right through whatever's there and out behind the other shoulder, which is where the next one starts from.
   (Laid over whatever the legs are doing, by the poser: see characters.ts.) */
import { REST, type Stance } from './stance';

export type CutName = 'sword0' | 'sword1' | 'sword2' | 'charge.sword' | 'heavy.sword' | 'air.sword' | 'dash.sword';
export interface Cut {
  /** Each place the body goes through, and when; the blow lands at `hit`. */
  line: [at: number, pose: Partial<Stance>][];
  hit: number;
  /** When it begins to let go, and how long that takes. (None: it's held till something else happens.) */
  off?: number;
  /** Turned right round as it goes: from when, and till when. */
  round?: [number, number];
}

// (x: to the left; y: up; z: ahead. The hands in arm's lengths from their shoulders; `rt`, the way the blade points.)
const HIGH: Partial<Stance> = { drop: 0.1, hip: -0.25, twist: -0.75, lean: -0.1, tip: 0.1, look: 0.85, r: [-0.62, 0.42, -0.2], rt: [-0.15, 0.62, -0.78], edge: 1, l: [0.1, -0.05, 0.72], rf: [-0.34, 0, -0.34], lf: [0.3, 0, 0.3] };
const DOWN1: Partial<Stance> = { drop: 0.2, hip: 0.08, twist: 0.05, lean: 0.2, look: 0, r: [-0.16, 0.16, 0.94], rt: [-0.62, 0.62, 0.48], edge: 1, l: [0.42, -0.3, 0.4], rf: [-0.3, 0, 0.1], lf: [0.32, 0, -0.1] };
const DOWN2: Partial<Stance> = { drop: 0.28, hip: 0.3, twist: 0.6, lean: 0.36, look: -0.6, r: [0.34, -0.34, 0.78], rt: [0.5, -0.45, 0.74], edge: 1, l: [0.55, -0.35, -0.2], rf: [-0.26, 0, 0.42], lf: [0.36, 0, -0.34] };
const DOWN3: Partial<Stance> = { drop: 0.28, hip: 0.32, twist: 0.92, lean: 0.34, look: -0.85, r: [0.6, -0.42, 0.36], rt: [0.86, -0.34, -0.38], edge: 1, l: [0.5, -0.4, -0.45], rf: [-0.26, 0, 0.42], lf: [0.36, 0, -0.34] };
const DOWN4: Partial<Stance> = { drop: 0.22, hip: 0.3, twist: 0.95, lean: 0.24, look: -0.85, r: [0.62, -0.3, 0.26], rt: [0.5, -0.1, -0.86], edge: 1, l: [0.5, -0.45, -0.4], rf: [-0.26, 0, 0.4], lf: [0.36, 0, -0.32] };
const BACK1: Partial<Stance> = { drop: 0.22, hip: 0.05, twist: 0.15, lean: 0.12, look: -0.1, r: [0.02, -0.02, 0.96], rt: [0.8, 0, 0.6], edge: 1, l: [0.45, -0.45, 0.3], rf: [-0.34, 0, 0.1], lf: [0.32, 0, 0.1] };
const BACK2: Partial<Stance> = { drop: 0.24, hip: -0.2, twist: -0.45, lean: 0.1, look: 0.5, r: [-0.66, 0.12, 0.7], rt: [-0.5, 0.12, 0.86], edge: 1, l: [0.3, -0.4, 0.55], rf: [-0.36, 0, -0.3], lf: [0.3, 0, 0.4] };
const BACK3: Partial<Stance> = { drop: 0.2, hip: -0.3, twist: -0.85, lean: 0, look: 0.9, r: [-0.86, 0.3, 0.02], rt: [-0.86, 0.32, -0.4], edge: 1, l: [0.16, -0.3, 0.7], rf: [-0.36, 0, -0.34], lf: [0.3, 0, 0.4] };
const BACK4: Partial<Stance> = { drop: 0.16, hip: -0.28, twist: -0.88, lean: -0.05, look: 0.92, r: [-0.72, 0.4, -0.18], rt: [-0.32, 0.55, -0.78], edge: 1, l: [0.14, -0.2, 0.72], rf: [-0.36, 0, -0.32], lf: [0.3, 0, 0.36] };
// (Round with it, the blade held right out, a little behind the hand all the way; and brought down at the end of it.)
const SPUN0: Partial<Stance> = { drop: 0.3, hip: -0.2, twist: -0.7, lean: 0.1, look: 0.7, r: [-0.88, 0.02, -0.2], rt: [-0.75, 0.05, -0.65], edge: 1, l: [0.55, -0.25, 0.35], rf: [-0.36, 0, -0.1], lf: [0.36, 0, 0.12] };
const SPUN1: Partial<Stance> = { drop: 0.36, hip: 0, twist: -0.2, lean: 0.2, look: 0.3, r: [-0.95, -0.02, 0.2], rt: [-0.97, -0.02, 0.05], edge: 1, l: [0.8, -0.1, -0.2], rf: [-0.38, 0, 0], lf: [0.38, 0, 0] };
const SPUN2: Partial<Stance> = { drop: 0.42, hip: 0.3, twist: 0.6, lean: 0.4, look: -0.6, r: [0.3, -0.36, 0.76], rt: [0.5, -0.28, 0.8], edge: 1, l: [0.66, -0.2, -0.45], rf: [-0.3, 0, 0.5], lf: [0.4, 0, -0.42] };
const SPUN3: Partial<Stance> = { ...DOWN4, drop: 0.4, lean: 0.36 };
/** Coiled right round, the blade out behind; and let go. */
const COILED: Partial<Stance> = { drop: 0.42, hip: -0.45, twist: -1, lean: 0.22, look: 1.25, nod: -0.1, r: [-0.7, -0.16, -0.42], rt: [-0.12, 0.12, -0.98], edge: 1, l: [-0.05, -0.1, 0.78], rf: [-0.4, 0, -0.5], lf: [0.34, 0, 0.44] };
const LOOSED1: Partial<Stance> = { drop: 0.42, hip: 0, twist: -0.15, lean: 0.26, look: 0.2, r: [-0.5, -0.05, 0.82], rt: [-0.9, 0.06, 0.4], edge: 1, l: [0.5, -0.3, 0.3], rf: [-0.36, 0, -0.2], lf: [0.36, 0, 0.44] };
const LOOSED2: Partial<Stance> = { drop: 0.46, hip: 0.35, twist: 0.65, lean: 0.34, look: -0.7, r: [0.4, -0.1, 0.8], rt: [0.66, 0, 0.75], edge: 1, l: [0.75, -0.2, -0.3], rf: [-0.36, 0, -0.5], lf: [0.36, 0, 0.46] };
const LOOSED3: Partial<Stance> = { drop: 0.42, hip: 0.4, twist: 1.02, lean: 0.3, look: -1, r: [0.66, -0.06, 0.3], rt: [0.6, 0.1, -0.8], edge: 1, l: [0.6, -0.3, -0.5], rf: [-0.36, 0, -0.52], lf: [0.36, 0, 0.46] };
/** Over the head and down, both hands. */
const RAISED: Partial<Stance> = { drop: 0.05, lean: -0.3, nod: 0.25, r: [-0.05, 0.86, -0.1], rt: [0, 0.45, -0.9], edge: 1, l: [-0.02, 0.8, 0.02], rf: [-0.3, -0.6, -0.3], lf: [0.26, -0.45, 0.2], hang: 1 };
const OVER: Partial<Stance> = { drop: 0.25, lean: 0.1, nod: 0.1, r: [0.04, 0.7, 0.55], rt: [0, 0.93, 0.36], edge: 1, l: [-0.08, 0.62, 0.52], rf: [-0.34, -0.2, 0.05], lf: [0.3, -0.2, -0.1], hang: 0.5 };
const FELLED: Partial<Stance> = { drop: 0.5, lean: 0.6, nod: -0.35, r: [0.1, -0.2, 0.9], rt: [0, -0.3, 0.95], edge: 1, l: [-0.14, -0.26, 0.84], rf: [-0.4, 0, 0.36], lf: [0.36, 0, -0.42] };
const PLANTED: Partial<Stance> = { drop: 0.55, lean: 0.66, nod: -0.4, r: [0.12, -0.5, 0.72], rt: [0, -0.62, 0.78], edge: 1, l: [-0.12, -0.54, 0.66], rf: [-0.4, 0, 0.36], lf: [0.36, 0, -0.42] };
/** Drawn from the hip as they go past. */
const SHEATHED: Partial<Stance> = { ...DOWN4, drop: 0.4, lean: 0.42, r: [0.6, -0.5, 0.3], rt: [0.35, -0.2, -0.92] };

export const CUTS: Record<CutName, Cut> = {
  sword0: { line: [[0, HIGH], [0.07, HIGH], [0.12, DOWN1], [0.155, DOWN2], [0.21, DOWN3], [0.32, DOWN4], [0.5, DOWN4]], hit: 0.14, off: 0.4 },
  sword1: { line: [[0, DOWN4], [0.07, DOWN4], [0.12, BACK1], [0.155, BACK2], [0.21, BACK3], [0.32, BACK4], [0.5, BACK4]], hit: 0.14, off: 0.4 },
  sword2: { line: [[0, SPUN0], [0.08, SPUN0], [0.16, SPUN1], [0.36, SPUN1], [0.43, SPUN2], [0.5, DOWN3], [0.6, SPUN3], [0.8, SPUN3]], hit: 0.22, off: 0.66, round: [0.05, 0.44] },
  'charge.sword': { line: [[0, HIGH], [0.3, COILED]], hit: 0.3 },
  'heavy.sword': { line: [[0, COILED], [0.05, COILED], [0.11, LOOSED1], [0.16, LOOSED2], [0.23, LOOSED3], [0.6, LOOSED3]], hit: 0.12, off: 0.46 },
  'air.sword': { line: [[0, RAISED], [0.12, RAISED], [0.165, OVER], [0.205, FELLED], [0.27, PLANTED], [0.6, PLANTED]], hit: 0.2, off: 0.5 },
  'dash.sword': { line: [[0, SHEATHED], [0.04, SHEATHED], [0.08, BACK1], [0.12, BACK2], [0.18, BACK3], [0.5, BACK3]], hit: 0.09, off: 0.36 },
};
export const isCut = (what: string): what is CutName => what in CUTS;
/** How long it takes to let go of one. */
export const LETTING_GO = 0.2;

const NUMS = ['drop', 'hip', 'lean', 'twist', 'tip', 'nod', 'look', 'edge', 'hang'] as const;
const WAYS = ['r', 'l', 'rf', 'lf', 'rt'] as const;
/** Where a cut has the body at time `t`. (Straight on through each place without stopping at it: a blow that eases into
 *  and out of every pose on its way is no blow.) */
export function cutAt(c: Cut, t: number): Stance {
  const L = c.line;
  let i = 0;
  while (i < L.length - 2 && t >= L[i + 1][0]) i++;
  const [t0, t1] = [L[i][0], L[i + 1][0]];
  const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  const at = (n: number) => ({ ...REST, ...L[Math.min(L.length - 1, Math.max(0, n))][1] });
  const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const tp = L[Math.max(0, i - 1)][0];
  const tq = L[Math.min(L.length - 1, i + 2)][0];
  const run = t1 - t0;
  const [k2, k3] = [k * k, k * k * k];
  // (How fast it's going at either end: by the places before and after, and not at all where it rests.)
  const go = (w: number, x: number, y: number, z: number) => {
    const m0 = i === 0 || w === x ? 0 : ((y - w) / (t1 - tp)) * run;
    const m1 = tq === t1 || z === y ? 0 : ((z - x) / (tq - t0)) * run;
    return (2 * k3 - 3 * k2 + 1) * x + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * y + (k3 - k2) * m1;
  };
  const o = { ...a };
  for (const n of NUMS) o[n] = go(p[n], a[n], b[n], q[n]);
  for (const w of WAYS) o[w] = [go(p[w][0], a[w][0], b[w][0], q[w][0]), go(p[w][1], a[w][1], b[w][1], q[w][1]), go(p[w][2], a[w][2], b[w][2], q[w][2])];
  // (However he's bent, he keeps his eyes on them.)
  o.nod -= o.lean * 0.75;
  const far = Math.hypot(...o.rt);
  if (far > 1e-3) o.rt = [o.rt[0] / far, o.rt[1] / far, o.rt[2] / far];
  return o;
}
/** How far round it's turned (radians). */
export function roundAt(c: Cut, t: number): number {
  if (!c.round || t >= c.round[1]) return 0;
  const k = Math.min(1, Math.max(0, (t - c.round[0]) / (c.round[1] - c.round[0])));
  return Math.PI * 2 * (k * k * (1.6 - 0.6 * k));
}
