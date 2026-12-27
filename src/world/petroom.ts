/* The Pet Room in Lantern House: where everything in it is, and what the pets that aren't out with you do there all day.
   Each has a bed of its own, and between naps they potter about, chase each other round, knock the one ball about, or (those
   that can) fly a lap of the ceiling; and when you come near they leave off, and look up. What you do with one is the same as with
   the one that's with you: see `begin` and `plays` in pet.ts. (How it's drawn is in petden.ts; what Mr. Tuck says, in
   engine/petroom.ts.) */
import { PET_KINDS, type PetAge, type PetKind } from '../engine/pets';
import type { Arena, Obstacle, Station } from './arena';
import { begin, cruise, doing, face, flies, go, leaveOff, makeMate, type Mate, type Moment, MOMENTS, type PetKit, petSize, plays, stage, wrap, type You } from './pet';
import type { ActId } from './petway';

export const PETS_R = 15;
/** How far round each one's bed is (from the door, to the right as you'd draw it; a half turn's the counter). */
export const BED_AT: Record<PetKind, number> = { dawnfawn: 0.72, emberbear: 1.33, starowl: 1.94, windsprite: 2.55, slatepangolin: -0.72, rimehare: -1.33, skyray: -1.94, umbercat: -2.55 };
export const BED_OUT = 11.2;
/** How far across, from its middle, and how thick. */
export const PAD = 1.7;
const THICK = 0.06;
export const BOX = 0.42;
export const bedOf = (kind: PetKind): [number, number] => [Math.sin(BED_AT[kind]) * BED_OUT, Math.cos(BED_AT[kind]) * BED_OUT];
/** The owl's perch, the seat of the sprite's swing, and how low the ray hangs over his cloud. */
export const PERCH = 1.2;
export const SWING = 0.95;
const HOVER = 0.75;
export const COUNTER_Z = -11.6;
export const TUCK_AT: [number, number] = [0, -12.9];
/** The room there is to play in. */
export const OPEN = 8.4;
/** How far out the ones that fly go round, under the roof. */
const LAP = 8.6;

export function makePetroom(): Arena {
  const thing = (x: number, z: number, r: number, h: number): Obstacle => ({ kind: 'prop', x, z, r, h, rot: 0, s: 1 });
  const stations: Station[] = [
    { id: 'tuck', name: 'Mr. Tuck', keeper: 'Mr. Tuck', x: 0, z: COUNTER_Z + 1.7, stand: TUCK_AT, rot: 0, color: '#8fd6b4' },
    { id: 'leave', name: 'Lantern House', keeper: '', x: 0, z: PETS_R - 1.6, rot: Math.PI, color: '#ffc46a' },
  ];
  const obstacles = [...[-1.3, 0, 1.3].map((x) => thing(x, COUNTER_Z, 0.75, 1.2)), thing(...TUCK_AT, 0.5, 1.8)];
  const beds = PET_KINDS.map(bedOf);
  const heightAt = (x: number, z: number) => {
    // (He's got a box to stand on, or there'd be no more of him to see than his eyebrows.)
    if (Math.hypot(x - TUCK_AT[0], z - TUCK_AT[1]) < 0.6) return BOX;
    let y = 0;
    for (const [bx, bz] of beds) y = Math.max(y, THICK * Math.min(1, Math.max(0, (PAD + 0.2 - Math.hypot(x - bx, z - bz)) / 0.3)));
    return y;
  };
  return { kind: 'hub', biome: 'city', halfX: PETS_R, halfZ: PETS_R, round: true, walk: PETS_R, lodge: { place: 'pets', perrin: false }, contract: 'hall-pets', seed: 13, heightAt, obstacles, spawns: [{ x: 0, z: 7.6 }, { x: 0, z: 7.6 }], points: [], stations };
}

