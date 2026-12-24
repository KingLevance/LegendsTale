/* Telling a swipe (a dash) from a drag (the stick, or the camera) on the left of the screen. It goes by how fast the thumb
   was going as it left the glass, and not by how long it had been there: you can be running with it and still swipe. */

/** Where a finger has been in the last moments: when (ms), and where (points). */
export interface Path {
  at: number;
  sx: number;
  sy: number;
  seen: [number, number, number][];
}

/** How far back it looks (ms). */
const LATELY = 110;
/** Gone this far in that time, it's a swipe: a thumb that has only just come down, and one that has been steering a while
    (which has to mean it). */
const FRESH_FAR = 22;
const HELD_FAR = 40;
/** A touch no longer than this (ms) is a swipe if it went this far in all, however it slowed at the end. */
const BRIEF = 320;
const BRIEF_FAR = 28;

export const startPath = (at: number, x: number, y: number): Path => ({ at, sx: x, sy: y, seen: [[at, x, y]] });

export function follow(p: Path, at: number, x: number, y: number) {
  p.seen.push([at, x, y]);
  // (Keeping one from before the moment it looks at, to measure from.)
  while (p.seen.length > 2 && p.seen[1][0] <= at - LATELY) p.seen.shift();
}

/** It has lifted: which way it was swiped (right and down, in points), or null if it wasn't. */
export function swiped(p: Path, at: number, x: number, y: number): { x: number; y: number } | null {
  follow(p, at, x, y);
  const age = at - p.at;
  const [whole, wholeY] = [x - p.sx, y - p.sy];
  if (age <= BRIEF && Math.hypot(whole, wholeY) >= BRIEF_FAR) return { x: whole, y: wholeY };
  const from = p.seen[0];
  // (The place it was LATELY ago, between the two reports either side of that.)
  let [fx, fy] = [from[1], from[2]];
  const next = p.seen[1];
  if (next && from[0] < at - LATELY && next[0] > from[0]) {
    const k = Math.min(1, (at - LATELY - from[0]) / (next[0] - from[0]));
    fx += (next[1] - fx) * k;
    fy += (next[2] - fy) * k;
  }
  const [dx, dy] = [x - fx, y - fy];
  return Math.hypot(dx, dy) >= (age <= BRIEF ? FRESH_FAR : HELD_FAR) ? { x: dx, y: dy } : null;
}

/** The dash that swipe asks for, as the view was when the thumb came down: `turned` is how far the camera has gone round
    since (so a swipe that turned it a little on the way still goes where it was pointed). */
export function dashOf(s: { x: number; y: number }, turned: number): { x: number; y: number } {
  const c = Math.cos(-turned);
  const n = Math.sin(-turned);
  return { x: s.x * c + s.y * n, y: s.x * n - s.y * c };
}
