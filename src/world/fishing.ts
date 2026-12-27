/* The Sky Dock, and how a cast goes. (What comes up, and what the rods and bait do, is engine/fishing.ts; how it all looks
   is dock.ts.) Nothing here is drawn: it's where the dock is, and what the float's doing.

   One button does all of it. Press, and the float goes out over the clouds and sits there. By and by something comes
   wandering in under the cloud, and you can see its light; when it gets there the float's pulled under, and you've about a
   second to press again. Too soon or too late and it's gone, and that's all that happens. Walk off, and the line comes in. */
import type { Catch } from '../engine/fishing';
import { waitFor } from '../engine/fishing';

// ---- Where it is: a line out from the edge of the plaza, over a bay of cloud cut into the island's southwest side.

/** Where the path to it leaves the plaza, and the way it goes from there: everything on it's so far `along`, and so far
    `side` (to the right, looking out). */
const FROM: readonly [number, number] = [-13, 47];
const WAY: readonly [number, number] = [-0.563, 0.8265];
export const dockAt = (along: number, side = 0): [number, number] => [FROM[0] + WAY[0] * along - WAY[1] * side, FROM[1] + WAY[1] * along + WAY[0] * side];
export const dockWhere = (x: number, z: number): { along: number; side: number } => {
  const [dx, dz] = [x - FROM[0], z - FROM[1]];
  return { along: dx * WAY[0] + dz * WAY[1], side: -dx * WAY[1] + dz * WAY[0] };
};
/** Facing straight out along it. */
export const DOCK_YAW = Math.atan2(WAY[0], WAY[1]);
/** Where the planks begin; where they widen out into the end of it; where they stop; and how high over the clouds. */
export const DOCK = { from: 29.5, deck: 45, to: 56, half: 1.9, wide: 6.4, y: 2.45, path: 2.6 };
/** Reed's crate, and where you stand to fish. */
export const REED_AT = { along: 49.2, side: -4.7 };
export const SPOT = { along: 54.4, side: 1.6 };
/** What's in your way on it: along, side, how far round, and how high. (Reed's own crate, and the stack behind it; a barrel; and the lamps at its corners.) */
export const DOCK_THINGS: readonly [number, number, number, number][] = [[49.2, -5, 0.6, 1], [47, -5.2, 0.75, 1.3], [46.6, 5.2, 0.5, 1.1]];

/** The strips you can walk on: the path, the planks, and the end of the dock (from, to, half as wide as that). */
const STRIPS: readonly [number, number, number][] = [[-4, DOCK.from + 1, DOCK.path - 0.3], [DOCK.from, DOCK.deck + 1, DOCK.half - 0.35], [DOCK.deck + 0.45, DOCK.to - 0.45, DOCK.wide - 0.45]];
/** The nearest place on it to there (itself, if it's on it), written into `out`; and how far off that is. */
export function ontoDock(x: number, z: number, out: { x: number; z: number }): number {
  const dx = x - FROM[0];
  const dz = z - FROM[1];
  const along = dx * WAY[0] + dz * WAY[1];
  const side = -dx * WAY[1] + dz * WAY[0];
  let best = Infinity;
  for (const [a, b, w] of STRIPS) {
    const al = Math.max(a, Math.min(b, along));
    const sd = Math.max(-w, Math.min(w, side));
    const d = Math.hypot(al - along, sd - side);
    if (d >= best) continue;
    best = d;
    out.x = FROM[0] + WAY[0] * al - WAY[1] * sd;
    out.z = FROM[1] + WAY[1] * al + WAY[0] * sd;
    if (!d) {
      out.x = x;
      out.z = z;
      break;
    }
  }
  return best;
}
/** Over the planks. */
export function onPlanks(x: number, z: number): boolean {
  const { along, side } = dockWhere(x, z);
  return along > DOCK.from && along < DOCK.to && Math.abs(side) < (along > DOCK.deck ? DOCK.wide : DOCK.half);
}

const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** The bay: from there out to sea, this wide. */
const BAY = { at: [-47, 93] as const, sea: [-66, 128] as const, w: 17.5, bank: 7, bed: -2.4 };
/** The ground there, given how it'd have been: the bay cut out of it, and the path to it made easy walking. */
export function shoreline(x: number, z: number, h: number): number {
  if (x > 4 || z < 40) return h;
  const { along, side } = dockWhere(x, z);
  if (along > -3 && along < DOCK.from + 6) {
    // (Level with the plaza to begin with, and with the planks at the end of it.)
    const k = (1 - soft((Math.abs(side) - DOCK.path) / 4.5)) * soft((along + 3) / 5);
    h += (2.75 + (DOCK.y - 0.12 - 2.75) * soft(along / DOCK.from) - h) * k;
  }
  const [ax, az] = BAY.at;
  const [bx, bz] = [BAY.sea[0] - ax, BAY.sea[1] - az];
  const k = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
  const d = Math.hypot(x - ax - bx * k, z - az - bz * k) - BAY.w;
  return d < BAY.bank ? Math.min(h, h + (BAY.bed - h) * (1 - soft(d / BAY.bank))) : h;
}

