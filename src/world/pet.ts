/* The pet that's with you: where it goes, what it does when there's nothing doing, and how it fights. (What each does for you
   is said in engine/pets.ts, to be read by whoever has it: this is that, done.) sim.ts gives it hands (`PetKit`); what's seen
   of its magic is in petacts.ts, and of itself in petlook.ts, petway.ts and petbones.ts.

   In a fight it has a body among the others, that can be struck, frozen and thrown about (`body`). It's never killed: it's
   knocked out for a while. What it does to anybody counts as yours, but doesn't fill your special move's meter. */
import { PET_AGES, PET_ELEMENT, PET_SIZE, type PetAge, type PetKind } from '../engine/pets';
import type { Element } from '../engine/types';
import type { DeedId } from './deeds';
import type { ActId } from './petway';
import type { Unit } from './sim';

export interface Mate {
  kind: PetKind;
  age: PetAge;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  turning: number;
  /** How far off the ground, for those that fly. */
  high: number;
  /** Turned to look at something: round to its left, and down. */
  look: number;
  nod: number;
  /** What it's doing, and how many things it's done (so the same thing twice is seen to be). */
  act: ActId | null;
  acts: number;
  /** Which beat of the moment it begins with. */
  from: number;
  actLeft: number;
  body: Unit | null;
  /** It isn't with you yet, or it's gone into the shadows. */
  hidden: boolean;
  out: number;
  /** Till its next blow, and the next of each of what it can do. */
  hit: number;
  gift: number;
  great: number;
  /** Seconds left of: growling; its gale; a roll, and which way; and a tale of those it's rolled over. */
  growl: number;
  gale: number;
  rolls: number;
  bowled: Set<number>;
  saved: boolean;
  shelled: number;
  sore: number;
  hp: number;
  /** With nothing to do: how long you've been stood there, and what it's at with you. */
  still: number;
  moment: Moment | null;
  beat: number;
  t: number;
  turn: number;
  /** What you're doing about it; and whether you're looking at it. */
  you: DeedId | null;
  watched: boolean;
  next: number;
  /** Waiting to be made friends with: it stays where it is. */
  stays?: boolean;
  lent?: { own: object; key: number; stats: object };
}

export interface Beat {
  /** How long; how it's set, and what you do. */
  for: number;
  act?: ActId;
  you?: DeedId;
  /** Where from you: ahead, and to the right (it goes there first). Or round and round you, this far out. */
  at?: [number, number];
  round?: number;
  high?: number;
  /** Which way it faces: at you, if not said. */
  face?: 'you' | 'away' | 'along';
  sound?: string;
  glow?: true;
}
export type Moment = Beat[];

export interface PetKit {
  move(m: { x: number; z: number }, dx: number, dz: number, r: number): void;
  ground(x: number, z: number): number;
  spot(x: number, z: number): { x: number; z: number };
  foes(x: number, z: number, r: number): Unit[];
  /** Who you're locked on to, or fighting. */
  yours(): Unit | null;
  act(id: string, element: Element, o: { x: number; y: number; z: number; yaw?: number; pow: number; rad?: number; count?: number; targets?: Unit[] }): void;
  lure(u: Unit, by: Unit): void;
  shield(share: number): void;
  mana(share: number, cool: number): void;
  heal(share: number, r: number): void;
  sound(id: string, x: number, z: number, vol: number): void;
  random(): number;
  /** It's been knocked out. */
  fell(): void;
}
export interface You {
  x: number;
  y: number;
  z: number;
  yaw: number;
  moving: boolean;
  /** Up and about: not down, and not in the middle of a portal. */
  here: boolean;
  /** Something you're both watching (a float, off the end of a dock); and it's just come good. */
  eyes?: { x: number; z: number; joy: boolean };
  hp: number;
  /** What a blow of yours is worth. */
  pow: number;
}

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const stage = (m: Pick<Mate, 'age'>) => PET_AGES.indexOf(m.age);
export const petSize = (m: Pick<Mate, 'kind' | 'age'>) => PET_SIZE[m.kind][stage(m)];
export const flies = (k: PetKind) => k === 'skyray' || k === 'windsprite' || k === 'starowl';
const FLOATS: Partial<Record<PetKind, [number, number, number]>> = { skyray: [1, 1.5, 2.3], windsprite: [0.8, 0.8, 0.7], starowl: [1, 1.15, 1.3] };
/** How high it flies, if it does. */
export const cruise = (m: Mate) => FLOATS[m.kind]?.[stage(m)] ?? 0;
/** Its share of your health; and how long it's out for. */
export const PET_HP = [0.6, 0.9, 1.3];
export const OUT_FOR = 20;
/** How near it stays to you when it's going for somebody. */
const LEASH = 17;