/** What one of them's at: in its bed; off somewhere to see what's there; at the ball; round after another; or up round the ceiling. */
type Does = 'bed' | 'roam' | 'ball' | 'chase' | 'lap';
export interface Guest {
  m: Mate;
  does: Does;
  /** Where it's off to; whether it's got there; and how long it gives it. */
  to: [number, number];
  there: boolean;
  left: number;
  /** Who it's after, or who's after it. */
  other?: Guest;
  /** (The one that's in front.) */
  leads?: boolean;
  /** It's seen you. */
  seen: boolean;
}
export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}
export const BALL_R = 0.3;
export interface Den {
  guests: Guest[];
  ball: Ball;
  /** Whichever of them you've gone up to (or the one that came in with you). */
  close: PetKind | null;
}
export const makeDen = (): Den => ({ guests: [], ball: { x: 1.6, y: BALL_R, z: 0.6, vx: 0, vy: 0, vz: 0 }, close: null });

/** How likely each is to go to bed, potter about, play ball, chase, or fly. */
const WAYS: Record<PetKind, readonly [bed: number, roam: number, ball: number, chase: number, lap: number]> = {
  emberbear: [5, 3, 1.5, 1, 0], rimehare: [2, 3, 3, 3, 0], skyray: [2, 1, 0, 0, 5], starowl: [5, 2, 0, 0, 2],
  slatepangolin: [3, 4, 2, 1, 0], windsprite: [3, 2, 0, 0, 3], umbercat: [6, 2, 1, 2, 0], dawnfawn: [3, 4, 1, 2, 0],
};
const POTTERS: ActId[] = ['sniff', 'sniff', 'shake', 'scratch', 'stretch', 'roll'];
const girth = (m: Mate) => 0.25 + petSize(m) * 0.3;
const amble = (m: Mate) => 0.9 + petSize(m) * 0.55;

type Dice = { random(): number };
const spot = (dice: Dice): [number, number] => {
  const [a, r] = [dice.random() * Math.PI * 2, 1.5 + dice.random() * (OPEN - 1.5)];
  return [Math.sin(a) * r, Math.max(COUNTER_Z + 4.3, Math.cos(a) * r)];
};
function toBed(g: Guest, dice: Dice) {
  Object.assign(g, { does: 'bed', to: bedOf(g.m.kind), there: false, left: 16 + dice.random() * 10 });
}
function pick(g: Guest, all: Guest[], dice: Dice) {
  const was = g.does;
  if (g.other) g.other.other = undefined;
  g.other = undefined;
  g.leads = false;
  g.there = false;
  g.left = 14;
  // (Somebody else that's up, and has feet; and only the one of them at the ball.)
  const free = all.find((o) => o !== g && !flies(o.m.kind) && !o.m.moment && !o.seen && (o.does === 'roam' || (o.does === 'bed' && o.there && o.m.act === 'sit')));
  const w = WAYS[g.m.kind].map((k, i) => (i === 0 && was === 'bed' ? 0 : i === 2 && all.some((o) => o !== g && o.does === 'ball') ? 0 : i === 3 && !free ? 0 : k));
  let r = dice.random() * w.reduce((a, b) => a + b, 0);
  const i = w.findIndex((k) => (r -= k) < 0);
  if (i === 0) return toBed(g, dice);
  g.does = (['roam', 'roam', 'ball', 'chase', 'lap'] as const)[Math.max(1, i)];
  if (g.does === 'roam') g.to = spot(dice);
  else if (g.does === 'lap') g.left = 9 + dice.random() * 8;
  else if (g.does === 'ball') g.left = 12;
  else if (g.does === 'chase') {
    g.left = free!.left = 6 + dice.random() * 3;
    Object.assign(free!, { does: 'chase', other: g, there: false, leads: true, to: spot(dice) });
    g.other = free;
  }
  if (g.m.act) doing(g.m, null);
}
/** In its bed to begin with, or out on the floor. */
function guest(kind: PetKind, age: PetAge, dice: Dice): Guest {
  const m = makeMate(kind, age, 0, 0);
  const g: Guest = { m, does: 'roam', to: [0, 0], there: true, left: dice.random() * 4, seen: false };
  const abed = dice.random() < 0.62;
  if (abed) toBed(g, dice);
  else g.to = spot(dice);
  g.there = true;
  Object.assign(m, { x: g.to[0], z: g.to[1], yaw: abed ? BED_AT[kind] + Math.PI : dice.random() * 6, hidden: false });
  if (abed) settle(g, dice);
  const up = rests(g) ?? (kind === 'starowl' ? 0 : cruise(m));
  const sat = abed && kind === 'starowl';
  Object.assign(m, { y: sat ? PERCH : 0, high: sat ? 0 : up });
  return g;
}
const settle = (g: Guest, dice: Dice) => {
  const r = dice.random();
  doing(g.m, r < 0.5 ? 'sleep' : r < 0.8 ? 'lie' : 'sit');
};
/** How high it is, in its bed. */
const rests = (g: Guest): number | null => (g.does !== 'bed' ? null : g.m.kind === 'starowl' ? PERCH : g.m.kind === 'windsprite' ? SWING - 0.44 * petSize(g.m) : g.m.kind === 'skyray' ? HOVER : null);

