/* The hunted (see HUNTS in engine/quests.ts): each quest's own quarry, bigger and stranger than what a raid ends with.
   They fight as any Warlord does, up close with whatever they're carrying, and between blows they do one of these, always
   written out on the ground first:

     marks  rings where you are and where you're going, and something up out of each: keep moving
     ring   a blow on the ground, and a wave out from it: jump it
     lines  cracks out from where they stand, then all of them go off: stand between
     grasp  a ring that follows you, stops, and shuts: be out of it
     rush   a lane through you to the far side, and then they come down it: be out of it, and there's another
     leap   up out of sight, and their shadow follows you: it stops, and down they come, and a wave out from it
     bars   cracks side by side across the whole field; and then where the gaps were
     toll   one wave after another: jump them all

   Once round, each of what they do in turn, so you've seen it all; and after that whichever suits: jump about and it isn't the
   wave, stand still and it's the cracks, run out of dashes and it's the ring that shuts (see wits.ts). And if that
   catches you, what's next comes straight after it.

   At half their health they've something to say, and do it all faster. Some have others who'll stand in front of them: while
   one of those is up it takes what you do to them instead, and whatever it can't take goes through (see `shielders`).

   The sim owns the world; this decides, and asks it through a `HuntKit`. */
import type { ContractDef, HuntDef, HuntMove } from '../engine/types';
import { type Rival, rivalView, type RivalView } from './rival';
import { beats, card, defineAct, during, easeOut, ground, lerp, light, on, prop, propTo, rnd, scorch, seg, shake, sound, sparks, st } from './cutaway';
import type { Sim, Unit } from './sim';
import { middle } from './climb';
import { felt, floor, ringOut } from './spells';
import { bound, incoming, type Lore, makeLore, round, weigh, whole } from './wits';

export interface Hunt {
  def: HuntDef;
  /** Where it is till you've found it (then there's somebody to look at). */
  lair: { x: number; z: number };
  who: Unit | null;
  move: 'none' | HuntMove;
  t: number;
  step: number;
  wait: number;
  turn: number;
  last: 'none' | HuntMove;
  next?: HuntMove;
  lore: Lore;
  /** Things written on the ground, that haven't happened yet. */
  marks: { x: number; z: number; t: number }[];
  lines: { x: number; z: number; yaw: number; t: number; far?: number }[];
  waves: { x: number; z: number; r: number; hit: boolean }[];
  grasp: { x: number; z: number; t: number } | null;
  /** Where they're coming down the field from and to; and where they've jumped from and are coming down, and how high up they are. */
  rush?: { x: number; z: number; yaw: number; far: number; t: number; hit: boolean } | null;
  leap?: { x: number; z: number; fx: number; fz: number; t: number } | null;
  high?: number;
  half: boolean;
  /** Times they've called for their guards, and the ones still standing. */
  called: number;
  guards: Unit[];
  link: number;
  /** On the King's Stair (see climb.ts): how much worse than usual what they do is, and how much quicker. */
  harm?: number;
  quick?: number;
  /** What they're saying. */
  line: string | null;
  lineLeft: number;
  queue: string[];
  /** You've gone on from it (see `lastWords`). */
  read?: boolean;
  /** What they say when they're down waits for you. (Not on the King's Stair: there's always somebody else to come.) */
  waits?: boolean;
  hint: string | null;
  hintLeft: number;
  /** When you were last told that they're guarded. */
  told: number;
  /** Up the King's Stair: which step (they fight harder there, and leave themselves open: see `OPEN`); what else is coming
      on top of what they're at, and when; whether anything's caught you since they began on it; how much longer they're
      open for; and whether you've been told what that's worth. */
  /** The level of whoever's here, where that goes by the step and not the contract. */
  level?: number;
  stair?: number;
  also?: { move: HuntMove; at: number };
  caught?: boolean;
  open?: number;
  ends?: boolean;
  shown?: boolean;
  /** Up the Stair: how many they've strung together, and how long till they'll come right up to you again. */
  strung?: number;
  /** ...and looking out for themselves (see `heedful`): how much longer their guard's up, and how long till they'll put it
      up, or get out of the way of something, again; whether it's an answer to a blow that's coming next; and whether you've
      been told what gets through it. */
  shut?: number;
  shutIn?: number;
  slipIn?: number;
  toldShut?: boolean;
  /** They never put a guard up (a mage has nothing to put up). */
  bare?: boolean;
  /** They came at the head of a crowd, and the crowd fights on without them. */
  horde?: boolean;
  /** ...and that you've just had a special move or a great spell at them: it's their turn. */
  struck?: boolean;
  leapIn?: number;
  /** Down, and saying the last of it: the field waits for that. */
  over: boolean;
}
/** Within this of the lair, metres, whatever's in it comes out. */
export const LAIR_NEAR = 22;
export const makeHunt = (c: ContractDef, lair: { x: number; z: number }): Hunt => ({ def: c.hunt!, lair, who: null, move: 'none', t: 0, step: 0, wait: 4, turn: 0, last: 'none', lore: makeLore(), marks: [], lines: [], waves: [], grasp: null, half: false, called: 0, guards: [], link: 0, line: null, lineLeft: 0, queue: [], hint: null, hintLeft: 0, told: -9, over: false });

/** Past the first few jobs nobody you're sent after goes easy on you. By their level: how far up the King's Stair they'd be for
    how they fight (they dodge, guard, follow one thing with another and see where you're running to); how much more what
    they do is worth than it would be, and their plain blows; and how much less time they leave between. */
export const FIRST_JOBS = 5;
export function tough(level: number): { stair?: number; harm: number; blow: number; quick: number; hp: number } {
  if (level <= FIRST_JOBS) return { harm: 1, blow: 1, quick: 1, hp: 1 };
  // (By the twentieth, all that a boss of the middle has; and from the thirtieth on you've the best of what's in the shops.)
  const mid = Math.min(1, (level - FIRST_JOBS) / 15);
  const late = Math.max(0, Math.min(1, (level - 30) / 10));
  return { stair: Math.round(12 + 38 * mid + 40 * late), harm: 2.9 + 0.5 * mid + 2.2 * late, blow: 2.2 + 0.4 * mid + 1.4 * late, quick: 0.72 - 0.17 * mid - 0.13 * late, hp: 1.2 + 0.3 * mid + 0.6 * late };
}
/** ...and everybody who's with them, or in the line against you: what a blow of theirs is worth to you. */
export const fierce = (level: number) => (level <= FIRST_JOBS ? 1 : 1 + 3.5 * Math.min(1, (level - FIRST_JOBS) / 15) ** 0.6);