export function makeMate(kind: PetKind, age: PetAge, x: number, z: number): Mate {
  return {
    kind, age, x, y: 0, z, yaw: 0, speed: 0, turning: 0, high: 0, look: 0, nod: 0, act: null, acts: 0, from: 0, actLeft: 0, body: null, hidden: true, out: 0,
    hit: 1, gift: 3, great: 6, growl: 0, gale: 0, rolls: 0, bowled: new Set(), saved: false, shelled: 0, sore: 0, hp: 0, still: 0, moment: null, beat: 0, t: 0, turn: 0, you: null, watched: false, next: 5,
  };
}

const LASTS: Partial<Record<ActId, number>> = { shake: 1.1, stretch: 2.4, sniff: 2.6, scratch: 2.2, roll: 2.6, nudge: 1.5, petted: 3.6, bow: 3.4, eat: 1.8, joy: 1.2, strike: 0.7, call: 1.3, hurt: 0.4 };
export function doing(m: Mate, act: ActId | null) {
  if (act === m.act && (act === null || LASTS[act] === undefined)) return;
  m.act = act;
  m.acts++;
  m.actLeft = act ? (LASTS[act] ?? Infinity) : 0;
}

/** Off to somewhere: turned toward it, and as fast as there's need of. Says how far there is to go. */
export function go(m: Mate, kit: PetKit, x: number, z: number, stop: number, dt: number, top = 10.5) {
  const [dx, dz] = [x - m.x, z - m.z];
  const d = Math.hypot(dx, dz);
  const want = d > stop ? Math.min(top, 1.2 + (d - stop) * 2.6) : 0;
  let v = want;
  if (want > 0) {
    face(m, Math.atan2(dx, dz), dt, 9);
    v *= Math.max(0.15, Math.cos(Math.min(1.4, Math.abs(wrap(Math.atan2(dx, dz) - m.yaw)))));
  }
  m.speed += (v - m.speed) * (1 - Math.exp(-(v > m.speed ? 7 : 11) * dt));
  if (m.speed < 0.05) m.speed = 0;
  if (m.speed > 0) kit.move(m, Math.sin(m.yaw) * m.speed * dt, Math.cos(m.yaw) * m.speed * dt, Math.min(0.7, 0.3 + petSize(m) * 0.18));
  return d;
}
export function face(m: Mate, yaw: number, dt: number, rate = 6) {
  const by = wrap(yaw - m.yaw) * (1 - Math.exp(-rate * dt));
  m.yaw += by;
  m.turning = dt > 0 ? by / dt : 0;
}
const beside = (m: Mate, you: You) => {
  const far = 1.3 + petSize(m) * 0.55;
  const a = you.yaw + 2.2;
  return { x: you.x + Math.sin(a) * far, z: you.z + Math.cos(a) * far };
};
/** There, all at once, in a puff of its own magic. */
function appear(m: Mate, kit: PetKit, x: number, z: number) {
  const s = kit.spot(x, z);
  Object.assign(m, { x: s.x, z: s.z, y: kit.ground(s.x, s.z), hidden: false, speed: 0 });
  kit.act('pet.come', PET_ELEMENT[m.kind], { x: s.x, y: m.y, z: s.z, pow: 0, rad: petSize(m) });
}