// ---- A cast.

/** `cast`: it's on its way out. `wait`: it's out there. `wake`: something's coming. `bite`: now! `pull`: got it, and it's on
    its way up. `miss`: it isn't, and (`why`) what you did. */
export type FishStage = 'cast' | 'wait' | 'wake' | 'bite' | 'pull' | 'miss';
export interface Fish {
  stage: FishStage;
  /** Seconds of it so far; and how long there is of it. */
  t: number;
  dur: number;
  /** Where the float lies; and the way you're facing. */
  x: number;
  z: number;
  yaw: number;
  /** What's coming: where it is, where it set off from, and which way it wanders. */
  wx: number;
  wz: number;
  fromX: number;
  fromZ: number;
  sway: number;
  why?: 'early' | 'late';
  /** What it was (told by whoever's keeping count of what you've got: see runtime.ts). */
  got?: Catch;
  /** How many casts there've been, so that the scene can tell one from the next. */
  n: number;
}
export const CAST = 0.95;
/** How long you've got, once it's under. */
export const BITE = 1.05;
export const PULL = 1.5;
/** From when you can press to cast again; and by when it's in your hands. */
const AGAIN = 1.05;
export const ARRIVES = 0.95;
const MISS = 0.8;

export type FishEvent = 'cast' | 'land' | 'wake' | 'bite' | 'hook' | 'early' | 'late';

/** Out it goes, from there, looking that way: within reach of the end of the dock, wherever they're facing. */
export function castFrom(x: number, z: number, yaw: number, random: () => number, n = 1): Fish {
  const { side } = dockWhere(x, z);
  const off = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(yaw - DOCK_YAW), Math.cos(yaw - DOCK_YAW))));
  // (Turning left's a bigger yaw, and `side` is to the right.)
  const out = DOCK.to + 6 + random() * 1.6;
  const [fx, fz] = dockAt(out, Math.max(-3.2, Math.min(9, side - Math.tan(off) * 7 + (random() - 0.5) * 0.8)));
  return { stage: 'cast', t: 0, dur: CAST, x: fx, z: fz, yaw: Math.atan2(fx - x, fz - z), wx: fx, wz: fz, fromX: fx, fromZ: fz, sway: 1, n };
}

const go = (f: Fish, stage: FishStage, dur: number) => Object.assign(f, { stage, dur, t: 0 });

/** What the button does just now. */
export const pressing = (f: Fish | null): 'cast' | 'wait' | 'pull' | null =>
  !f || again(f) ? 'cast' : f.stage === 'bite' ? 'pull' : f.stage === 'wait' || f.stage === 'wake' || f.stage === 'cast' ? 'wait' : null;
/** (There's no waiting to see it land in your hands: out again, as soon as you like.) */
const again = (f: Fish) => (f.stage === 'pull' && f.t > AGAIN) || (f.stage === 'miss' && f.t > 0.35);

/** The button. (`in`: with the line only lying there, it comes in; `null`: there's nothing to press for, for now.) */
export function press(f: Fish): FishEvent | 'in' | null {
  if (f.stage === 'bite') {
    go(f, 'pull', PULL);
    return 'hook';
  }
  if (f.stage === 'wake') {
    f.why = 'early';
    go(f, 'miss', MISS);
    return 'early';
  }
  if (f.stage === 'wait') return 'in';
  if (again(f)) return 'cast';
  return null;
}

/** On by `dt` seconds. */
export function stepFish(f: Fish, dt: number, lure: number, random: () => number): FishEvent | 'over' | null {
  f.t += dt;
  if (f.stage === 'wake') {
    // Not straight at it: this way and that, with a stop to think about it.
    const k = Math.min(1, f.t / f.dur);
    const left = 1 - soft(k < 0.55 ? k * 1.15 : 0.6325 + Math.max(0, k - 0.68) * 1.1484);
    const [dx, dz] = [f.fromX - f.x, f.fromZ - f.z];
    const w = Math.sin(k * 8.5) * 0.24 * f.sway;
    f.wx = f.x + (dx + dz * w) * left;
    f.wz = f.z + (dz - dx * w) * left;
  }
  if (f.t < f.dur) return null;
  switch (f.stage) {
    case 'cast': {
      const [a, b] = waitFor(lure);
      go(f, 'wait', a + (b - a) * random());
      return 'land';
    }
    case 'wait': {
      // (From somewhere out over the clouds, never from under the dock.)
      const a = DOCK_YAW + (random() - 0.5) * 2.3;
      const d = 6 + random() * 2.5;
      Object.assign(f, { fromX: f.x + Math.sin(a) * d, fromZ: f.z + Math.cos(a) * d, sway: random() < 0.5 ? -1 : 1 });
      f.wx = f.fromX;
      f.wz = f.fromZ;
      go(f, 'wake', 2.3 + random() * 0.9);
      return 'wake';
    }
    case 'wake':
      go(f, 'bite', BITE);
      return 'bite';
    case 'bite':
      f.why = 'late';
      go(f, 'miss', MISS);
      return 'late';
    default:
      return 'over';
  }
}