/** Everybody that's to be in there, there: the one you've just sent in, walking off to its bed; the one that's going with you,
    gone (`mine`: it's handed back); and whoever's grown, where it was. */
export function seat(den: Den, others: readonly { kind: PetKind; age: PetAge }[], was: Mate | null | undefined, mine: PetKind | null, dice: Dice): { mine: Mate | null } {
  let given: Mate | null = null;
  if (mine && was?.kind !== mine) {
    const i = den.guests.findIndex((g) => g.m.kind === mine);
    if (i >= 0) {
      const [g] = den.guests.splice(i, 1);
      if (g.other) g.other.other = undefined;
      given = g.m;
      leaveOff(given);
      Object.assign(given, { still: 0.01, next: 5 });
      doing(given, 'joy');
    }
  }
  if (was && was.kind !== mine && others.some((o) => o.kind === was.kind)) {
    leaveOff(was);
    const g: Guest = { m: was, does: 'bed', to: bedOf(was.kind), there: false, left: 16, seen: false };
    // (It hadn't so much as come in yet.)
    if (was.hidden) Object.assign(was, { hidden: false, x: g.to[0], z: g.to[1], yaw: BED_AT[was.kind] + Math.PI });
    den.guests.push(g);
  }
  den.guests = others.map(({ kind, age }) => {
    const g = den.guests.find((o) => o.m.kind === kind);
    if (!g) return guest(kind, age, dice);
    if (g.m.age !== age) g.m = { ...makeMate(kind, age, g.m.x, g.m.z), y: g.m.y, yaw: g.m.yaw, high: g.m.high, hidden: false };
    return g;
  });
  return { mine: given };
}

/** One of them made a fuss of: it comes over first, and then it's the part with you in it. */
export function fussOver(m: Mate, dice: Dice) {
  const all = MOMENTS[m.kind](petSize(m), stage(m))[0];
  const i = Math.max(0, all.findIndex((b) => b.act === 'petted'));
  const at = [...all.slice(0, i + 1)].reverse().find((b) => b.at)?.at;
  begin(m, dice);
  m.moment = [{ ...all[i], at }, ...all.slice(i + 1)] as Moment;
}

/** A moment of it. (`own`: the one that's with you, that isn't to be walked through.) */
export function stepDen(den: Den, kit: PetKit, you: You, dt: number, own: Mate | null) {
  roll(den.ball, you, dt);
  for (const g of den.guests) stepGuest(g, den, kit, you, dt);
  // Nobody stands in anybody.
  const all = [...den.guests.map((g) => ({ m: g.m, set: g.does === 'bed' && g.there })), ...(own && !own.hidden ? [{ m: own, set: false }] : [])];
  for (const [i, a] of all.entries()) {
    if (a.set || a.m.moment || a.m.speed < 0.05) continue;
    for (const [j, b] of all.entries()) {
      if (i === j || Math.abs(a.m.y + a.m.high - b.m.y - b.m.high) > 1.1) continue;
      const [dx, dz] = [a.m.x - b.m.x, a.m.z - b.m.z];
      const [d, least] = [Math.hypot(dx, dz) || 0.01, girth(a.m) + girth(b.m)];
      if (d < least) kit.move(a.m, (dx / d) * Math.min(least - d, 2 * dt), (dz / d) * Math.min(least - d, 2 * dt), 0.3);
    }
  }
}