/** A moment of it. */
export function stepMate(m: Mate, kit: PetKit, you: You, dt: number, fighting: boolean, won: boolean) {
  const b = m.body;
  if (b) Object.assign(m, { x: b.x, z: b.z });
  m.turning = 0;
  if ((m.actLeft -= dt) <= 0) m.act = null;
  for (const k of ['hit', 'gift', 'great', 'growl', 'gale', 'shelled'] as const) m[k] = Math.max(0, m[k] - dt);
  if (m.stays) waits(m, you, dt);
  else if (b && b.state === 'dead') lies(m, kit, dt);
  else if (m.hidden) {
    // (It comes when you've got your feet on the ground.)
    if (you.here && (m.t += dt) > 0.6) {
      const at = beside(m, you);
      appear(m, kit, at.x, at.z);
      m.t = 0;
      if (b) m.gift = 2;
    }
  } else if (b && fighting) fights(m, b, kit, you, dt);
  else idles(m, kit, you, dt, won);
  // Up, or down, to where it flies.
  const up = b && b.state === 'dead' ? 0 : m.moment?.[m.beat]?.high ?? (m.kind === 'starowl' && !fighting && m.speed < 0.6 ? 0 : cruise(m));
  m.high += (up - m.high) * (1 - Math.exp(-3.5 * dt));
  m.y = kit.ground(m.x, m.z);
  if (b) {
    b.moving = m.speed > 0.3;
    Object.assign(b, { x: m.x, z: m.z, y: m.y + b.air, yaw: m.yaw });
  }
}

/** Sat where it's to be found, watching you come. */
function waits(m: Mate, you: You, dt: number) {
  m.hidden = false;
  const d = Math.hypot(you.x - m.x, you.z - m.z);
  const to = Math.atan2(you.x - m.x, you.z - m.z);
  if (d < 9) face(m, to, dt, 3);
  if (!m.act) doing(m, d < 9 ? 'sit' : (m.next -= dt) < 0 ? ((m.next = 7), 'sniff') : 'sit');
}
function lies(m: Mate, kit: PetKit, dt: number) {
  const b = m.body!;
  if (m.act !== 'faint') {
    doing(m, 'faint');
    m.out = OUT_FOR;
    m.speed = m.rolls = m.growl = m.gale = 0;
    kit.sound('poof', m.x, m.z, 0.8);
    kit.fell();
  }
  if ((m.out -= dt) > 0) return;
  // Up again, a bit wobbly.
  Object.assign(b, { state: 'move', hp: b.maxHp * 0.6, stun: 0, frozen: 0, down: 0, timer: 0, burn: 0 });
  doing(m, 'shake');
  kit.act('pet.come', PET_ELEMENT[m.kind], { x: m.x, y: m.y, z: m.z, pow: 0, rad: petSize(m) });
}

// ---------------------------------------------------------------------------------------------------------- in a fight

/** How often each strikes, how far it reaches, and what for (in blows of yours), at each age. */
const BLOWS: Record<PetKind, { every: [number, number, number]; reach: number; worth: [number, number, number] }> = {
  emberbear: { every: [1.6, 1.5, 1.4], reach: 0, worth: [0.5, 0.75, 1.15] },
  rimehare: { every: [1.5, 1.35, 1.2], reach: 0, worth: [0.4, 0.6, 0.9] },
  slatepangolin: { every: [1.8, 1.7, 1.6], reach: 0, worth: [0.4, 0.6, 0.9] },
  umbercat: { every: [4.6, 3.6, 3.2], reach: 12, worth: [1.6, 2.2, 2] },
  skyray: { every: [2.4, 2.2, 2], reach: 13, worth: [0.3, 0.34, 0.42] },
  starowl: { every: [2.2, 2, 1.8], reach: 13, worth: [0.45, 0.65, 0.95] },
  dawnfawn: { every: [2.6, 2.4, 2.2], reach: 11, worth: [0.4, 0.55, 0.8] },
  windsprite: { every: [1.3, 1.15, 1], reach: 9, worth: [0.4, 0.38, 0.4] },
};
/** How far the hare's thump goes, at each age (she's not up to it as a baby). */
export const THUMPS = [0, 4.5, 9] as const;

