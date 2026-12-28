/* The water that Tidewyrm (tidewyrm.ts) leaves lying when its sea goes out: how it lies on the ground, how long for, and
   what it is to be standing in it. (How it's drawn is in flood.ts.)

   It isn't flat, as a sea is: it lies over the ground smoothed out, so that it's knee-deep on the level, deeper in the
   hollows, and a knoll stands out of it. As it goes, it goes from the high places first. */
import { SEA_LEVEL } from './arena';
import { LIES, MELTS } from './snowfield';

/** How deep it is on level ground, and the deepest it gets in a hollow (metres). */
export const FLOOD_DEEP = 0.55;
export const FLOOD_MOST = 0.95;
/** How far out from its middle it lies, and over how much of that it comes to an end. */
export const FLOOD_REACH = 44;
const SHORE = 12;
/** Corners of it are this far apart; it's laid over the ground as it is within so many of them on every side. */
const CELL = 2;
const OVER = 4;

type Ground = { heightAt(x: number, z: number): number; grid?: { x0: number; z0: number; cell: number }; ring?: number };

export interface Flood {
  /** Its middle; and how much of it's left (1: all of it; 0: gone). */
  x: number;
  z: number;
  deep: number;
  /** Seconds since the fight went on. */
  age: number;
  /** How high its face would be at each corner, `n` by `n` of them from (x0,z0), when it's all there and the ground's no lower than it was. */
  x0: number;
  z0: number;
  n: number;
  cell: number;
  level: Float32Array;
  /** Nobody's further out than this from the middle of the field, and nor is it. */
  ring?: number;
}

export function freshFlood(ground: Ground, x: number, z: number): Flood {
  const cell = ground.grid?.cell ?? CELL;
  const [gx, gz] = [ground.grid?.x0 ?? 0, ground.grid?.z0 ?? 0];
  const half = Math.ceil(FLOOD_REACH / cell);
  const n = half * 2 + 1;
  // (Its corners are the ground's own, so that the two meet where they're seen to.)
  const x0 = gx + (Math.round((x - gx) / cell) - half) * cell;
  const z0 = gz + (Math.round((z - gz) / cell) - half) * cell;
  let a = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = Math.max(SEA_LEVEL, ground.heightAt(x0 + i * cell, z0 + j * cell));
  // (Twice each way comes out as good as round.)
  const m = OVER;
  for (let go = 0; go < 4; go++) {
    const b = new Float32Array(n * n);
    const [on, to] = go % 2 ? [n, 1] : [1, n];
    for (let r = 0; r < n; r++)
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let q = -m; q <= m; q++) sum += a[r * to + Math.min(n - 1, Math.max(0, i + q)) * on];
        b[r * to + i * on] = sum / (2 * m + 1);
      }
    a = b;
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const out = Math.max(0, Math.hypot(x0 + i * cell - x, z0 + j * cell - z) - (FLOOD_REACH - SHORE)) / SHORE;
      a[j * n + i] += FLOOD_DEEP - (FLOOD_DEEP + FLOOD_MOST) * Math.min(1, out * out);
    }
  return { x, z, deep: 1, age: 0, x0, z0, n, cell, level: a, ring: ground.ring };
}

/** How high its face can be over ground this high: up to its deepest; and by a pool or the sea, which it runs into, down to that. */
export const overGround = (level: number, ground: number) => Math.min(level, ground <= SEA_LEVEL ? SEA_LEVEL : ground + Math.min(FLOOD_MOST, (ground - SEA_LEVEL) * 1.5));
/** How far it's gone down by now. */
export const gone = (f: Flood) => (1 - f.deep) * FLOOD_MOST;

/** How deep it is there (0: none). */
export function floodAt(f: Flood | undefined, ground: Ground, x: number, z: number): number {
  if (!f || (f.ring && x * x + z * z > f.ring * f.ring)) return 0;
  const u = (x - f.x0) / f.cell;
  const v = (z - f.z0) / f.cell;
  if (!(u >= 0 && v >= 0 && u < f.n - 1 && v < f.n - 1)) return 0;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const at = j * f.n + i;
  const { level: a, n } = f;
  const face = (a[at] * (1 - u + i) + a[at + 1] * (u - i)) * (1 - v + j) + (a[at + n] * (1 - u + i) + a[at + n + 1] * (u - i)) * (v - j);
  const g = ground.heightAt(x, z);
  return Math.max(0, overGround(face, g) - gone(f) - g);
}

/** It lies as long as snow does, and goes as slowly. Says whether there's any left. */
export function drain(f: Flood, dt: number): boolean {
  f.age += dt;
  f.deep = Math.min(f.deep, 1 - Math.max(0, f.age - LIES) / MELTS);
  return f.deep > 0;
}

/** What's left of someone's pace this deep in it: up to the shins it's nothing, up to the knees it's what wading a pool is. It's
    their own knees that count: a giant hardly knows it's there. */
export const waded = (deep: number, scale: number) => 1 - 0.4 * Math.min(1, Math.max(0, (deep / scale - 0.12) / 0.34));
/** Deep enough to soak them. */
export const SOAKS = 0.12;
