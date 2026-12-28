/* Lattice Ward: a shield of hexagons, yours and the enemy mages'. What it's made of and how it wears; sim.ts says when
   something strikes it, spells5.ts what that sets off, and latticeview.ts draws it.

   Yours: a plate of it snaps into place on whichever side a blow comes from. Each plate takes so much and no more: heavy
   blows wear it faster, and once it goes that side stands open for a while. Held, the plates close into a ball round you
   and whoever stands by you: nothing gets in, but every second of it (and every blow) is paid for in mana. A blow that
   lands just as you cast it is thrown back.

   Theirs: one plate, which its mage keeps turned toward whoever is the greatest threat, but only so fast. Light blows
   hardly mark it; a heavy one breaks it, or you can be round the side before it comes about. */

/** How long it's up after a tap; and how soon after the cast a blow must land to be thrown back. */
export const LATTICE_TIME = 6;
export const PERFECT = 0.3;
/** Held this long past the cast, it starts to close; and how long that takes. */
export const HOLD_AFTER = 0.22;
const SHUT_TIME = 0.35;
/** The ball: how far out it stands, the mana it drinks a second, and what a blow a plate would be worth costs on top. */
export const BALL = 3.2;
/** (Its middle, above your feet.) */
export const BALL_UP = 1;
export const BALL_DRAIN = 13;
const BALL_COST = 12;
/** How far out the plates stand. */
export const PLATE_OUT = 1.45;
/** A plate covers what comes within this far either side of it (radians); broken, its side is open this long. */
const PLATE_HALF = 0.75;
const OPEN_TIME = 2.5;
/** What a heavy blow (a champion's, a warlord's, or a soldier's big one) does to a plate, for its harm. */
const HEAVY_WEAR = 1.6;

export interface Plate {
  yaw: number;
  hp: number;
  max: number;
  /** When (sim time) it came, was last struck, and broke (-1: it hasn't); and whether it went as shards at someone. */
  born: number;
  hit: number;
  broke: number;
  thrown?: boolean;
  /** How hard the last blow on it was (0..1). */
  force: number;
}
/** A blow on the ball: which way it came from, when, and how hard. */
export interface Knock {
  yaw: number;
  at: number;
  force: number;
}
export interface Lattice {
  /** When it was cast, and how long it has left (it waits while it's held shut). */
  cast: number;
  left: number;
  held: boolean;
  /** How far the ball has closed, 0..1. */
  shut: number;
  /** What each plate can take. */
  worth: number;
  plates: Plate[];
  knocks: Knock[];
  /** When a blow on it was last heard. */
  rang?: number;
  /** Over: when, and whether it broke (it's kept a moment, to be seen going). */
  over?: number;
  broken?: boolean;
}

export const angleTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function raiseLattice(now: number, worth: number): Lattice {
  return { cast: now, left: LATTICE_TIME, held: false, shut: 0, worth, plates: [], knocks: [] };
}
/** Up, and stopping things. */
export const latticeUp = (l: Lattice | null | undefined): l is Lattice => !!l && l.over === undefined;
/** Closed far enough to count as a ball. */
export const isShut = (l: Lattice | null | undefined): boolean => latticeUp(l) && l.shut > 0.6;

export type Caught = { how: 'plate' | 'ball' | 'perfect' | 'broke' | 'open'; through: number; cost: number; plate?: Plate };