function fights(m: Mate, b: Unit, kit: PetKit, you: You, dt: number) {
  const n = stage(m);
  const el = PET_ELEMENT[m.kind];
  const at = (o: { x: number; y: number; z: number }, more: Partial<Parameters<PetKit['act']>[2]> = {}) => ({ x: o.x, y: o.y, z: o.z, yaw: m.yaw, pow: 0, rad: petSize(m), ...more });
  m.moment = null;
  m.you = null;
  m.watched = false;
  // (Struck: it shows; and left alone a while, it mends.)
  if (b.hp < m.hp - b.maxHp * 0.02) {
    m.sore = 4;
    if (!m.act) doing(m, 'hurt');
  }
  if ((m.sore -= dt) < 0) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.05 * dt);
  m.hp = b.hp;
  if (b.air > 0 || b.stun > 0 || (b.frozen ?? 0) > 0 || b.down > 0) {
    m.speed = 0;
    return;
  }
  const away = Math.hypot(you.x - m.x, you.z - m.z);
  if (you.here && away > 30) {
    const s = beside(m, you);
    return appear(m, kit, s.x, s.z);
  }
  if (m.rolls > 0) return rolling(m, kit, you, dt);

  // What it does for you, whoever it's after.
  const near = kit.foes(m.x, m.z, 14);
  const busy = near.length > 0;
  // (Somebody worth a crowd counts as one: on the King's Stair there's nobody else.)
  const many = near.reduce((k, u) => k + (u.def.kind === 'boss' ? 3 : 1), 0);
  if (m.kind === 'slatepangolin' && you.here) {
    const worse = n > 0 && you.hp < 0.35 && m.shelled <= 0;
    if (worse) m.shelled = 30;
    if (worse || (m.gift <= 0 && busy)) {
      if (!worse) m.gift = 14;
      doing(m, 'call');
      kit.shield(n ? 0.24 : 0.12);
      kit.act('pet.shell', el, at(m));
    }
  } else if (m.kind === 'starowl' && you.here && m.gift <= 0 && busy) {
    m.gift = [8, 7, 6][n];
    doing(m, 'call');
    kit.mana([0.1, 0.13, 0.16][n], n ? 1 : 0);
    kit.act('pet.gift', el, at(m, { count: n }));
  } else if (m.kind === 'dawnfawn' && you.here && m.gift <= 0 && (you.hp < 0.92 || !busy)) {
    m.gift = [7, 6.5, 6][n];
    if (you.hp < 0.99) {
      doing(m, 'call');
      kit.heal([0.045, 0.075, 0.1][n], n ? 11 : 0);
      kit.act('pet.gift', el, at(m, { count: n }));
    }
  } else if (m.kind === 'emberbear' && m.gift <= 0 && kit.foes(m.x, m.z, 11).length > 1) {
    m.gift = 11;
    m.growl = 5.5;
    doing(m, 'call');
    kit.act('pet.growl', el, at(m, { rad: 11 }));
    for (const u of kit.foes(m.x, m.z, 11)) kit.lure(u, b);
  }
  const knot = (x: number, z: number, r: number) => kit.foes(x, z, r).reduce((k, u) => k + (u.def.kind === 'boss' ? 3 : 1), 0);
  // ...and the greatest of what it can do.
  if (m.great <= 0 && busy && !m.act) {
    const pow = you.pow;
    if (m.kind === 'emberbear' && n === 2 && knot(m.x, m.z, 5) > 1) {
      m.great = 9;
      doing(m, 'strike');
      kit.act('pet.stamp', el, at(m, { pow: pow * 1.5, rad: 5.5 }));
    } else if (m.kind === 'rimehare' && n > 0 && knot(m.x, m.z, 4) > 1) {
      m.great = 10;
      doing(m, 'strike');
      kit.act('pet.thump', el, at(m, { pow: pow * (n === 2 ? 0.9 : 0.25), rad: THUMPS[n], count: n === 2 ? 2.4 : 1.6 }));
    } else if (m.kind === 'skyray' && n === 2 && many > 2) {
      m.great = 12;
      doing(m, 'call');
      kit.act('pet.dive', el, at(near[0], { pow: pow * 0.95, targets: near.slice(0, 7) }));
    } else if (m.kind === 'starowl' && n === 2) {
      m.great = 11;
      doing(m, 'call');
      kit.act('pet.stars', el, at(near[0], { pow: pow * 0.95, targets: near.slice(0, 5) }));
    } else if (m.kind === 'slatepangolin' && n === 2 && near[0]) {
      m.great = 9;
      m.rolls = 1.5;
      m.bowled.clear();
      m.yaw = Math.atan2(near[0].x - m.x, near[0].z - m.z);
      doing(m, 'roll');
      return;
    } else if (m.kind === 'windsprite' && n === 2 && m.gale <= 0 && many > 2) {
      m.great = 24;
      m.gale = 8;
      // (Her whirlwind waits till they're down.)
      m.gift = Math.max(m.gift, 5);
      doing(m, 'call');
      kit.act('pet.gale', el, at(near[0], { pow: pow * 1.6, rad: 10 }));
    }
  }
  if (m.kind === 'windsprite' && n > 0 && m.gift <= 0 && many > 2) {
    m.gift = 11;
    doing(m, 'call');
    const mark = kit.yours() ?? near[0];
    kit.act('pet.whirl', el, at(mark, { pow: you.pow * (n === 2 ? 1.1 : 0.8), rad: 9 }));
  }

  // Whoever it's after: who you're after, if they're near enough; or the nearest.
  const mine = kit.yours();
  const by = m.kind === 'windsprite' || m.kind === 'dawnfawn' || m.kind === 'starowl' ? you : m;
  const foe = mine && Math.hypot(mine.x - you.x, mine.z - you.z) < LEASH ? mine : kit.foes(by.x, by.z, 14).find((u) => Math.hypot(u.x - you.x, u.z - you.z) < LEASH);
  const blow = BLOWS[m.kind];
  if (!foe) {
    const s = beside(m, you);
    go(m, kit, s.x, s.z, 1, dt);
    return;
  }
  const d = Math.hypot(foe.x - m.x, foe.z - m.z);
  const reach = blow.reach || 0.7 + petSize(m) * 0.5 + foe.def.scale * 0.5;
  if (blow.reach) {
    // (At your side, and from there.)
    const s = beside(m, you);
    if (go(m, kit, s.x, s.z, m.kind === 'umbercat' ? 4 : 1.6, dt) < 4) face(m, Math.atan2(foe.x - m.x, foe.z - m.z), dt);
  } else if (d > reach) go(m, kit, foe.x, foe.z, reach * 0.8, dt);
  else {
    m.speed *= Math.exp(-12 * dt);
    face(m, Math.atan2(foe.x - m.x, foe.z - m.z), dt, 10);
  }
  if (m.hit > 0 || d > reach || (m.act && m.act !== 'hurt')) return;
  m.hit = blow.every[n] * (0.9 + kit.random() * 0.2);
  const pow = you.pow * blow.worth[n];
  const round = (k: number, r: number) => [foe, ...kit.foes(foe.x, foe.z, r).filter((u) => u !== foe)].slice(0, k);
  doing(m, 'strike');
  if (m.kind === 'skyray') kit.act('pet.zap', el, at({ ...m, y: m.y + m.high }, { pow, count: n ? 0.7 : 0, targets: round([3, 5, 5][n], 9) }));
  else if (m.kind === 'windsprite') kit.act('pet.cuts', el, at({ ...m, y: m.y + m.high }, { pow, targets: round([1, 2, 3][n], 6) }));
  else if (m.kind === 'umbercat') {
    kit.act('pet.pounce', el, at(m, { pow, targets: round(n === 2 ? 3 : 1, 9) }));
    // (He comes out behind whoever it was.)
    const s = kit.spot(foe.x - Math.sin(foe.yaw) * 1.2, foe.z - Math.cos(foe.yaw) * 1.2);
    Object.assign(m, { x: s.x, z: s.z, yaw: foe.yaw, speed: 0 });
  } else if (blow.reach) kit.act('pet.bolt', el, at({ ...m, y: m.y + m.high }, { pow, targets: [foe] }));
  else {
    // The bear's paws, once he's grown into them; the hare's kick, now and then.
    const cold = m.kind === 'rimehare' && m.gift <= 0;
    if (cold) m.gift = 6;
    kit.act('pet.paw', el, at(m, { pow, count: cold ? 2 : m.kind === 'emberbear' && n ? 0.8 : 0, targets: [foe] }));
  }
}
/** Curled up, and off through the lot of them. */
function rolling(m: Mate, kit: PetKit, you: You, dt: number) {
  m.rolls -= dt;
  m.speed = 13;
  if (!m.act) doing(m, 'roll');
  kit.move(m, Math.sin(m.yaw) * m.speed * dt, Math.cos(m.yaw) * m.speed * dt, 0.6);
  for (const u of kit.foes(m.x, m.z, 1.5)) {
    if (m.bowled.has(u.uid)) continue;
    m.bowled.add(u.uid);
    kit.act('pet.bowl', 'earth', { x: m.x, y: m.y, z: m.z, yaw: m.yaw, pow: you.pow * 1.5, targets: [u] });
  }
  if (Math.hypot(you.x - m.x, you.z - m.z) > LEASH) m.rolls = 0;
  if (m.rolls <= 0) doing(m, 'shake');
}
/** What having her near does for you: faster; and harder, while her gale's blowing. */
export function lentBy(m: Mate, you: { x: number; z: number }): { fast: number; quick: number; hard: number } | null {
  if (m.kind !== 'windsprite' || !m.body || m.hidden || m.body.state === 'dead' || Math.hypot(m.x - you.x, m.z - you.z) > 20) return null;
  const n = stage(m);
  return { fast: [1.08, 1.12, 1.16][n], quick: [1.08, 1.12, 1.16][n], hard: m.gale > 0 ? 1.2 : 1 };
}
/** You'd have fallen: she won't have it. (Once.) */
export function savedBy(m: Mate): boolean {
  if (m.kind !== 'dawnfawn' || m.age !== 'adult' || m.saved || m.hidden || !m.body || m.body.state === 'dead') return false;
  return (m.saved = true);
}