export interface HuntKit {
  hurt(share: number, by: Unit): void;
  act(id: string, o: { x: number; y: number; z: number; yaw?: number; pow: number; rad?: number; targets?: Unit[] }): void;
  hold(sec: number): void;
  /** Somewhere to stand, there or as near as there is. */
  clear(x: number, z: number): { x: number; z: number };
  /** Up beside them: one of their guards. */
  guard(x: number, z: number, name: string): Unit;
  /** Out of the way of something, that way: over and up again, or (for the biggest of them, and whoever doesn't touch the
      ground) one long step. */
  away(dx: number, dz: number): void;
}

const TELL = { marks: 1.1, ring: 0.95, lines: 1.05, grasp: 1.2, rush: 0.85, leap: 1.5, bars: 1.1 };
const MARK_WIDE = 2.6;
const LINE_FAR = 26;
const LINE_WIDE = 1.1;
const FOLLOW = 0.65;
const GRASP_WIDE = 2.5;
const RUSH_WIDE = 1.9;
const RUSH_SPEED = 40;
const LEAP_WIDE = 3.3;
/** They're off the ground from here; and the shadow's stopped following you by here, which is time enough to be out of it. */
const LEAP_UP = 0.3;
const LEAP_SET = 0.95;
const LEAP_HIGH = 17;
const BARS = 9;
const BAR_GAP = 4.4;
const TOLL_GAP = 0.85;
const WAVE_SPEED = 15;
const WAVE_FAR = 24;
/** Shares of your health. */
const HARM = { marks: 0.11, ring: 0.13, lines: 0.13, grasp: 0.05, rush: 0.13, leap: 0.14, bars: 0.12 };
/** When they call their guards: at these shares of their health. */
const CALLS = [0.7, 0.35];
/** On the Stair, what a blow of yours is worth while they're open: get clear of all of what they've just done, and they
    are, for this long. */
const WIDE = 1.75;
const OPEN = 2;
/** ...how likely they are to do two things at once, by the step; and what goes with what, so there's always a way out of
    both (the ring's jumped, and all the rest you get out from under). */
const pairs = (n: number) => (n < 4 ? 0 : Math.min(0.85, 0.2 + 0.012 * n));
const WITH: Record<HuntMove, HuntMove> = { marks: 'ring', ring: 'marks', lines: 'ring', grasp: 'lines', rush: 'marks', leap: 'marks', bars: 'ring', toll: 'marks' };
/** ...how likely they are to go straight into another, with nothing in between (likelier, if you've no dashes left, and in
    the middle of the climb, where they'll do four in a row and not three); and
    how far off you can be, from the second time round, before they come and find you. */
const strings = (n: number, winded: boolean) => (n < 11 ? 0 : Math.min(0.7 + 0.1 * topmost(n), 0.1 + 0.003 * n + 0.25 * middle(n) + 0.3 * topmost(n) + (winded ? 0.2 : 0)));
const TOO_FAR = 12;
/** (Not from right across the field, or they’d be there waiting for you when you came back from a fall.) */
const TOO_FAR_OFF = 45;
/** How well they look out for themselves, 0..1: the first two don't; then a bit better with every step. */
export const heedful = (n: number) => (n < 3 ? 0 : Math.min(1, 0.3 + 0.007 * n));
/** The last dozen steps, 0..1: the hardest there is anywhere, and meant for whoever's got as good as they'll get. */
export const topmost = (n: number) => Math.max(0, Math.min(1, (n - 86) / 14));
/** How long a guard's up; what gets through it; and how long they're open once it's been broken. */
const SHUT = 1.4;
const THROUGH = 0.25;
export const BROKEN = 1.8;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function say(h: Hunt, lines: string[]) {
  h.queue = [...lines];
  h.lineLeft = 0;
  h.line = null;
}
/** They're down, and there's nobody left to fight: what they say to you then waits till you go on. */
export const lastWords = (h: Hunt) => !!h.waits && h.over && (!!h.line || h.queue.length > 0);
/** On to the next thing they've to say. */
export function hurryHunt(h: Hunt) {
  h.lineLeft = Math.min(h.lineLeft, 0.01);
  h.read = !!h.line;
}
/** What's being said, a line at a time, for as long as it takes to read. */
export function talkHunt(h: Hunt, dt: number) {
  // (Here, not in `stepHunt`: they're reeling while it lasts, and that waits till they aren't.)
  h.open = Math.max(0, (h.open ?? 0) - dt);
  h.hintLeft = Math.max(0, h.hintLeft - dt);
  if ((h.lineLeft -= dt) > 0 || (lastWords(h) && h.line && !h.read)) return;
  h.read = false;
  h.line = h.queue.shift() ?? null;
  h.lineLeft = h.line ? 1.3 + h.line.length * 0.048 : 0;
}
const guarded = (h: Hunt) => h.guards.some((g) => g.state !== 'dead');

/** What the top of the screen says. */
export const huntLabel = (h: Hunt, left: number) => (h.who ? `${left} left` : h.def.seek);

/** Whoever's stood in front of them, to take it for them. */
export const shielders = (h: Hunt) => h.guards.filter((g) => g.state !== 'dead');
/** A blow on them, once it's past those: what it comes to. */
export function strikeHunt(h: Hunt, u: Unit, amount: number, yours: boolean): number {
  // (It's your fight: the others help, and no more than that.)
  if (!yours) return amount * 0.3;
  if (h.stair && u === h.who && (h.open ?? 0) > 0) amount *= WIDE;
  return amount;
}
/** ...and if they saw it coming, and it's landed on their guard. A heavy one goes through that, and breaks it. */
export function guardHunt(h: Hunt, u: Unit, amount: number, heavy: boolean): { through: number; broke: boolean } {
  if ((h.shut ?? 0) <= 0) return { through: amount, broke: false };
  if (!heavy) {
    u.guard = 0.35;
    return { through: amount * THROUGH, broke: false };
  }
  u.brace = h.shut = 0;
  return { through: amount * 1.4, broke: true };
}