function stepGuest(g: Guest, den: Den, kit: PetKit, you: You, dt: number) {
  const { m } = g;
  m.turning = 0;
  if ((m.actLeft -= dt) <= 0) m.act = null;
  const away = Math.hypot(you.x - m.x, you.z - m.z);
  const chosen = den.close === m.kind;
  // (And while you're with one of them, the rest of them give you some room.)
  const near = you.here && (chosen || (!den.close && away < (g.seen ? 3.6 : 2.4) + petSize(m) * 0.5));
  if (den.close && !chosen && away < 2.6 + petSize(m) && !(g.does === 'bed') && !m.moment) toBed(g, kit);
  let up: number | null = null;
  if (m.moment) {
    g.seen = true;
    if (you.moving || !you.here) leaveOff(m);
    else {
      plays(m, kit, you, dt);
      up = m.moment?.[m.beat]?.high ?? null;
      if (!m.moment) Object.assign(g, { does: 'roam', to: [m.x, m.z], there: true, left: 3 });
    }
  } else if (near && (chosen || g.does !== 'chase')) {
    if (g.does === 'chase') {
      if (g.other) Object.assign(g.other, { other: undefined, does: 'roam', there: true, left: 2 });
      Object.assign(g, { other: undefined, does: 'roam', to: [m.x, m.z], there: true, left: 3 });
    }
    looks(g, kit, you, dt, chosen);
    // (He comes down to you.)
    if (m.kind === 'skyray' && g.does !== 'bed') up = Math.min(1.4, cruise(m));
  } else {
    g.seen = false;
    lives(g, den, kit, dt);
    m.look *= Math.exp(-2.5 * dt);
  }
  // Up, or down, to where it's to be.
  const floor = kit.ground(m.x, m.z);
  const abed = !m.moment && g.does === 'bed' && Math.hypot(m.x - g.to[0], m.z - g.to[1]) < 0.7;
  const want = up ?? (abed ? rests(g) : null) ?? (m.kind === 'starowl' && g.there ? 0 : cruise(m));
  const was = Math.max(0, m.y - floor) + m.high;
  const now = was + (want - was) * (1 - Math.exp(-3.5 * dt));
  const sat = abed && m.kind === 'starowl' && Math.abs(now - PERCH) < 0.08;
  m.y = floor + (sat ? now : 0);
  m.high = sat ? 0 : now;
}

/** It's seen you come, and looks up at you. */
function looks(g: Guest, kit: PetKit, you: You, dt: number, chosen: boolean) {
  const { m } = g;
  go(m, kit, m.x, m.z, 1, dt);
  const to = Math.atan2(you.x - m.x, you.z - m.z);
  const off = wrap(to - m.yaw);
  const down = m.act === 'lie' || m.act === 'sleep';
  if (!g.seen) {
    g.seen = true;
    m.next = 4 + kit.random() * 4;
    if (m.act === 'sleep') doing(m, 'lie');
    else if (!down && kit.random() < 0.5) doing(m, m.kind === 'umbercat' ? 'stretch' : 'joy');
  }
  // (Soot hasn't noticed you. Unless you've come to see him in particular.)
  if (m.kind === 'umbercat' && !chosen) {
    if (!m.act) doing(m, 'sit');
    return;
  }
  if (down && Math.abs(off) > 1.3) doing(m, null);
  if (!(m.act === 'lie' || m.act === 'sleep') && Math.abs(off) > 0.35) face(m, to, dt, 4);
  m.look += (Math.max(-0.9, Math.min(0.9, off)) - m.look) * (1 - Math.exp(-4 * dt));
  if (m.act || m.speed > 0.1) return;
  doing(m, (m.next -= dt) < 0 || kit.random() < 0.02 ? ((m.next = 6), (['nudge', 'sniff', 'shake'] as const)[Math.floor(kit.random() * 3)]) : 'sit');
}

