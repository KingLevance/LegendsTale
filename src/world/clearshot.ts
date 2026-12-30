/* Where to stand the lens so that there isn't a house in front of it. A cinematic's shots are laid out round whoever's in
   them, wherever on the map they happen to be; this tries each shot from the other side as well, and from higher up, and
   takes the way that the least stands in. (Drawn by nobody: the sim can use it.) */
import type { Obstacle } from './arena';
import { camAt, ground, st } from './cutaway';

/** How much of the view of (x,y,z) from (ex,ey,ez) has something standing in it (0: none; 1: a house across all of it). */
export function hidden(all: readonly Obstacle[], up: (x: number, z: number) => number, ex: number, ey: number, ez: number, x: number, y: number, z: number): number {
  const dx = x - ex;
  const dz = z - ez;
  const d = Math.hypot(dx, dz) || 0.01;
  let bad = 0;
  for (const o of all) {
    if (o.broken || o.h < 1) continue;
    const r = (o.kind === 'tree' ? 1.5 * o.s : o.r * 1.15) + 0.35;
    const along = ((o.x - ex) * dx + (o.z - ez) * dz) / d;
    // (Behind the lens, or behind what it's looking at.)
    if (along < -r || along > d * 0.94 + r * 0.3) continue;
    const off = Math.abs((o.x - ex) * dz - (o.z - ez) * dx) / d;
    if (off > r + along * 0.16) continue;
    const at = Math.max(0, Math.min(1, along / d));
    if (ey + (y - ey) * at > up(o.x, o.z) + o.h + 0.4) continue;
    // (The nearer to the lens, the more of the picture it is.)
    bad += Math.min(1.5, (r * 1.6) / Math.max(0.6, along - r)) * (off < r ? 1 : 0.45);
  }
  return bad;
}

const E = new Float64Array(8);
/** Where a shot has the lens and what it's looking at (for `shot`). `low`: how near the ground it may come. */
export function see(ex: number, ey: number, ez: number, x: number, y: number, z: number, fov = 0, roll = 0, low = 0.6) {
  E[0] = ex;
  E[1] = Math.max(ground(ex, ez) + low, ey);
  E[2] = ez;
  E[3] = x;
  E[4] = y;
  E[5] = z;
  E[6] = fov;
  E[7] = roll;
}
/** Which side, how much higher: as it was meant; the other side; and both of them from higher up. */
const WAYS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [1, 2.4],
  [-1, 2.4],
  [1, 5],
  [-1, 5],
];
/** The cut's `n`th shot, `k` (0..1) of the way through it: `at` says where it is by then with `see`, on one side or the
    other (`s`: 1 or -1). Which is settled as it opens, and kept. */
export function shot(n: number, k: number, at: (k: number, s: number) => void) {
  const mem = st.c.mem;
  const slot = 40 + n;
  if (mem[slot] === undefined) {
    let least = Infinity;
    for (let w = 0; w < WAYS.length; w++) {
      let bad = w * 0.12;
      for (const q of [0, 0.5, 1]) {
        at(q, WAYS[w][0]);
        bad += hidden(st.sim.arena.obstacles, ground, E[0], E[1] + WAYS[w][1], E[2], E[3], E[4], E[5]);
      }
      if (bad < least - 1e-6) [least, mem[slot]] = [bad, w];
    }
  }
  // (If there was no telling, it's as it was drawn.)
  const [s, up] = WAYS[mem[slot] ?? 0];
  at(k, s);
  camAt(E[0], E[1] + up, E[2], E[3], E[4], E[5], E[6], E[7] * s);
}

/** How far along (ex, ez) from here the camera can go before it's within `r` of something round at (ox, oz) from here;
    or no limit, if it never is, or we're within that ourselves. */
export function upTo(ox: number, oz: number, ex: number, ez: number, r: number): number {
  const q = ex * ex + ez * ez;
  const m = ox * ex + oz * ez;
  const c = ox * ox + oz * oz - r * r;
  const under = m * m - q * c;
  if (c <= 0 || m <= 0 || q === 0 || under <= 0) return Infinity;
  return (m - Math.sqrt(under)) / q;
}