/** What suits you, as you are now, of the things they do. */
function suited(sim: Sim, h: Hunt, d: number, over: number): HuntMove {
  const w = sim.wits;
  const still = (w?.still ?? 0) > 0.5;
  const suits: Record<HuntMove, number> = {
    marks: still ? 1.5 : (w?.steady ?? 0) > 0.7 ? 1.4 : 1,
    ring: (d < 14 ? 1.5 : d < 22 ? 0.8 : 0.2) * (over > 1 ? 0.4 : 1),
    lines: (d < LINE_FAR - 4 ? 1.1 : 0.3) * (still ? 1.6 : 1),
    grasp: (w?.winded ? 2.4 : 1) * (w?.busy ? 1.2 : 1),
    rush: (d > 9 ? 1.4 : 0.8) * (w?.busy ? 1.3 : 1),
    leap: (still ? 1.5 : 1) * (d > 12 ? 1.3 : 1),
    bars: (w?.steady ?? 0) > 0.7 ? 1.4 : 1,
    toll: (d < 16 ? 1.3 : 0.5) * (over > 1 ? 0.5 : 1),
  };
  const own: Partial<Record<HuntMove, number>> = {};
  for (const q of h.def.moves) own[q] = suits[q];
  return weigh(own, h.last, h.lore, Math.min(1, (h.half ? 0.9 : 0.6) + 0.3 * (sim.keen ?? 0)), sim.random);
}

/** Up the Stair they don't stand there and be hit. Something on its way to them, or you winding up a heavy one in front of
    them: they get out from under it. One blow after another landing: up goes their guard, and as it comes down again
    you've an answer coming. True while they're at that and nothing else. */
function heed(sim: Sim, h: Hunt, u: Unit, d: number, dt: number, kit: HuntKit): boolean {
  const p = sim.player;
  const wit = heedful(h.stair!);
  h.slipIn = (h.slipIn ?? 2) - dt;
  if ((h.shut ?? 0) > 0) {
    h.shut = Math.max(0, h.shut! - dt);
    u.yaw += wrap(Math.atan2(p.x - u.x, p.z - u.z) - u.yaw) * Math.min(1, 9 * dt);
    Object.assign(u, { brace: h.shut, vx: 0, vz: 0, moving: false, target: 'player' });
    if (h.shut > 0) return true;
    h.shutIn = 7 - 3 * wit + sim.random() * 2;
    h.wait = Math.min(h.wait, 0.1);
    const back: HuntMove = d < 9 ? 'ring' : 'rush';
    if (h.def.moves.includes(back)) h.next = back;
    return false;
  }
  if (u.state === 'windup' || u.charge > 0) return false;
  h.shutIn = (h.shutIn ?? 3) - dt;
  if (h.slipIn <= 0) {
    const [dx, dz] = [(u.x - p.x) / d, (u.z - p.z) / d];
    const wound = p.charge > 0.3 && d < 7 && dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0.5;
    const way = wound ? { x: dz + dx * 0.5, z: -dx + dz * 0.5 } : incoming(sim, u);
    if (way) {
      const off = sim.random() < 0.25 + 0.45 * wit;
      h.slipIn = off ? 5 - 2.6 * wit + sim.random() : 0.8;
      if (off) {
        kit.away(way.x, way.z);
        return true;
      }
    }
  }
  // (Only with something landing: nobody guards against nothing.)
  if (h.bare || h.shutIn > 0 || u.flash <= 0) return false;
  h.shut = SHUT;
  Object.assign(u, { state: 'move', timer: 0, brace: SHUT, target: 'player' });
  if (!h.toldShut) Object.assign(h, { toldShut: true, hint: 'They’re guarding! A heavy blow breaks right through it.', hintLeft: 3 });
  return true;
}