/** And with nobody by, it gets on with its day. */
function lives(g: Guest, den: Den, kit: PetKit, dt: number) {
  const { m } = g;
  g.left -= dt;
  const next = () => pick(g, den.guests, kit);
  const on = (x: number, z: number, stop: number, top: number) => {
    if (m.act && m.act !== 'strike' && m.act !== 'joy') doing(m, null);
    return go(m, kit, x, z, stop, dt, top);
  };
  if (g.does === 'lap') {
    // Round and round, under the roof.
    const a = Math.atan2(m.x, m.z) + 0.55;
    on(Math.sin(a) * LAP, Math.cos(a) * LAP, 0, 1.6 + petSize(m) * 0.7);
    if (g.left < 0) next();
    return;
  }
  if (g.does === 'chase') {
    if (!g.other || g.left < 0) {
      doing(m, 'joy');
      if (g.other) Object.assign(g.other, { other: undefined, does: 'roam', to: [g.other.m.x, g.other.m.z], there: true, left: 2 });
      Object.assign(g, { other: undefined, does: 'roam', to: [m.x, m.z], there: true, left: 2 });
      return;
    }
    const o = g.other.m;
    if (!g.leads) return void on(o.x, o.z, 0.7 + girth(m) + girth(o), 2.6 + petSize(m) * 0.9);
    if (on(g.to[0], g.to[1], 0, 2.7 + petSize(m) * 0.9) < 1.2) g.to = spot(kit);
    return;
  }
  if (g.does === 'ball') {
    const b = den.ball;
    const d = m.act === 'strike' ? 9 : on(b.x, b.z, 0.2 + petSize(m) * 0.45, 1.5 + petSize(m) * 0.7);
    if (m.act === 'strike') go(m, kit, m.x, m.z, 1, dt);
    else if (d < 0.55 + petSize(m) * 0.5 && b.y < 0.9) {
      doing(m, 'strike');
      const a = Math.atan2(b.x - m.x, b.z - m.z) + (kit.random() - 0.5) * 1.1;
      const v = 3.4 + petSize(m) * 1.1;
      Object.assign(b, { vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 2 + kit.random() * 1.6 });
      kit.sound('tap', b.x, b.z, 0.35);
    }
    if (g.left < 0) next();
    return;
  }
  // In its bed, or off to look at something.
  if (!g.there) {
    const d = on(g.to[0], g.to[1], 0.08, amble(m));
    if (d < 0.3) {
      g.there = true;
      if (g.does === 'bed') g.left = 14 + kit.random() * 26;
      else {
        g.left = 3 + kit.random() * 3;
        doing(m, POTTERS[Math.floor(kit.random() * POTTERS.length)]);
      }
    } else if (g.left < 0) next();
    return;
  }
  go(m, kit, m.x, m.z, 1, dt);
  if (g.left < 0) return next();
  if (g.does !== 'bed') return;
  // (Round to face the room, and down.)
  const home = BED_AT[m.kind] + Math.PI;
  if (m.act !== 'sleep' && m.act !== 'lie' && Math.abs(wrap(home - m.yaw)) > 0.12) face(m, home, dt, 4);
  else if (!m.act) settle(g, kit);
}

/** The ball: it goes where it's knocked, and comes back off the edge of the room. (You can knock it, too.) */
function roll(b: Ball, you: You, dt: number) {
  const [dx, dz] = [b.x - you.x, b.z - you.z];
  const d = Math.hypot(dx, dz) || 0.01;
  if (you.here && d < BALL_R + 0.45 && b.y < 1 && you.y < 0.8) {
    const v = you.moving ? 4.2 : 0.8;
    Object.assign(b, { vx: (dx / d) * v, vz: (dz / d) * v, vy: you.moving ? 1.6 : b.vy });
  }
  b.vy -= 12 * dt;
  b.y += b.vy * dt;
  if (b.y < BALL_R) {
    b.y = BALL_R;
    b.vy = b.vy < -0.8 ? -b.vy * 0.5 : 0;
  }
  const slow = Math.exp(-(b.y > BALL_R + 0.02 ? 0.1 : 0.9) * dt);
  b.vx *= slow;
  b.vz *= slow;
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  const r = Math.hypot(b.x, b.z);
  if (r > OPEN) {
    const [nx, nz] = [b.x / r, b.z / r];
    const out = b.vx * nx + b.vz * nz;
    if (out > 0) Object.assign(b, { vx: b.vx - 1.6 * out * nx, vz: b.vz - 1.6 * out * nz });
    Object.assign(b, { x: nx * OPEN, z: nz * OPEN });
  }
}
