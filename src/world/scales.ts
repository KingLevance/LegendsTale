/* Scales of Truth: a judge rises behind the fight and, for a while, weighs the harm you do against the harm you're done.
   Then it finds for you, or against you, and its sword falls on whichever of you that is. (sim.ts puts in what's weighed;
   spells8.ts is the weighing, as seen, and the verdict.) */

import { carried, DROP, held, holds } from './judgement';

/** How long it weighs you, in seconds. */
export const WEIGHING = 12;
/** What makes one measure in each pan: so many times your power, done; and so much of your whole health, taken. (A third
    of your life weighs as much as a good while's fighting: stand and be struck and it'll find against you.) */
const DONE = 26;
const TAKEN = 0.3;
/** The most its sword takes from you, of your whole health. */
export const WORST = 0.4;
/** Less than this in both pans is nothing at all. */
const NOTHING = 0.03;

export interface Scales {
  t: number;
  /** What's in each pan, in measures: what you've done, and what's been done to you. */
  done: number;
  taken: number;
  /** How the beam hangs as shown, and how fast it's swinging: from -1 (all against you) to 1 (all for you). */
  tilt: number;
  swing: number;
  /** Where the judge stands. */
  x: number;
  y: number;
  z: number;
  /** You've seen it come. */
  come?: boolean;
}

/** How far behind the fight it stands, and how far to the left (where there's nothing written across the picture). */
const OFF = 20;
const LEFT = 11.5;
const post = (x: number, z: number, camYaw: number) => ({ x: x - Math.sin(camYaw) * OFF - Math.cos(camYaw) * LEFT, z: z - Math.cos(camYaw) * OFF + Math.sin(camYaw) * LEFT });

export const setScales = (x: number, z: number, camYaw: number): Scales => ({ t: 0, done: 0, taken: 0, tilt: 0, swing: 0, y: 0, ...post(x, z, camYaw) });

export const weighDone = (s: Scales, amount: number, power: number) => (s.done += amount / (power * DONE));
export const weighTaken = (s: Scales, amount: number, maxHp: number) => (s.taken += amount / (maxHp * TAKEN));

/** Which way they lean: -1 to 1. */
export const lean = (s: Pick<Scales, 'done' | 'taken'>) => (s.done - s.taken) / (s.done + s.taken + 0.35);

/** A moment of it: the beam swings to its place like something heavy; and the judge drifts round to stay before you. */
export function weigh(s: Scales, dt: number, x: number, z: number, camYaw: number) {
  s.t += dt;
  s.swing += ((lean(s) - s.tilt) * 26 - s.swing * 5) * Math.min(dt, 0.05);
  s.tilt = Math.max(-1, Math.min(1, s.tilt + s.swing * Math.min(dt, 0.05)));
  const to = post(x, z, camYaw);
  const tx = to.x - s.x;
  const tz = to.z - s.z;
  const far = Math.hypot(tx, tz);
  if (far < 4) return;
  const go = Math.min(1, (Math.min(11, (far - 4) * 1.4) * dt) / far);
  s.x += tx * go;
  s.z += tz * go;
}

export interface Verdict {
  /** For you, or against you. */
  kind: 'for' | 'against';
  /** For you: what the blow's worth, in your power. Against: how much of your whole health it takes. */
  worth: number;
}
/** What it comes to (null: there was nothing to weigh). */
export function verdict(s: Pick<Scales, 'done' | 'taken'>): Verdict | null {
  if (s.done < NOTHING && s.taken < NOTHING) return null;
  const by = s.done - s.taken;
  if (by > 0) return { kind: 'for', worth: 22 + 14 * Math.min(3, by) };
  return { kind: 'against', worth: 0.15 + (WORST - 0.15) * Math.min(1, -by) };
}

/** The judge as it was made: its feet at 0, facing +z, and this tall; and its face. (See judgement.ts for how it moves.) */
export const JUDGE = { tall: 1.9, face: { x: 0, y: 1.7, z: 0.17 } };
/** A point on a judge standing at `at`, `tall` high, facing `yaw`. */
export function onJudge(at: { x: number; y: number; z: number }, tall: number, yaw: number, x: number, y: number, z: number) {
  const k = tall / JUDGE.tall;
  return { x: at.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) * k, y: at.y + y * k, z: at.z + (z * Math.cos(yaw) - x * Math.sin(yaw)) * k };
}
const now = held();
const hand = [0, 0, 0];
/** Its hand (`side` 1: the one that what you've done hangs from; -1: the other), as it holds itself `t` seconds into `what`, or
 *  `down` under it: the middle of the pan that hangs there. */
export function handOf(at: { x: number; y: number; z: number }, tall: number, yaw: number, side: 1 | -1, what: number, t: number, tilt: number, down = 0) {
  holds(what, t, tilt, now);
  const from = side > 0 ? now.h : now.s;
  for (let i = 0; i < 3; i++) hand[i] = from[i];
  carried(hand, now);
  return onJudge(at, tall, yaw, hand[0], hand[1] - down, hand[2]);
}
export const panOf = (at: { x: number; y: number; z: number }, tall: number, yaw: number, side: 1 | -1, what: number, t: number, tilt: number) => handOf(at, tall, yaw, side, what, t, tilt, DROP);