/** One step of what they do besides fight. True while they're in the middle of it (and nothing else). */
export function stepHunt(sim: Sim, h: Hunt, u: Unit, dt: number, kit: HuntKit): boolean {
  const p = sim.player;
  const up = p.down <= 0 && !p.travel;
  const over = p.y - sim.arena.heightAt(p.x, p.z);
  const dx = p.x - u.x;
  const dz = p.z - u.z;
  const d = Math.hypot(dx, dz) || 1e-3;
  h.t += dt;
  const keen = sim.keen ?? 0;
  const quick = (h.half ? 0.72 : 1) * (h.quick ?? 1);

  // (From the twentieth step or so, going one way and never stopping is no way out: they aim for where that's taking you. It's
  // all on the ground to be seen; turn, or stop.)
  const reads = !!h.stair && h.stair > 20 && (sim.wits?.steady ?? 0) > 0.6 && (sim.wits?.pace ?? 0) > 3;
  const ahead = (t: number, else_: number) => {
    const at = reads ? round(sim, t) : bound(sim, else_);
    const k = sim.arena.ring ? Math.min(1, (sim.arena.ring - 2) / (Math.hypot(at.x, at.z) || 1)) : 1;
    return { x: at.x * k, z: at.z * k };
  };
  const markAt = (i: number) => {
    const a = sim.random() * Math.PI * 2;
    const far = i % 2 === 0 ? 0 : 3 + sim.random() * 4;
    // (On the Stair it's half of them where you're off to: running one way the whole time runs you into it.)
    const at = i % 4 === 2 ? bound(sim, h.stair ? 1 : 0.7) : h.stair && i % 4 === 3 ? bound(sim, 0.8) : reads && i % 4 === 0 ? ahead(TELL.marks, 0) : p;
    const x = at.x + Math.sin(a) * far;
    const z = at.z + Math.cos(a) * far;
    h.marks.push({ x, z, t: TELL.marks });
    kit.act('hunt.mark', { x, y: sim.arena.heightAt(x, z), z, pow: 0 });
  };
  const ARMS = 7;
  const spokes = (first: number) => {
    for (let i = 0; i < ARMS; i++) h.lines.push({ x: u.x, z: u.z, yaw: first + (i / ARMS) * Math.PI * 2, t: TELL.lines });
    kit.act('hunt.lines', { x: u.x, y: u.y, z: u.z, yaw: first, pow: ARMS });
  };

  // What's already written comes to pass, whatever they're doing now.
  const hurt = (share: number, by: HuntMove) => {
    const had = whole(p);
    kit.hurt(share, u);
    const got = whole(p) < had;
    if (got) h.caught = true;
    if (got) h.lore.told[by] = (h.lore.told[by] ?? 0) + 1;
    return got;
  };
  for (const m of h.marks) if ((m.t -= dt) <= 0 && up && Math.hypot(p.x - m.x, p.z - m.z) < MARK_WIDE + 0.2 && over < 3) hurt(HARM.marks, 'marks');
  h.marks = h.marks.filter((m) => m.t > 0);
  for (const l of h.lines) {
    if ((l.t -= dt) > 0 || !up) continue;
    const ahead = (p.x - l.x) * Math.sin(l.yaw) + (p.z - l.z) * Math.cos(l.yaw);
    const off = Math.abs((p.x - l.x) * Math.cos(l.yaw) - (p.z - l.z) * Math.sin(l.yaw));
    if (ahead > 0 && ahead < (l.far ?? LINE_FAR) && off < LINE_WIDE && over < 2.6) hurt(l.far ? HARM.bars : HARM.lines, l.far ? 'bars' : 'lines');
  }
  h.lines = h.lines.filter((l) => l.t > 0);
  for (const w of h.waves) {
    const was = w.r;
    w.r += WAVE_SPEED * dt;
    const far = Math.hypot(p.x - w.x, p.z - w.z);
    if (up && !w.hit && w.r > 0 && far > was - 0.5 && far <= w.r + 0.3) {
      w.hit = true;
      if (over < 0.55) hurt(HARM.ring, h.last === 'toll' ? 'toll' : 'ring');
    }
  }
  h.waves = h.waves.filter((w) => w.r < WAVE_FAR);
  if (h.grasp) {
    const g = h.grasp;
    g.t += dt;
    if (g.t < FOLLOW) {
      const k = 1 - Math.exp(-7 * dt);
      const at = ahead(TELL.grasp - FOLLOW, 0);
      g.x += (at.x - g.x) * k;
      g.z += (at.z - g.z) * k;
    }
    if (g.t >= TELL.grasp) {
      if (up && Math.hypot(p.x - g.x, p.z - g.z) < GRASP_WIDE && over < 2.4) {
        const got = hurt(HARM.grasp, 'grasp');
        kit.hold(1.1);
        // (Held: and there's something after it. Time enough to be out of that one.)
        if (got && (h.half || keen > 0.5)) {
          h.next = h.def.moves.includes('marks') ? 'marks' : h.def.moves.find((q) => q !== 'grasp');
          h.wait = Math.min(h.wait, 0.7);
        }
      }
      h.grasp = null;
    }
  }

  // Something else, on top of that.
  if (h.also && h.move !== 'none' && h.t >= h.also.at) {
    const { move } = h.also;
    h.also = undefined;
    if (move === 'ring') {
      h.waves.push({ x: u.x, z: u.z, r: -WAVE_SPEED * TELL.ring + 1.5, hit: false });
      kit.act('hunt.ring', { x: u.x, y: u.y, z: u.z, pow: 0 });
    } else if (move === 'lines') spokes(Math.atan2(dx, dz));
    else for (let i = 0; i < 4; i++) markAt(i);
  }

  const share = u.hp / u.maxHp;
  if (!h.half && share <= 0.5 + 0.15 * keen) {
    h.half = true;
    say(h, h.def.half);
  }
  if (h.def.guards && h.called < CALLS.length && share <= CALLS[h.called]) {
    h.called++;
    say(h, [h.def.guards.say]);
    h.hint = h.def.guards.tell;
    h.hintLeft = 6;
    h.guards = [0, 1, 2].map((i) => {
      const a = u.yaw + ((i - 1) * Math.PI) / 2.6;
      return kit.guard(u.x + Math.sin(a) * 6, u.z + Math.cos(a) * 6, h.def.guards!.name);
    });
    h.link = 0;
  }
  if (guarded(h) && (h.link -= dt) <= 0) {
    h.link = LINK - 0.05;
    kit.act('hunt.guard', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u, ...h.guards] });
  }

  if (u.stun > 0 || u.air > 0) {
    if (h.move !== 'none') Object.assign(h, { move: 'none', wait: 1.5 * (1 - heedful(h.stair ?? 0)), high: 0, rush: null, leap: null });
    h.shut = 0;
    return false;
  }
  const cast = (time: number) => {
    Object.assign(u, { state: 'windup', timer: time + 0.05, swing: 0 });
    u.blows++;
  };
  // (All of it's come down, and none of it on you: they've nothing left for a moment.)
  if (h.ends && !h.marks.length && !h.lines.length && !h.grasp && !h.waves.some((w) => !w.hit && w.r < d + 1.5)) {
    h.ends = false;
    if (!h.caught && up) {
      h.open = OPEN;
      u.stun = Math.max(u.stun, OPEN);
      kit.act('hunt.open', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u] });
      if (!h.shown) Object.assign(h, { shown: true, hint: 'You dodged it, and they’re wide open! Hit them with everything!', hintLeft: 3.5 });
      Object.assign(u, { state: 'move', timer: 0 });
      return true;
    }
  }
  // (You've had your say, with everything stopped for it: they've had all that time to think what to do about it.)
  if (h.struck) {
    h.struck = false;
    if (h.stair && h.stair > 20) h.wait = Math.min(h.wait, 0.1);
  }
  if (h.stair && heedful(h.stair) && h.move === 'none' && up && !h.ends && (h.open ?? 0) <= 0 && heed(sim, h, u, d, dt, kit)) return true;
  if (h.move === 'none') {
    // Keeping your distance: not from them. Here they are, and straight into it.
    if (h.stair && h.stair > 10 && (h.leapIn = (h.leapIn ?? 5) - dt) <= 0 && d > TOO_FAR && d < TOO_FAR_OFF && up && !h.ends && (h.open ?? 0) <= 0 && u.state === 'move') {
      h.leapIn = Math.max(4, 9 - 0.05 * h.stair);
      const at = bound(sim, 0.4);
      const { x, z } = kit.clear(at.x - (dx / d) * 5, at.z - (dz / d) * 5);
      kit.act('hunt.arrive', { x: u.x, y: u.y, z: u.z, pow: 0 });
      Object.assign(u, { x, z, y: sim.arena.heightAt(x, z), vx: 0, vz: 0 });
      kit.act('hunt.arrive', { x, y: u.y, z, pow: 0 });
      h.wait = 0.25;
      return true;
    }
    // (Out of dashes, you're worth hurrying for.)
    // (Between one ordinary blow and the next counts too, or whoever stands right in front of them never sees any of this.)
    const ready = u.state === 'move' || u.state === 'recover';
    if (ready) h.wait -= dt * (sim.wits?.winded ? 1.25 + 0.35 * keen : 1) * (1 + 0.8 * keen);
    if (h.wait > 0 || h.ends || (h.open ?? 0) > 0 || d > 34 || !up || !ready || u.charge > 0) return false;
    h.move = h.next ?? (h.turn < h.def.moves.length || h.def.moves.length < 3 ? h.def.moves[h.turn % h.def.moves.length] : suited(sim, h, d, over));
    h.next = undefined;
    h.turn++;
    h.last = h.move;
    h.lore.tried[h.move] = (h.lore.tried[h.move] ?? 0) + 1;
    h.t = 0;
    h.step = 0;
    if (!h.strung) h.caught = false;
    // (In the middle of it: late enough that the two don't start as one, and never land as one.)
    h.also = h.stair && sim.random() < pairs(h.stair) ? { move: WITH[h.move], at: 0.5 } : undefined;
    u.target = 'player';
  }
  // (Standing to it: the ordinary blow this would have been is never struck.)
  u.yaw += wrap(Math.atan2(dx, dz) - u.yaw) * Math.min(1, 7 * dt);
  u.vx = u.vz = 0;
  u.moving = false;
  const rest = () => {
    Object.assign(h, { move: 'none', wait: (h.stair ? 2.1 + sim.random() * 1.1 : 3.4 + sim.random() * 1.6) * quick });
    Object.assign(u, { state: 'move', timer: 0 });
    if (!h.stair) return;
    // (Another, straight after it; and only when they've done with all of those is there anything for you.)
    h.strung = (h.strung ?? 0) + 1;
    if (h.strung < (topmost(h.stair) > 0.5 ? 5 : middle(h.stair) > 0.3 ? 4 : 3) && sim.random() < strings(h.stair, !!sim.wits?.winded)) h.wait = 0.2;
    else Object.assign(h, { ends: true, strung: 0 });
  };
  const y = u.y;
  if (h.move === 'marks') {
    const n = h.half ? 8 : 5;
    const gap = 0.24 * quick;
    if (h.step === 0) cast(n * gap + 0.35);
    if (h.step < n && h.t >= h.step * gap) {
      markAt(h.step++);
    }
    if (h.t >= n * gap + 0.35) rest();
  } else if (h.move === 'ring') {
    const n = h.half ? 2 : 1;
    if (h.step < n && h.t >= h.step * 0.75) {
      if (h.step === 0) cast(TELL.ring);
      h.step++;
      // (Out from under them: it's that far off when it starts.)
      h.waves.push({ x: u.x, z: u.z, r: -WAVE_SPEED * TELL.ring + 1.5, hit: false });
      kit.act('hunt.ring', { x: u.x, y, z: u.z, pow: 0 });
    }
    if (h.t >= TELL.ring + (n - 1) * 0.75 + 0.3) rest();
  } else if (h.move === 'lines') {
    const n = h.half ? 2 : 1;
    if (h.step < n && h.t >= h.step * 0.7) {
      if (h.step === 0) cast(TELL.lines);
      const first = Math.atan2(dx, dz) + (h.step % 2 ? Math.PI / ARMS : 0);
      spokes(first);
      h.step++;
    }
    if (h.t >= TELL.lines + (n - 1) * 0.7 + 0.25) rest();
  } else if (h.move === 'toll') {
    const n = h.half ? 4 : 3;
    if (h.step < n && h.t >= h.step * TOLL_GAP) {
      if (h.step === 0) cast(TELL.ring + (n - 1) * TOLL_GAP);
      h.step++;
      h.waves.push({ x: u.x, z: u.z, r: -WAVE_SPEED * TELL.ring + 1.5, hit: false });
      kit.act('hunt.ring', { x: u.x, y, z: u.z, pow: 1 });
    }
    if (h.t >= TELL.ring + (n - 1) * TOLL_GAP + 0.3) rest();
  } else if (h.move === 'bars') {
    const n = h.half ? 3 : 2;
    if (h.step < n && h.t >= h.step * 0.95) {
      if (h.step === 0) {
        cast(TELL.bars + 0.4);
        h.rush = { x: p.x, z: p.z, yaw: Math.atan2(dx, dz) + (sim.random() - 0.5) * 0.9, far: 0, t: 0, hit: false };
      }
      // (The first has one right through you; and every one after is where the last wasn't.)
      const { x, z, yaw } = h.rush!;
      const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
      const s = h.step % 2 ? 0.5 : 0;
      const far = 2 * LINE_FAR;
      const [ax, az] = [x - fx * LINE_FAR + fz * s * BAR_GAP, z - fz * LINE_FAR - fx * s * BAR_GAP];
      for (let i = 0; i < BARS; i++) {
        const k = (i - (BARS - 1) / 2) * BAR_GAP;
        h.lines.push({ x: ax + fz * k, z: az - fx * k, yaw, t: TELL.bars, far });
      }
      kit.act('hunt.bars', { x: ax, y, z: az, yaw, pow: BARS });
      h.step++;
    }
    if (h.t >= TELL.bars + (n - 1) * 0.95 + 0.2) {
      h.rush = null;
      rest();
    }
  } else if (h.move === 'rush') {
    if (!h.rush) {
      if (h.step >= (h.half ? 3 : 2)) {
        rest();
        return true;
      }
      const at = ahead(TELL.rush * quick + d / RUSH_SPEED, 0.3);
      const yaw = Math.atan2(at.x - u.x, at.z - u.z);
      const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
      // (Through you and out the other side; but on the Stair, not off the edge of it.)
      let far = Math.min(34, Math.hypot(at.x - u.x, at.z - u.z) + 11);
      if (h.stair) {
        const b = u.x * fx + u.z * fz;
        far = Math.min(far, -b + Math.sqrt(Math.max(0, b * b - (u.x * u.x + u.z * u.z) + 24 * 24)));
      }
      h.rush = { x: u.x, z: u.z, yaw, far: Math.max(4, far), t: 0, hit: false };
      cast(TELL.rush * quick);
      h.step++;
      kit.act('hunt.rush', { x: u.x, y, z: u.z, yaw, pow: h.rush.far, rad: TELL.rush * quick });
      return true;
    }
    const r = h.rush;
    r.t += dt;
    u.yaw = r.yaw;
    const gone = (r.t - TELL.rush * quick) * RUSH_SPEED;
    if (gone > 0) {
      const k = Math.min(r.far, gone);
      const [fx, fz] = [Math.sin(r.yaw), Math.cos(r.yaw)];
      Object.assign(u, { x: r.x + fx * k, z: r.z + fz * k, state: 'move', timer: 0, moving: k < r.far, vx: k < r.far ? fx * 12 : 0, vz: k < r.far ? fz * 12 : 0 });
      const [ax, az] = [p.x - u.x, p.z - u.z];
      if (up && !r.hit && over < 2.2 && Math.abs(ax * fx + az * fz) < 2 && Math.abs(ax * fz - az * fx) < RUSH_WIDE) {
        r.hit = true;
        hurt(HARM.rush, 'rush');
      }
      if (gone > r.far + RUSH_SPEED * 0.22) h.rush = null;
    }
  } else if (h.move === 'leap') {
    if (!h.leap) {
      if (h.step >= (h.half ? 3 : 2)) {
        rest();
        return true;
      }
      h.leap = { x: u.x, z: u.z, fx: u.x, fz: u.z, t: 0 };
      cast(LEAP_UP);
      h.step++;
      kit.act('hunt.leap', { x: u.x, y, z: u.z, pow: 0 });
    }
    const l = h.leap;
    l.t += dt;
    const k = Math.min(1, Math.max(0, (l.t - LEAP_UP) / (TELL.leap - LEAP_UP)));
    if (l.t > LEAP_UP && l.t < LEAP_SET) {
      const q = 1 - Math.exp(-9 * dt);
      const at = ahead(TELL.leap - LEAP_SET, 0.25);
      l.x += (at.x - l.x) * q;
      l.z += (at.z - l.z) * q;
    }
    // (Up in a moment, and there till there's hardly time to look: and over you before that.)
    h.high = LEAP_HIGH * Math.min(1, Math.sin(Math.PI * Math.min(1, k)) * 1.7);
    const over_ = easeOut(Math.min(1, k * 1.5));
    Object.assign(u, { x: lerp(l.fx, l.x, over_), z: lerp(l.fz, l.z, over_) });
    if (k >= 1) {
      h.high = 0;
      if (up && Math.hypot(p.x - l.x, p.z - l.z) < LEAP_WIDE && over < 3) hurt(HARM.leap, 'leap');
      h.waves.push({ x: l.x, z: l.z, r: LEAP_WIDE, hit: Math.hypot(p.x - l.x, p.z - l.z) < LEAP_WIDE });
      h.leap = null;
    }
  } else {
    if (h.step === 0) {
      h.step = 1;
      cast(0.8);
      h.grasp = { x: p.x, z: p.z, t: 0 };
      kit.act('hunt.grasp', { x: p.x, y: p.y, z: p.z, pow: 0 });
    }
    if (h.t >= TELL.grasp + 0.1) rest();
  }
  return true;
}

