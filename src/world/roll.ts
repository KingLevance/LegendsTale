/* A soldier throwing himself clear of what's coming (a stone, a Warlord's slam, a great overhead blow): head down, over
   his shoulder, and up on his feet again. How long it takes, how far it goes and how he looks doing it. (sim.ts says
   when and which way; the scene turns him over.) */
import { flow, type Beat, type Stance } from './stance';

/** Seconds from diving to standing, and how far it takes him. */
export const ROLL_TIME = 0.66;
export const ROLL_FAR = 3.3;

/** How much of the way he's covered at `k` (0..1): off at a leap, and slower as he comes up. */
export const rolledFar = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 1.7);

/** How far over he's gone at `k`, radians: head over heels, once. */
export function rolledOver(k: number): number {
  const t = Math.min(1, Math.max(0, (k - 0.08) / 0.74));
  return Math.PI * 2 * (t * 0.7 + t * t * (3 - 2 * t) * 0.3);
}

const TUCK: Beat[1] = { drop: 0.5, lean: 1.25, nod: 0.75, r: [-0.16, -0.62, 0.55], l: [0.16, -0.62, 0.55], hang: 1, rf: [-0.14, -0.42, 0.46], lf: [0.14, -0.46, 0.4] };
const LINE: Beat[] = [
  [0, {}],
  [0.14, { drop: 0.42, lean: 0.85, nod: 0.3, twist: 0.3, r: [-0.2, -0.45, 0.8], l: [0.26, -0.3, 0.88], rf: [-0.24, 0, -0.3], lf: [0.22, 0, 0.32] }],
  [0.32, TUCK],
  [0.7, TUCK],
  [0.86, { drop: 0.5, lean: 0.6, r: [-0.55, -0.6, 0.3], l: [0.3, -0.75, 0.5], rf: [-0.3, 0, -0.34], lf: [0.26, 0, 0.36] }],
  [1, {}],
];
export const rolling = (k: number): Stance => flow(k, LINE);
