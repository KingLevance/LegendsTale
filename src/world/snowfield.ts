/* The snow that Whiteout (whiteout.ts) lets fall: who's standing in it, what gets up out of it for how many of them, and
   how long it lies before it's melted. (How it's drawn is in snow.ts.) */
import type { UnitKind } from '../engine/types';

/** What gets up out of the snow. */
export type SnowKind = 'snowman' | 'snowwolf' | 'yeti' | 'mammoth' | 'krampus';

export interface SnowTier {
  kind: SnowKind;
  name: string;
  /** It comes for this many in the snow, or more (up to the next one's). */
  from: number;
  /** What the spell is worth when it's this that comes, in shares of what's in its row in SPELLS. */
  power: number;
  /** How far its last blow reaches from where it lands (metres). */
  blast: number;
}

/** How far from the middle of it a foe's still in the snow. */
export const SNOW_REACH = 24;

/** What comes, by how many of them are in the snow (counted as `snowCount` counts). */
export const SNOW_TIERS: readonly SnowTier[] = [
  { kind: 'snowman', name: 'Snowman', from: 0, power: 1, blast: 13 },
  { kind: 'snowwolf', name: 'Snow Wolf', from: 3, power: 1.2, blast: 16 },
  { kind: 'yeti', name: 'Yeti', from: 6, power: 1.45, blast: 20 },
  { kind: 'mammoth', name: 'Old Winter', from: 10, power: 1.75, blast: SNOW_REACH },
  // (Not for any number of them: see `snowComes`.)
  { kind: 'krampus', name: 'Krampus', from: Infinity, power: 1.75, blast: SNOW_REACH },
];
/** ...and to whoever he's come for, he's worth this much again: there's nothing in the book hits a boss harder. */
export const GRUDGE = 1.55;

/** How many a foe counts for: the great for several, so that a fight with one of them alone isn't always the snowman's. */
export const SNOW_WORTH: Partial<Record<UnitKind, number>> = { brute: 2, boss: 4 };
/** ...and the greatest of those (this size and up) for more again. */
const VAST = { scale: 3, worth: 6 };

type Foe = { x: number; z: number; def: { kind: UnitKind; scale: number }; rook?: { king?: string } };
export const snowWorth = (u: Foe) => (u.def.kind === 'boss' && u.def.scale >= VAST.scale ? VAST.worth : (SNOW_WORTH[u.def.kind] ?? 1));
export const snowCount = (foes: readonly Foe[]) => foes.reduce((n, u) => n + snowWorth(u), 0);
/** Which of SNOW_TIERS comes for so many. */
export function snowTier(count: number): number {
  let i = 0;
  while (i + 1 < SNOW_TIERS.length && count >= SNOW_TIERS[i + 1].from) i++;
  return i;
}

/** One there'd be a bar across the screen for (the King's one, though he's no bigger than anybody). And who comes for these: if there's a boss among them, somebody comes for him. */
export const lord = (u: Pick<Foe, 'def' | 'rook'>) => u.def.kind === 'boss' || !!u.rook?.king;
export const snowComes = (foes: readonly Foe[]) => (foes.some(lord) ? SNOW_TIERS.length - 1 : snowTier(snowCount(foes)));

/** Tracks kept in it, at most. */
export const TRACKS = 10;

/** The snow lying on the field. */
export interface Snow {
  /** Its middle, how far out it's reached, how deep it lies (0..1), and how thickly it's falling (0..1). */
  x: number;
  z: number;
  reach: number;
  deep: number;
  fall: number;
  /** How far it's heaped the ground up, a share of all it can: let down again once the fight goes on, so that nothing
      that's marked on the ground is lost under it. */
  heap: number;
  /** Which way the wind takes it, and how hard. */
  wind: [number, number];
  /** Whether it's a storm of it: bigger flakes, drawn out along the wind. */
  wild?: boolean;
  /** What's been trodden or dragged through it: from, to, how wide; the oldest gone over first. */
  tracks: [number, number, number, number, number][];
  next: number;
  /** How much light there is under it (0..1), as if it had stars in it. */
  lit?: number;
  /** Seconds since the fight went on. */
  age: number;
}

export const freshSnow = (x: number, z: number): Snow => ({ x, z, reach: 0, deep: 0, fall: 0, heap: 1, wind: [0, 0], tracks: [], next: 0, age: 0 });

/** A track laid in it, from one place to another; says which it is, for whoever's still making it to carry on. */
export function track(s: Snow, x: number, z: number, x2: number, z2: number, wide: number, which = -1): number {
  const i = which >= 0 ? which : s.next++ % TRACKS;
  s.tracks[i] = [x, z, x2, z2, wide];
  return i;
}

/** How long it lies once the fight goes on, and how long it then takes to melt. */
export const LIES = 22;
export const MELTS = 14;

/** It lies, and melts. Says whether there's any left. */
export function melt(s: Snow, dt: number): boolean {
  s.age += dt;
  s.fall = Math.max(0, s.fall - dt / 7);
  s.heap = Math.max(0, s.heap - dt / 2.5);
  s.deep = Math.min(s.deep, 1 - Math.max(0, s.age - LIES) / MELTS);
  return s.deep > 0;
}