/** For the screen: who it is, how they're holding up and what they're saying. */
export function huntView(h: Hunt, color: string): RivalView | null {
  const u = h.who;
  if (!u) return null;
  return { who: h.def.name, color, text: h.line ?? (lastWords(h) ? h.queue[0] : null), hint: h.hintLeft > 0 ? h.hint : null, foe: h.over ? null : Math.max(0, Math.round((u.hp / u.maxHp) * 100) / 100), name: h.def.name, waits: lastWords(h), element: u.element };
}

/** ...and when there's somebody else there with something to say about it. */
export function huntTalk(r: Rival, v: RivalView): RivalView {
  const said = v.text ? null : rivalView(r);
  return said?.text ? { ...v, who: said.who, color: said.color, text: said.text, waits: said.waits } : v;
}

// ---------------------------------------------------------------------------------------------------------------------
// What it looks like: a warm warning on the ground, whoever's it is; then whatever they're made of, up out of it.

const WARN = '#ff9a3a';
const LINK = 2;
/** Up out of the ground, in their own colour. */
function erupt(x: number, z: number, size: number, tall: number) {
  floor('burst', x, z, size * 2.2, 0.42, { grow: 1.25 });
  card({ tile: 'column', x, y: ground(x, z), z, size, tall, life: 0.5, face: 'stand', hot: 0.9 });
  sparks(x, ground(x, z) + 0.4, z, 10, 9, { life: 0.6, size: 0.32, color: '#ffffff', fadeTo: st.c.color, gravity: 11, drag: 1.2 });
}