// ------------------------------------------------------------------------------------------------- with nothing to do

const NEAR = 1.1;
/** What there is to do with each of them, when you've been standing about for a bit (or when you ask for it). `s`: how
    big it is; `n`: how old. */
export const MOMENTS: Record<PetKind, (s: number, n: number) => Moment[]> = {
  // Bumps you to be rubbed behind the ears; then he's down, and that's that.
  emberbear: (s, n) => [
    [{ for: 1.4, at: [NEAR + s * 0.35, 0], act: 'nudge', you: n === 2 ? 'staggered' : undefined, sound: 'rumble' }, { for: 3.6, act: 'petted', you: n ? 'pat' : 'patLow', glow: true }, { for: 5, act: 'lie', you: undefined }],
    [{ for: 3, at: [1.5 + s * 0.4, 0.5], act: 'stretch' }, { for: 2.6, act: 'roll' }, { for: 2.4, act: 'lie', you: 'patLow' }],
  ],
  // A thump, to be noticed; and she leans into your hand.
  rimehare: (s, n) => [
    [{ for: 1.2, at: [NEAR + s * 0.3, 0], act: 'strike', sound: 'tap' }, { for: 3.6, act: 'petted', you: n === 2 ? 'pat' : 'patLow', glow: true }, { for: 2.2, act: 'scratch' }],
    [{ for: 1.2, at: [1.8, 0.6], act: 'joy' }, { for: 1.2, round: 2.2, face: 'along' }, { for: 2.6, at: [NEAR + s * 0.3, 0], act: 'sniff', you: 'patLow' }],
  ],
  // Over your head and round; then down, for his belly rubbed. It bites, a bit.
  skyray: () => [
    [{ for: 5, round: 2.4, high: 2.7, face: 'along' }, { for: 3.4, at: [NEAR, 0], high: 1.25, act: 'petted', you: 'pat' }, { for: 0.9, act: 'joy', you: 'zapped', sound: 'cast_lightning', glow: true, high: 1.5 }],
  ],
  // Down onto your arm. Her head goes all the way round.
  starowl: (s, n) => [
    [{ for: 2, at: n === 2 ? [0.95, -0.85] : [0.62, -0.42], high: 1.32 - s * 0.05, you: 'perch', face: 'you' }, { for: 2.6, high: 1.32 - s * 0.05, act: 'sniff', you: 'perch' }, { for: 3.6, high: 1.32 - s * 0.05, act: 'petted', you: 'perch', glow: true }],
    ...(n ? [[{ for: 4.5, round: 2.4, high: 2.2, face: 'along' as const }, { for: 2.4, at: [1.3, 0.3] as [number, number], high: 0, act: 'shake' as const }]] : []),
  ],
  // Rolls into your foot, and gets a nudge back.
  slatepangolin: (s, n) => [
    [{ for: 1.6, at: [NEAR, 0.1], act: 'roll', you: 'patLow', sound: 'tap' }, { for: 1.5, act: 'nudge', you: n === 2 ? 'staggered' : undefined }, { for: 3.6, act: 'petted', you: n === 2 ? 'pat' : 'patLow', glow: true }],
    [{ for: 2.6, at: [1.6, 0.6], act: 'sniff' }, { for: 1.1, act: 'shake' }],
  ],
  // Round your legs, and then he's never seen you before in his life. Then he's back.
  umbercat: (s, n) => [
    [{ for: 4, round: 0.75, face: 'along' }, { for: 3, at: [2.2, 0.8], act: 'sit', face: 'away' }, { for: 3.6, at: [NEAR, 0], act: 'petted', you: n === 2 ? 'pat' : 'patLow', glow: true }],
    [{ for: 2.4, at: [1.5, 0.5], act: 'stretch', face: 'away' }, { for: 4.5, act: 'sleep', face: 'away' }],
  ],
  // She bows; you bow. Then her forehead to yours.
  dawnfawn: (s, n) => [
    [{ for: 3.4, at: [1.7 + s * 0.4, 0], act: 'bow', you: 'bow' }, { for: 3.6, at: [0.75 + s * 0.32, 0], act: 'petted', you: n === 2 ? 'brow2' : 'patLow', glow: true, sound: 'shimmer' }],
    [{ for: 2.6, at: [1.6, 0.8], act: 'sniff' }, { for: 1.2, act: 'joy' }],
  ],
  // Round and round you, and you can't help but watch; and then she's stood on your hand.
  windsprite: (s, n) => [
    [{ for: 7, round: 1.7, high: 1.25, face: 'along' }, { for: 3.2, at: [n === 2 ? 1.05 : 0.62, -0.1], high: n === 2 ? 0.45 : 1.18, act: 'petted', you: 'palm', glow: true, sound: 'shimmer' }, { for: 1.2, act: 'joy', high: 1.5 }],
    [{ for: 4, round: 1.3, high: n === 2 ? 1.1 : 1.6, face: 'along' }, { for: 2.4, at: [-0.7, 0.2], high: n === 2 ? 0.8 : 1.55, act: 'nudge', you: 'hat', sound: 'cast_wind' }, { for: 1.3, at: [1.2, 0.3], high: 1.3, act: 'joy' }],
  ],
};
/** Start on one now (you've asked). */
export function begin(m: Mate, kit: { random(): number }, asked = false) {
  const all = MOMENTS[m.kind](petSize(m), stage(m));
  // (Asked for, it's the first of them: the one with you in it.)
  m.moment = all[0];
  // (And straight to where it's petted.)
  m.from = asked ? Math.max(0, m.moment.findIndex((b) => b.act === 'petted')) : 0;
  m.beat = -1;
  m.t = 0;
  m.next = 16 + kit.random() * 14;
}
/** You've gone off in the middle of it. */
export function leaveOff(m: Mate) {
  m.moment = null;
  m.you = null;
  m.watched = false;
  if (m.act && LASTS[m.act] === undefined) doing(m, null);
}
function idles(m: Mate, kit: PetKit, you: You, dt: number, won: boolean) {
  const away = Math.hypot(you.x - m.x, you.z - m.z);
  if (you.here && away > 18) {
    const s = beside(m, you);
    m.moment = null;
    return appear(m, kit, s.x, s.z);
  }
  if (won && m.still === 0) {
    m.still = 0.01;
    doing(m, 'joy');
  }
  if (you.moving || !you.here) {
    if (m.moment || m.still > 0) leaveOff(m);
    m.still = 0;
  } else m.still += dt;
  if (m.moment) return plays(m, kit, you, dt);
  const s = beside(m, you);
  const gone = go(m, kit, s.x, s.z, m.still > 0 ? 1.7 : 0.9, dt);
  if (m.speed > 0.4) {
    if (m.act && m.act !== 'joy') doing(m, null);
    return;
  }
  if (gone < 4 && you.eyes && m.still > 0.5) {
    const to = wrap(Math.atan2(you.eyes.x - m.x, you.eyes.z - m.z) - m.yaw);
    if (Math.abs(to) > 0.5) m.yaw += Math.sign(to) * Math.min(Math.abs(to) - 0.4, 2.4 * dt);
    m.look += (Math.max(-0.9, Math.min(0.9, to)) - m.look) * (1 - Math.exp(-5 * dt));
    if (you.eyes.joy && m.act !== 'joy') doing(m, 'joy');
    else if (!m.act && m.still > 1.4) doing(m, 'sit');
    return;
  }
  if (gone < 4 && you.here) {
    // Looks up at you, now and then.
    const to = wrap(Math.atan2(you.x - m.x, you.z - m.z) - m.yaw);
    m.look += (Math.max(-0.9, Math.min(0.9, to)) - m.look) * (1 - Math.exp(-3 * dt));
  }
  if (m.still > 2.2 && !m.act) doing(m, kit.random() < 0.7 ? 'sit' : (['shake', 'sniff', 'scratch', 'stretch'] as const)[Math.floor(kit.random() * 4)]);
  if (m.still > 4 && (m.next -= dt) <= 0) {
    begin(m, kit);
    const all = MOMENTS[m.kind](petSize(m), stage(m));
    m.moment = all[Math.floor(kit.random() * all.length)];
  }
}
/** The moment it's having with you, gone on with. */
export function plays(m: Mate, kit: PetKit, you: You, dt: number) {
  const list = m.moment!;
  m.watched = true;
  if (m.beat < 0) start(m.from);
  const b = list[m.beat];
  function start(i: number) {
    m.beat = i;
    m.t = b0(list[i]);
    m.you = null;
    m.turn = Math.atan2(m.x - you.x, m.z - you.z);
    if (list[i]?.act === undefined || m.t < 0) doing(m, null);
  }
  /** (On its way to where it's to be, it hasn't begun.) */
  function b0(q?: Beat) {
    return q?.at ? -3 : 0;
  }
  if (b.round) {
    m.t += dt;
    const top = b.round < 1 ? 1.5 : 3.2;
    m.turn += (top / b.round) * dt;
    const s = { x: you.x + Math.sin(m.turn) * b.round, z: you.z + Math.cos(m.turn) * b.round };
    go(m, kit, s.x + Math.cos(m.turn) * 0.8, s.z - Math.sin(m.turn) * 0.8, 0.1, dt, top * 1.15);
  } else if (m.t < 0) {
    const [ahead, right] = b.at!;
    const [sx, cx] = [Math.sin(you.yaw), Math.cos(you.yaw)];
    const [x, z] = [you.x + sx * ahead - cx * right, you.z + cx * ahead + sx * right];
    m.t = Math.min(-0.001, m.t + dt);
    const d = go(m, kit, x, z, 0.12, dt, flies(m.kind) ? 2.6 : 2.2 + petSize(m));
    if (d < 0.35 || m.t > -0.01) m.t = 0;
  } else {
    if (m.t === 0) {
      if (b.act) doing(m, b.act);
      m.you = b.you ?? null;
      if (b.sound) kit.sound(b.sound, m.x, m.z, 0.5);
      if (b.glow) kit.act('pet.love', PET_ELEMENT[m.kind], { x: m.x, y: m.y + m.high, z: m.z, pow: 0, rad: petSize(m) });
    }
    m.t += dt;
    m.speed *= Math.exp(-10 * dt);
    const to = Math.atan2(you.x - m.x, you.z - m.z);
    if (b.face !== 'along') face(m, b.face === 'away' ? to + 2.6 : to, dt, 7);
  }
  m.look *= Math.exp(-4 * dt);
  if (m.t < b.for) return;
  if (m.beat + 1 < list.length) return start(m.beat + 1);
  m.moment = null;
  m.you = null;
  m.watched = false;
  m.still = 0.5;
}
