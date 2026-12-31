/* What's in his hands, and the hands, kept out of him (girth.ts): with a body that's as round as a barrel, and the sums the game does. */
import { describe, expect, it } from '@jest/globals';
import { clearOf, type Girth, shortOf, throughHim } from '../girth';

/** .3 of an arm's length through, all the way down, his shoulders out at the sides of it. */
const R = 0.3;
const barrel: Girth = { far: new Float32Array(14 * 9).fill(R), out: 0.3, on: 0, hand: 0.1, fore: 0.08 };
/** How near the middle of him it comes at the worst of it, once it's gone round by as much as it's told to. */
const nearest = (at: number[], way: number[], tail: number, tip: number) => {
  const ends: [number, number] = [0, 0];
  const out = { x: 0, y: 0, z: 0 };
  const to = [...way];
  for (let n = 0; n < 4; n++) {
    throughHim(barrel, at[0], at[1], at[2], to[0], to[1], to[2], tail, tip, 1, ends, out);
    const turns = ends[1] - ends[0];
    to[0] += out.x * turns;
    to[2] += out.z * turns;
    const l = Math.hypot(...to);
    for (let i = 0; i < 3; i++) to[i] /= l;
  }
  let least = Infinity;
  for (let s = -tail; s <= tip; s += 0.02) least = Math.min(least, Math.hypot(at[0] + s * to[0], at[2] + s * to[2]));
  return least;
};

describe('what’s in his hand', () => {
  it('goes round him, whichever end of it was in him', () => {
    // (Held out in front of him, and straight back at him: the tail of a spear, and then a knife held the other way.)
    expect(nearest([0.1, 0.5, 0.7], [0, 0, 1], 0.9, 1.4)).toBeGreaterThan(R);
    expect(nearest([0.1, 0.5, 0.7], [0, 0, -1], 0.1, 0.8)).toBeGreaterThan(R);
    // (Out at his side, across the front of him.)
    expect(nearest([0.6, 0.5, 0.2], [-1, 0, 0], 0, 1.2)).toBeGreaterThan(R);
  });

  it('is left as it is if it’s nowhere near him', () => {
    const ends: [number, number] = [1, 1];
    throughHim(barrel, 0.6, 0.5, 0.5, 0, 0, 1, 0.4, 1.4, 1, ends, { x: 0, y: 0, z: 0 });
    expect(ends).toEqual([0, 0]);
    // (Nor over his head.)
    throughHim(barrel, 0.2, -0.6, 0, 1, 0, 0, 1, 1, 1, ends, { x: 0, y: 0, z: 0 });
    expect(ends).toEqual([0, 0]);
  });
});

describe('a hand brought down past his shoulder', () => {
  it('is let out over what he’s wearing by degrees, and not all at once', () => {
    let was: number | null = null;
    for (let y = 0.3; y > -0.8; y -= 0.01) {
      const w = { x: 0.05, y, z: 0.02 };
      clearOf(barrel, 1, w);
      if (was !== null) expect(Math.abs(w.x - was)).toBeLessThan(0.05);
      was = w.x;
    }
    expect(was!).toBeGreaterThan(0.05);
    let short: number | null = null;
    for (let down = -0.2; down < 0.8; down += 0.01) {
      const is = shortOf(barrel, -0.1, down, 0.1, 0.05);
      if (short !== null) expect(Math.abs(is - short)).toBeLessThan(0.05);
      short = is;
    }
  });
});