/** A blow of `amount` from that side: what became of it, how much still gets through, and what it cost in mana. */
export function takeBlow(l: Lattice, now: number, yaw: number, amount: number, heavy: boolean): Caught {
  const force = Math.min(1, (amount / l.worth) * (heavy ? HEAVY_WEAR : 1) * 1.6);
  if (isShut(l)) {
    l.knocks.push({ yaw, at: now, force });
    if (l.knocks.length > 4) l.knocks.shift();
    return { how: 'ball', through: 0, cost: (amount / l.worth) * BALL_COST };
  }
  // (The nearest plate to that side, if there is one: whole, or broken lately.)
  let near: Plate | undefined;
  for (const q of l.plates) if (Math.abs(angleTo(q.yaw, yaw)) < PLATE_HALF && (q.broke < 0 || now - q.broke < OPEN_TIME)) if (!near || Math.abs(angleTo(q.yaw, yaw)) < Math.abs(angleTo(near.yaw, yaw))) near = q;
  if (near && near.broke >= 0 && !near.thrown) return { how: 'open', through: amount, cost: 0 };
  let plate = near && near.broke < 0 ? near : undefined;
  if (!plate) {
    plate = { yaw, hp: l.worth, max: l.worth, born: now, hit: now, broke: -1, force };
    l.plates.push(plate);
    if (l.plates.length > 8) l.plates.shift();
  }
  plate.hit = now;
  plate.force = force;
  if (now - l.cast <= PERFECT) {
    plate.broke = now;
    plate.thrown = true;
    return { how: 'perfect', through: 0, cost: 0, plate };
  }
  const wear = amount * (heavy ? HEAVY_WEAR : 1);
  if (wear < plate.hp) {
    plate.hp -= wear;
    return { how: 'plate', through: 0, cost: 0, plate };
  }
  const through = ((wear - plate.hp) / wear) * amount * 0.6;
  plate.hp = 0;
  plate.broke = now;
  return { how: 'broke', through, cost: 0, plate };
}

/** A moment of it passing. `held`: the spell's button is down. */
export function stepLattice(l: Lattice, now: number, dt: number, held: boolean) {
  if (l.over !== undefined) return;
  l.held = held && now - l.cast >= HOLD_AFTER;
  l.shut = Math.max(0, Math.min(1, l.shut + (l.held ? dt : -dt * 1.4) / SHUT_TIME));
  if (!l.held) l.left -= dt;
  if (l.left <= 0 && l.shut === 0) l.over = now;
}
export function endLattice(l: Lattice, now: number, broken: boolean) {
  l.over = now;
  l.broken = broken;
  l.held = false;
}

/** An enemy mage's plate. */
export interface Screen {
  yaw: number;
  hp: number;
  max: number;
  /** When it was last struck (and how hard), when it broke, and when it's whole again. */
  hit: number;
  force: number;
  broke: number;
  back: number;
}
/** What it can take, as a share of the mage's own health; how much of a light blow (or a heavy one) tells on it; how
    fast it comes about (radians a second: you can be round it quicker), how much of the way round it covers, and how
    long it takes to come back. */
const SCREEN_WORTH = 0.35;
const LIGHT_WEAR = 0.3;
const SCREEN_HEAVY = 3;
const SCREEN_TURN = 1.3;
const SCREEN_HALF = 1.15;
export const SCREEN_BACK = 7;

export const makeScreen = (health: number, yaw: number): Screen => ({ yaw, hp: health * SCREEN_WORTH, max: health * SCREEN_WORTH, hit: -9, force: 0, broke: -9, back: -9 });
export const screenUp = (s: Screen, now: number) => now >= s.back;
export function turnScreen(s: Screen, toward: number, dt: number) {
  const d = angleTo(s.yaw, toward);
  s.yaw += Math.max(-SCREEN_TURN * dt, Math.min(SCREEN_TURN * dt, d));
}
/** A blow on it from that side (none given: from wherever it's facing). Null: it isn't in the way. */
export function strikeScreen(s: Screen, now: number, amount: number, weight: 'light' | 'heavy' | 'even', yaw?: number): { through: number; broke: boolean } | null {
  if (!screenUp(s, now)) return null;
  if (yaw !== undefined && Math.abs(angleTo(s.yaw, yaw)) > SCREEN_HALF) return null;
  const k = weight === 'heavy' ? SCREEN_HEAVY : weight === 'even' ? 1 : LIGHT_WEAR;
  const wear = amount * k;
  s.hit = now;
  s.force = Math.min(1, (wear / s.max) * 1.5);
  if (wear < s.hp) {
    s.hp -= wear;
    return { through: 0, broke: false };
  }
  const through = (wear - s.hp) / k;
  s.hp = s.max;
  s.broke = now;
  s.back = now + SCREEN_BACK;
  return { through, broke: true };
}
