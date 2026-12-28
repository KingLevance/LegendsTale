/* Slipstream (wind): for a while, nothing touches you. Whatever's thrown at you, you're just not where it lands.

   This is how you're not there: a handful of ways of letting a blow go by, each a body put just so (see stance.ts) and how
   far it's gone from where it stood. They're the same ones wherever it happens: in the middle of a fight (sim.ts calls on
   `slipBy`), in the slow look at a near miss (slipcut.ts), and inside a boss's own great spell (foecut.ts). */
import { between, REST, type Stance } from './stance';

export type Way = 'sway' | 'left' | 'right' | 'under' | 'turn' | 'nod' | 'over' | 'bend';
/** One of them under way: which, how far into it, and to which side (1: your left). */
export interface Slip {
  way: Way;
  t: number;
  side: number;
  /** How far it takes you (metres, on the field). */
  x: number;
  z: number;
}
/** What Slipstream has going, on you. */
export interface Slipping {
  /** Seconds left of it. */
  left: number;
  on: Slip | null;
  /** How many you've let by, and how long till the next can be looked at slowly. */
  n: number;
  near: number;
  hung: number;
}
/** How long one takes, start to finish. */
export const SLIP = 0.52;

const loose = { rp: 0.3, lp: 0.3 };
const POSES: Record<Way, Stance> = {
  // Leant back from the waist, watching it go over.
  sway: { ...REST, ...loose, drop: 0.24, hip: 0.15, lean: -0.78, nod: 0.5, r: [-0.45, -0.72, -0.34], l: [0.5, -0.66, -0.3], rf: [-0.26, 0, -0.46], lf: [0.28, 0, 0.4], rb: 0.35 },
  // Tipped off the line of it, weight on one leg.
  left: { ...REST, ...loose, drop: 0.2, hip: 0.3, tip: -0.62, twist: 0.45, look: -0.55, nod: -0.05, r: [-0.3, -0.62, 0.42], l: [0.5, -0.76, -0.1], rf: [-0.5, 0, 0.1], lf: [0.3, 0, -0.06], rb: 0.45 },
  right: { ...REST, ...loose, drop: 0.2, hip: -0.3, tip: 0.62, twist: -0.45, look: 0.55, nod: -0.05, l: [0.3, -0.62, 0.42], r: [-0.5, -0.76, -0.1], lf: [0.5, 0, 0.1], rf: [-0.3, 0, -0.06], lb: 0.45 },
  // Right down under it, a hand to the ground.
  under: { ...REST, ...loose, drop: 0.62, lean: 0.62, twist: 0.35, nod: -0.62, r: [-0.72, -0.1, -0.5], l: [0.3, -0.86, 0.36], rf: [-0.62, 0, -0.2], lf: [0.3, 0, 0.32], rb: 0.5 },
  // Side-on, and it goes down the front of you.
  turn: { ...REST, ...loose, drop: 0.12, hip: 0.75, twist: 0.7, lean: -0.34, tip: 0.2, look: -1.1, r: [-0.16, -0.94, 0.02], l: [0.2, -0.92, -0.1], rf: [-0.14, 0, 0.2], lf: [0.14, 0, -0.24], lb: 0.3 },
  // Only the head, and only just; both hands behind the back.
  nod: { ...REST, drop: 0.05, tip: 0.36, lean: -0.16, nod: 0.04, look: 0.32, back: 1, r: [0.18, -0.62, -0.4], l: [-0.18, -0.6, -0.42], rf: [-0.18, 0, -0.06], lf: [0.2, 0, 0.1] },
  // Up, knees to the chest, and it goes by underneath.
  over: { ...REST, ...loose, hang: 1, lean: 0.4, nod: 0.25, r: [-0.8, 0.12, 0.2], l: [0.8, 0.2, 0.1], rf: [-0.16, -0.42, 0.42], lf: [0.18, -0.56, 0.24], rb: 0.5, lb: 0.5 },
  // Over backwards till there's a hand on the ground behind.
  bend: { ...REST, ...loose, drop: 0.5, lean: -1.2, nod: 0.45, r: [-0.7, 0.3, 0.1], l: [0.28, -0.5, -0.8], rf: [-0.34, 0, -0.1], lf: [0.36, 0, 0.42], rb: 0.6 },
};
/** The clip left alone. */
const CLIP: Stance = { ...REST, drop: 0, walk: 1, rs: 1, ls: 1 };

/** Where the body is `k` into it (0: not at all; 1: all the way), from whatever the clip has it doing or (`from`) from another. */
export const posed = (way: Way, k: number, from?: Way): Stance => between(from ? POSES[from] : CLIP, POSES[way], k);
const ease = (k: number) => k * k * (3 - 2 * k);
/** How far into it, `t` seconds on: there almost at once (a blow doesn't wait), held a moment, and easily out of it. */
export const depth = (t: number, time = SLIP) => (t < 0.07 ? ease(Math.max(0, t) / 0.07) : t < time * 0.55 ? 1 : 1 - ease(Math.min(1, (t - time * 0.55) / (time * 0.45))));

export interface Slipped {
  stance: Stance;
  /** Turned about (radians), off the ground (metres), tipped head over heels and over sideways. */
  yaw: number;
  lift: number;
  tilt: number;
  roll: number;
}
/** All of what a slip does to a figure, `t` seconds into it. */
export function slipped(s: Slip, time = SLIP): Slipped {
  const k = depth(s.t, time);
  const all = Math.min(1, s.t / time);
  return {
    stance: posed(s.way, k),
    // (Side-on, and on round: a whole turn of it.)
    yaw: s.way === 'turn' ? s.side * Math.PI * 2 * ease(all) : 0,
    lift: s.way === 'over' ? 1.25 * Math.sin(Math.PI * all) : 0,
    tilt: 0,
    roll: s.way === 'over' ? s.side * Math.PI * 2 * ease(all) : 0,
  };
}
/** How far to the side one carries you (metres). */
export const FAR: Record<Way, number> = { sway: 0, left: 0.7, right: 0.7, under: 0.35, turn: 1.1, nod: 0.12, over: 1.2, bend: 0 };
/** Which side it takes you, given one to choose. */
export const sideOf = (way: Way, side: number) => (way === 'left' ? 1 : way === 'right' ? -1 : side);

/** One after another without looking the same twice running; `low`: it comes out of the ground, or along it. */
const ROUND: Way[] = ['left', 'sway', 'turn', 'right', 'under', 'nod', 'over', 'left', 'bend', 'right', 'turn', 'sway'];
const LOW: Way[] = ['over', 'turn', 'left', 'over', 'right'];
export const nextWay = (n: number, low = false): Way => (low ? LOW[n % LOW.length] : ROUND[n % ROUND.length]);