/** They're open: a ring of gold round their feet, closing as the moment runs out. */
defineAct('hunt.open', OPEN, () => {
  const u = st.c.victims[0]?.u;
  if (!u || u.state === 'dead') return;
  if (on(0)) {
    sound('clang_big', u.x, u.z, 60, 0.7);
    sparks(u.x, u.y + 1.6, u.z, 18, 7, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: '#ffe27a', gravity: 8, drag: 1.2 });
  }
  const wide = u.def.scale;
  // (Off the ground: that's all holes by now, and it'd be down in one.)
  prop(0, 'circle', u.x, u.y + 0.4 * wide, u.z, wide * (0.8 + 1.3 * (1 - st.t / OPEN)), 0.95, '#ffe27a');
  prop(1, 'circle', u.x, u.y + 0.42 * wide, u.z, wide * 0.8, 0.6 + 0.3 * Math.sin(st.t * 16), '#ffffff');
});
defineAct('hunt.mark', TELL.marks + 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = TELL.marks;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, MARK_WIDE, 0.4 + 0.6 * k, WARN);
    prop(1, 'circle', x, y + 0.13, z, MARK_WIDE * k, 0.75);
  }
  if (st.c.element === 'frost' && st.t > T) prop(2, 'spire', x, y, z, 1.5, 1 - seg(T + 0.3, T + 0.55)).h = 3.4 * easeOut(seg(T, T + 0.1));
  if (!on(T)) return;
  erupt(x, z, 2.6, 7);
  ringOut(x, z, 1, 6.5, 0.35);
  scorch(x, z, 1.4);
  light(x, y + 2, z, 7, 15, 0.22);
  shake(0.28 * felt(x, z));
  sound('hit_spell', x, z, 60, 0.75);
});
defineAct('hunt.ring', TELL.ring + 1.7, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = TELL.ring;
  if (on(0)) sound('charge', x, z, 60, 0.7);
  // (One of several: each of them's struck.)
  if (st.c.pow && on(T)) sound('bell', x, z, 120, 1);
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, 4.5 * easeOut(seg(0, 0.3)), 0.4 + 0.6 * k, WARN);
    prop(1, 'circle', x, y + 0.13, z, lerp(9, 1.5, k), 0.7 * k);
    return;
  }
  const r = 1.5 + (st.t - T) * WAVE_SPEED;
  if (r < WAVE_FAR) {
    const fade = 1 - (r / WAVE_FAR) ** 3;
    // A low wall of it, going out: jump.
    prop(0, 'circle', x, y + 0.25, z, r, fade, WARN);
    prop(1, 'circle', x, y + 0.5, z, r * 0.97, 0.8 * fade);
    beats(T, T + (WAVE_FAR - 1.5) / WAVE_SPEED, 12, (i) => {
      for (let j = 0; j < 7; j++) {
        const a = (j / 7) * Math.PI * 2 + i * 0.7;
        const px = x + Math.sin(a) * r;
        const pz = z + Math.cos(a) * r;
        card({ tile: 'column', x: px, y: ground(px, pz) - 0.1, z: pz, size: 1.7, tall: 1.5, life: 0.26, face: 'stand', hot: 0.8 });
      }
    });
  }
  if (!on(T)) return;
  floor('burst', x, z, 9, 0.5, { grow: 1.3 });
  ringOut(x, z, 1.5, WAVE_FAR * 2, (WAVE_FAR - 1.5) / WAVE_SPEED, { alpha: 0.5 });
  scorch(x, z, 3);
  sparks(x, y + 0.5, z, 26, 12, { life: 0.8, size: 0.4, color: '#ffffff', fadeTo: st.c.color, gravity: 13, drag: 1 }, true);
  light(x, y + 2, z, 12, 28, 0.35);
  shake(0.75 * felt(x, z));
  sound('explosion', x, z, 90, 0.9);
  sound('rumble', x, z, 90, 0.7);
});
defineAct('hunt.lines', TELL.lines + 0.7, () => {
  const { ax: x, az: z, yaw, pow: n } = st.c as { ax: number; az: number; yaw: number; pow: number };
  const T = TELL.lines;
  const y = ground(x, z);
  if (on(0)) sound('charge', x, z, 60, 0.7);
  for (let i = 0; i < n; i++) {
    const a = yaw + (i / n) * Math.PI * 2;
    const at = (k: number) => [x + Math.sin(a) * k, z + Math.cos(a) * k] as const;
    const [sx, sz] = at(1.6);
    const [tx, tz] = at(LINE_FAR);
    if (st.t < T) {
      const k = seg(0, T);
      propTo(i, 'beam', sx, y + 0.15, sz, tx, ground(tx, tz) + 0.15, tz, 0.08 + 0.14 * k, 0.45 + 0.55 * k, WARN).m = 2;
    } else if (during(T, T + 0.32)) {
      const k = seg(T, T + 0.32);
      propTo(i, 'beam', sx, y + 0.7, sz, tx, ground(tx, tz) + 0.7, tz, 0.9 * (1 - k * k), 1 - k).m = 2;
    }
    beats(T, T + 0.2, 4, (j) => {
      const [px, pz] = at(3.5 + j * 6 + rnd(i * 4 + j) * 2);
      card({ tile: 'column', x: px, y: ground(px, pz), z: pz, size: 1.9, tall: 4.5, life: 0.4, face: 'stand', hot: 0.9 });
      if (j % 2 === 0) sparks(px, ground(px, pz) + 0.4, pz, 5, 8, { life: 0.5, size: 0.28, color: '#ffffff', fadeTo: st.c.color, gravity: 10, drag: 1.4 });
    });
  }
  if (!on(T)) return;
  light(x, y + 2, z, 12, 28, 0.28);
  shake(0.45 * felt(x, z));
  sound('explosion', x, z, 80, 0.8);
});
/** Side by side, the whole way across. */
defineAct('hunt.bars', TELL.bars + 0.7, () => {
  const { ax: x, az: z, yaw, pow: n } = st.c as { ax: number; az: number; yaw: number; pow: number };
  const T = TELL.bars;
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const mid = [x + fx * LINE_FAR, z + fz * LINE_FAR] as const;
  const y = ground(mid[0], mid[1]);
  if (on(0)) sound('charge', mid[0], mid[1], 60, 0.7);
  for (let i = 0; i < n; i++) {
    const k = (i - (n - 1) / 2) * BAR_GAP;
    const at = (q: number) => [x + fz * k + fx * q, z - fx * k + fz * q] as const;
    const [sx, sz] = at(0);
    const [tx, tz] = at(2 * LINE_FAR);
    if (st.t < T) {
      const w = seg(0, T);
      propTo(i, 'beam', sx, y + 0.15, sz, tx, y + 0.15, tz, 0.2 + 0.4 * w, 0.45 + 0.55 * w, WARN).m = 2;
    } else if (during(T, T + 0.32)) {
      const w = seg(T, T + 0.32);
      propTo(i, 'beam', sx, y + 0.7, sz, tx, y + 0.7, tz, 0.95 * (1 - w * w), 1 - w).m = 2;
    }
    if (on(T))
      for (let j = 0; j < 6; j++) {
        const [px, pz] = at(LINE_FAR + (j - 2.5) * 6 + rnd(i * 6 + j) * 3);
        card({ tile: 'column', x: px, y: ground(px, pz), z: pz, size: 1.6, tall: 4.2, life: 0.38, face: 'stand', hot: 0.9 });
        if (j % 3 === 0) sparks(px, ground(px, pz) + 0.4, pz, 4, 8, { life: 0.5, size: 0.28, color: '#ffffff', fadeTo: st.c.color, gravity: 10, drag: 1.4 });
      }
  }
  if (!on(T)) return;
  light(mid[0], y + 3, mid[1], 12, 34, 0.28);
  shake(0.45);
  sound('explosion', mid[0], mid[1], 80, 0.8);
});
/** The lane they're about to come down (so long, and after so long); and what they kick up on the way. */
defineAct('hunt.rush', 2.4, () => {
  const { ax: x, az: z, yaw, pow: far, rad: T } = st.c as { ax: number; az: number; yaw: number; pow: number; rad: number };
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const y = ground(x, z);
  if (on(0)) sound('charge', x, z, 60, 0.8);
  if (st.t < T) {
    const k = seg(0, T);
    for (const s of [-1, 1]) {
      const [ox, oz] = [fz * RUSH_WIDE * s, -fx * RUSH_WIDE * s];
      propTo(s > 0 ? 0 : 1, 'beam', x + ox, y + 0.15, z + oz, x + ox + fx * far, y + 0.15, z + oz + fz * far, 0.1 + 0.1 * k, 0.5 + 0.5 * k, WARN).m = 2;
    }
    // (Filling up, from their end to the other.)
    propTo(2, 'beam', x, y + 0.12, z, x + fx * far * k, y + 0.12, z + fz * far * k, RUSH_WIDE * 0.62, 0.5, WARN).m = 2;
    return;
  }
  if (on(T)) {
    sound('whoosh', x, z, 80, 1);
    ringOut(x, z, 1, 9, 0.35);
  }
  const n = Math.max(3, Math.round(far / 2.4));
  beats(T, T + far / RUSH_SPEED, n, (i) => {
    const [px, pz] = [x + (fx * far * i) / n, z + (fz * far * i) / n];
    erupt(px, pz, 1.7, 3.4);
    shake(0.25 * felt(px, pz));
    if (i % 3 === 0) sound('slam', px, pz, 60, 0.6);
  });
});
/** Up they go; there's their shadow, and it's after you; and down. */
defineAct('hunt.leap', TELL.leap + (WAVE_FAR - LEAP_WIDE) / WAVE_SPEED, () => {
  const T = TELL.leap;
  const l = st.sim.battle?.hunt?.leap;
  if (l && st.t < T) [st.c.mem[0], st.c.mem[1]] = [l.x, l.z];
  const x = st.c.mem[0] ?? st.c.ax;
  const z = st.c.mem[1] ?? st.c.az;
  const y = ground(x, z);
  if (on(LEAP_UP)) {
    sound('slam', st.c.ax, st.c.az, 80, 0.8);
    floor('burst', st.c.ax, st.c.az, 7, 0.45, { grow: 1.3 });
    shake(0.4 * felt(st.c.ax, st.c.az));
  }
  if (st.t < T) {
    if (st.t < LEAP_UP) return;
    const k = seg(LEAP_UP, T);
    const set = st.t > LEAP_SET;
    prop(0, 'circle', x, y + 0.1, z, LEAP_WIDE, set ? 1 : 0.55, set ? '#ff5a3a' : WARN);
    prop(1, 'circle', x, y + 0.14, z, LEAP_WIDE * k, 0.8, set ? '#ff5a3a' : WARN);
    if (on(LEAP_SET)) sound('whoosh', x, z, 60, 0.8);
    return;
  }
  const r = LEAP_WIDE + (st.t - T) * WAVE_SPEED;
  const fade = Math.max(0, 1 - (r / WAVE_FAR) ** 3);
  prop(0, 'circle', x, y + 0.25, z, r, fade, WARN);
  prop(1, 'circle', x, y + 0.5, z, r * 0.97, 0.8 * fade);
  if (!on(T)) return;
  erupt(x, z, 5, 9);
  floor('burst', x, z, 11, 0.55, { grow: 1.3 });
  ringOut(x, z, 1.5, WAVE_FAR * 2, (WAVE_FAR - 1.5) / WAVE_SPEED, { alpha: 0.5 });
  scorch(x, z, 3.2);
  light(x, y + 2, z, 14, 30, 0.35);
  shake(0.9 * felt(x, z));
  sound('explosion', x, z, 90, 1);
  sound('slam', x, z, 90, 1);
});
defineAct('hunt.grasp', TELL.grasp + 1.3, () => {
  const T = TELL.grasp;
  const g = st.sim.battle?.hunt?.grasp;
  if (g && st.t < T) {
    st.c.mem[0] = g.x;
    st.c.mem[1] = g.z;
  }
  const x = st.c.mem[0] ?? st.c.ax;
  const z = st.c.mem[1] ?? st.c.az;
  const y = ground(x, z);
  if (on(0)) sound('shimmer', x, z, 60, 0.8);
  if (st.t < T) {
    const set = st.t > FOLLOW;
    prop(0, 'circle', x, y + 0.1, z, GRASP_WIDE, set ? 1 : 0.55, set ? '#ff5a3a' : WARN);
    prop(1, 'circle', x, y + 0.14, z, GRASP_WIDE * lerp(1.9, 1, seg(FOLLOW, T)), 0.6);
    if (on(FOLLOW)) sound('block', x, z, 50, 0.8);
    return;
  }
  if (on(T)) {
    ringOut(x, z, 5, 1, 0.25);
    light(x, y + 1, z, 7, 14, 0.25);
    sound('clang_big', x, z, 50, 0.6);
    st.c.mem[2] = (st.p.bound ?? 0) > 0 ? 1 : 0;
  }
  if (!st.c.mem[2] || (st.p.bound ?? 0) <= 0) return;
  const k = Math.min(1, (st.p.bound ?? 0) * 3);
  prop(0, 'circle', x, y + 0.1, z, GRASP_WIDE * 0.7, k);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    propTo(1 + i, 'chain', x + Math.sin(a) * 2, y + 0.1, z + Math.cos(a) * 2, st.p.x, st.p.y + 1.1, st.p.z, 0.2, k).h = 0.12;
  }
});
/** What ties them to those standing in front of them: cut it by putting down whoever's at the other end. */
defineAct('hunt.guard', LINK, () => {
  const [boss, ...rest] = st.c.victims.map((v) => v.u);
  if (!boss || boss.state === 'dead') return;
  if (!rest.some((g) => g.state !== 'dead')) return;
  prop(0, 'dome', boss.x, boss.y, boss.z, 2.1 * boss.def.scale * 0.62, 0.5 + 0.12 * Math.sin(st.t * 7));
  rest.forEach((g, i) => {
    if (g.state === 'dead') return;
    propTo(1 + i, 'beam', g.x, g.y + 1.4, g.z, boss.x, boss.y + 1.2 * boss.def.scale, boss.z, 0.12 + 0.04 * Math.sin(st.t * 9 + i), 0.9).m = 2;
  });
});
/** They come in: a crack in the ground, and up. */
defineAct('hunt.arrive', 1.8, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) {
    sound('rumble', x, z, 140, 1);
    ringOut(x, z, 2, 26, 0.8);
    floor('burst', x, z, 13, 0.7, { grow: 1.3 });
    light(x, y + 3, z, 14, 36, 0.6);
    shake(0.8 * felt(x, z));
  }
  beats(0, 0.9, 7, (i) => {
    const a = i * 2.4;
    erupt(x + Math.sin(a) * (2 + i * 0.5), z + Math.cos(a) * (2 + i * 0.5), 2.4, 8);
  });
});
/** And go: it all comes apart. */
defineAct('hunt.fall', 2.4, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('charge', x, z, 140, 1);
  beats(0, 1.1, 12, (i) => {
    const a = i * 2.4;
    sparks(x + Math.sin(a) * 1.5, y + 1 + (i % 4), z + Math.cos(a) * 1.5, 7, 5, { life: 1.1, size: 0.36, color: '#ffffff', fadeTo: st.c.color, gravity: -3, drag: 1.8 });
  });
  if (st.t < 1.2) prop(0, 'pillar', x, y, z, 1.2 + 1.6 * seg(0, 1.2), 0.75 * seg(0, 0.4)).h = 40;
  if (!on(1.2)) return;
  erupt(x, z, 6, 16);
  ringOut(x, z, 2, 40, 0.9);
  light(x, y + 4, z, 18, 50, 0.7);
  shake(1);
  sound('explosion', x, z, 180, 1);
  sound('boom', x, z, 180, 1);
});
