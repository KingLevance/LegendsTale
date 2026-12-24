/* Grudgestar: a star of storm that goes round you and takes every blow meant for you. What it's taken is what it's made
   of: the more, the bigger, the further its lightning reaches and the harder it hits; big enough, it draws them in and
   ploughs up whatever it passes over. It drinks mana by its size, and none comes back while it's up: when there's no
   more to give it, it goes off at whatever size it has got to. (sim.ts feeds it, spells7.ts is what it does and how it
   looks.) */

/** What it can hold, in your whole healths. Past that a blow is still stopped; it just grows no more. */
export const GRUDGE_FULL = 5;
/** How big it must be to draw them in, and to break what stands in its way. */
export const GRUDGE_PULLS = 0.9;
export const GRUDGE_BREAKS = 1.2;

export interface Grudge {
  born: number;
  /** What it's worth in damage (the spell's), and what it has taken for you, in your whole healths. */
  pow: number;
  held: number;
  /** How big it is just now (metres from its heart to its skin: it swells to what it holds), and where. */
  r: number;
  a: number;
  x: number;
  y: number;
  z: number;
  /** Which way the camera stands from you (it thins as it passes before the lens). */
  cam: number;
  /** Seconds to its next arc, and to the next time it bites the ground; and how often it has. */
  zap: number;
  bite: number;
  bites: number;
  /** When a blow going into it was last shown. */
  rang: number;
}

/** How big it is, for what it holds. */
export const grudgeSize = (held: number) => 0.35 + 0.7 * Math.sqrt(Math.min(held, GRUDGE_FULL));
/** The mana it drinks a second: so much for every metre of it. */
export const grudgeDrain = (r: number) => 40 * r;
/** Its lightning: how far from its heart, how often, how many at once, and what each is worth of the spell. */
export const grudgeArcs = (r: number) => ({ reach: 6 + 4 * r, every: Math.max(0.28, 0.95 - 0.36 * r), n: 1 + Math.floor(2.4 * r), worth: 0.12 + 0.26 * r });
/** How fast it draws them in, in metres a second. */
export const grudgePull = (r: number) => (r > GRUDGE_PULLS ? 1.2 + 3.4 * (r - GRUDGE_PULLS) : 0);
/** Going off: how far it reaches, and what it's worth of the spell. */
export const grudgeBurst = (g: Pick<Grudge, 'held' | 'r'>) => ({ reach: 4.5 + 4.8 * g.r, worth: 1 + 2.5 * Math.min(g.held, GRUDGE_FULL) });

export const raiseGrudge = (now: number, pow: number, x: number, y: number, z: number, yaw: number): Grudge => ({ born: now, pow, held: 0, r: 0.1, a: yaw, x, y: y + 1.6, z, cam: 0, zap: 0.8, bite: 0, bites: 0, rang: -9 });

/** A moment of it: swelling, and going round you. */
export function moveGrudge(g: Grudge, dt: number, x: number, y: number, z: number, cam: number) {
  g.r += (grudgeSize(g.held) - g.r) * Math.min(1, dt * 5);
  // (Well out from you and in no hurry, so it's there without being in the way of the fight.)
  g.a += (dt * 1.7) / (1 + 0.3 * g.r);
  g.cam = cam;
  const out = 3.6 + 1.5 * g.r;
  // (Up over the lens's way to you, as it goes by between the two.)
  const by = Math.max(0, Math.cos(g.a - cam));
  const k = Math.min(1, dt * 14);
  // (Its whole round set on ahead of you, so it keeps off the lens as well.)
  g.x += (x + Math.sin(g.a) * out - Math.sin(cam) * out * 0.3 - g.x) * k;
  g.z += (z + Math.cos(g.a) * out - Math.cos(cam) * out * 0.3 - g.z) * k;
  g.y += (y + 1.4 + 0.9 * g.r + by * by * (1.7 + 0.9 * g.r) + 0.16 * Math.sin(g.a * 2.3) - g.y) * k;
}
