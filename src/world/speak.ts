/* Somebody talking with their hands: the empty one, the left, opened out in front as a point's made. The one with the
   staff in it, and everything else of them, is left to however they're standing. (All the clips there are for this do it
   with the right, so it was the staff that did the talking.) */
import { between, REST, type Stance } from './stance';

const LEFT_ALONE: Stance = { ...REST, drop: 0, walk: 1, rs: 1, ls: 1 };
const say = (l: Stance['l'], more: Partial<Stance> = {}): Stance => ({ ...LEFT_ALONE, ls: 0, l, lp: 0.35, ...more });
/** Held out to you; turned over and out to the side; and up by the chest, for the finer points. */
const WAYS: [Stance, Stance][] = [
  [say([0.16, -0.42, 0.56], { nod: 0.06 }), say([0.24, -0.36, 0.62], { nod: 0.1 })],
  [say([0.3, -0.44, 0.46], { look: 0.05 }), say([0.52, -0.38, 0.4], { look: 0.1, tip: -0.03 })],
  [say([0.02, -0.4, 0.44], { nod: 0.04 }), say([0.1, -0.28, 0.52], { nod: 0.11 })],
];
/** How long it takes, for each line said. */
export const SAID = 2.3;
const soft = (k: number) => k * k * (3 - 2 * k);
const share = (t: number, from: number, to: number) => soft(Math.min(1, Math.max(0, (t - from) / (to - from))));

/** What the hand's doing `t` seconds into the `n`th thing they've said, and how far it's up into it; null once it's down
    again. (It's laid over however they're standing, so what they stand like is never let go of: see `aside`.) */
export function speaking(t: number, n: number): { pose: Stance; k: number } | null {
  if (t < 0 || t >= SAID) return null;
  const [a, b] = WAYS[Math.abs(n) % WAYS.length];
  // (Up, a beat on the word and back off it, a smaller one, and down.)
  const beat = share(t, 0.4, 0.65) - 0.7 * share(t, 0.75, 1.05) + 0.4 * share(t, 1.1, 1.3) - 0.5 * share(t, 1.35, 1.6);
  return { pose: between(a, b, beat), k: share(t, 0, 0.45) * (1 - share(t, SAID - 0.7, SAID)) };
}

/** A page held up in front of them, to be read from. (Where it is in the hand: see chamber.ts.) */
export const READING: Stance = say([-0.02, -0.3, 0.62], { nod: 0.2, look: 0.08, lp: 0 });
