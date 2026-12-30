/* Choir of Blades, by the clock: when each part of it comes, where every ring opens, and where every sword comes down and when.
   Nothing here draws (props37.ts does, bladechoir.ts tells it what), so the sim and the tests can ask. */

export const CB = {
  lift: 1.15, // their feet leave the ground
  hole: 1.7, // up through the one hole in the storm
  star: 3.3, // a finger held up, and a light at the end of it
  first: 4.7, // one ring; and another
  all: 5.75, // and all of them
  gilt: 7.3,
  near: 7.6, // beside one, as it opens
  out: 8.25, // and what comes out of it
  hang: 9.95, // one out of every ring
  hush: 11.6, // a finger to the lips
  drop: 12.75, // both hands down
  dive: 13.3, // going down with them
  rain: 14.15, // the first of them's in the ground
  low: 15.35, // (seen from in among them)
  last: 16.65, // and the last
  rise: 17.55, // they go up, the outermost first
  made: 19.1, // and are one
  ride: 19.3,
  blow: 20.35,
  still: 20.6,
  land: 21.95, // and whoever began it comes down
  off: 23.0, // the hand closed
  end: 25.0,
};

/** 0..1, always the same for the same one. */
export const lot = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (k: number) => Math.min(1, Math.max(0, k));

// ------------------------------------------------------------------------------------------------------ the rings overhead

export interface Ring {
  /** Across (to the left), up and ahead of whoever's conducting, and how far it is from its middle to its edge. */
  x: number;
  y: number;
  z: number;
  r: number;
  /** When it opens (0..1 of the way through them all). */
  at: number;
}
/** Tier on tier of them from nearly overhead to the edge of the world, each tier further off and lower to the eye. */
export const RINGS: readonly Ring[] = (() => {
  const all: Ring[] = [];
  for (let high = 1.12, row = 0; high > 0.055; row++) {
    const k = 1 - high / 1.12;
    const far = 25 + 125 * k ** 1.7;
    const r = 2.7 + 2.6 * k;
    const apart = (2.45 * r) / (far * Math.max(0.42, Math.cos(high)));
    const n = Math.floor(2.5 / apart);
    for (let j = -n / 2; j <= n / 2; j++) {
      const i = all.length;
      const round = (j + (row % 2) / 2 + 0.42 * (lot(i, 1) - 0.5)) * apart;
      const up = high + (lot(i, 2) - 0.5) * 0.5 * (r / far);
      const flat = Math.cos(up) * far;
      all.push({ x: Math.sin(round) * flat, y: Math.sin(up) * far, z: Math.cos(round) * flat, r: r * (0.82 + 0.36 * lot(i, 3)), at: 0.12 + 0.55 * lot(i, 4) ** 0.8 + 0.33 * Math.abs(round) / 1.3 });
    }
    high -= (1.75 * r * (0.3 + 0.85 * Math.sin(high))) / far;
  }
  // (The first few, one at a time, where they're being looked for.)
  const seen = all.map((o, i) => [Math.abs(o.x) / o.z + 0.8 * Math.abs(o.y / Math.hypot(o.x, o.z) - 0.85), i]).sort((a, b) => a[0] - b[0]);
  [0, 5, 9, 16].forEach((s, i) => Object.assign(all[seen[s][1]], { at: 0.025 * i, r: 5.4 }));
  return all;
})();

// ------------------------------------------------------------------------------------------------------ where they come down

export interface Fallen {
  /** From the middle of them, along and across. */
  x: number;
  z: number;
  /** Seconds after the first of them lands. */
  at: number;
  /** How tall, how it's turned, and which way it leans and how much. */
  tall: number;
  yaw: number;
  tip: number;
  /** Which ring it's in: 0 the one round their feet; the last, only strays. */
  ring: number;
}
/** How long it takes them to walk in from the furthest to the nearest. */
export const WALK = CB.last - CB.rain;
const ROUND = [3.9, 6.2, 8.9, 12, 15.4, 19] as const;
const IN_RING = [11, 15, 20, 25, 29, 33] as const;
const STRAYS = 110;
/** How near their feet the nearest of them stand: whoever's caught is backed up inside this. */
export const PEN = ROUND[0];
export const FALLEN: readonly Fallen[] = (() => {
  const all: Fallen[] = [];
  const put = (a: number, r: number, ring: number) => {
    const i = all.length;
    const at = WALK * clamp(1 - (r - PEN) / 30) ** 1.15;
    // (Never quite in time with one another; but the ones round their feet last, and together.)
    all.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, at: ring === 0 ? WALK - 0.5 * lot(i, 5) : Math.min(WALK - 0.34, Math.max(0, at + 0.34 * (lot(i, 5) - 0.7))), tall: (ring ? 3 : 2.7) + 1.1 * lot(i, 6), yaw: lot(i, 7) * 6.3, tip: 0.05 + 0.16 * lot(i, 8), ring });
  };
  ROUND.forEach((r, ring) => {
    for (let j = 0; j < IN_RING[ring]; j++) put(((j + 0.5 * (ring % 2) + 0.5 * (lot(j, 10 + ring) - 0.5)) / IN_RING[ring]) * Math.PI * 2, r + 0.9 * (lot(j, 20 + ring) - 0.5), ring);
  });
  for (let j = 0; j < STRAYS; j++) put(lot(j, 31) * Math.PI * 2, 20.5 + 17 * lot(j, 32), ROUND.length);
  all[all.length - 1].at = 0;
  return all;
})();
/** When the ones that land among whoever's caught do: every one of them's a blow. */
export const STRIKES: readonly number[] = FALLEN.filter((f) => f.ring === 0).map((f) => f.at).sort((a, b) => a - b);
/** They go up again a ring at a time, the outermost first, this long after one another. */
export const EACH = 0.09;
/** When a ring of them does, from CB.rise. */
export const upAt = (ring: number) => EACH * (ROUND.length - ring);

// ------------------------------------------------------------------------------------------------------ and the last of them

/** How long it is, how deep its point goes, and which way it stands: that much back toward whoever sent it, that much to their left,
    and that much up. (Over to the side, so that from behind them all of it's seen.) */
export const GREAT = { long: 31, deep: 3.6, along: -0.12, side: 0.455, up: 0.882 };
/** Where its point is `k` of the way down (0..1), along the way they face, to their left, and up from the ground. (It goes through at
    the height of somebody's middle, wherever it's come from.) */
export const pointAt = (k: number, from = 56) => {
  const back = from * (1 - k) - 1.3 - GREAT.deep;
  return { d: back * GREAT.along, e: back * GREAT.side, y: 1.3 + back * GREAT.up };
};
