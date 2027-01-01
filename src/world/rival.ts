/* Perrin Rook on a contract (act two of the story: what's said, and what it means, is in engine/story.ts).

   Against you: some way into a front they come down out of the storm in front of you, say their piece, and it's a duel in
   the middle of the war, with the armies giving you room. Beaten, they tell you what they've found, and go; and an army
   that has lost its mage loses heart.

   Beside you: they're with you from the start of a raid, talk while the field's quiet, follow your special move with
   something of their own, and can be hurt, but only to one knee.

   The sim runs it (`stepRival`) and the screen shows what `rivalView` says. */
import { jobOf } from '../engine/after';
import { BELL, HILL, TOMBS, TRUCE } from '../engine/records';
import { AGAIN, FELL, GATE, KNEE, PRACTISED, RESCUE, RISING, SIEGE, STAYED, type Meeting, type RivalCall, type Said, TEAMWORK, type Voice } from '../engine/story';
import type { Element } from '../engine/types';
import { reading, SPEAKER } from './exam';
import { ARRIVE, type RookMove } from './rook';
import type { Sim, Unit } from './sim';

export interface Rival {
  call: RivalCall;
  rook: Unit | null;
  /** On their way; coming down; here; beaten, and talking; and gone. (Beside you, they're only ever here.) */
  stage: 'wait' | 'arrive' | 'here' | 'yield' | 'gone';
  /** Seconds into that; and that you've been on the field. */
  t: number;
  clock: number;
  line: string | null;
  lineLeft: number;
  /** Nobody's fighting: what's said waits till you go on, with you stood still for it; and you have gone on. */
  calm?: boolean;
  read?: boolean;
  /** Whose line it is (Perrin's, unless it says). */
  voice: Voice;
  queue: Said[];
  hint: string;
  hintLeft: number;
  /** For the pay slip. */
  outcome: 'beaten' | 'beside' | 'met' | undefined;
  /** How things were a step ago. */
  wave: number;
  surge: number;
  away: boolean;
  /** Seconds left on one knee. */
  knee: number;
  /** Seconds before they'll come to your rescue again. */
  saveIn?: number;
  /** Lines used up, so none comes twice running. */
  said: number;
  /** The war's won but for them: their army's spent, and it isn't over till the two of you have settled it. */
  last?: boolean;
  /** Beside you, with the last wave down: they've started on what they found. */
  told?: boolean;
}

/** What it may ask of the sim. */
export interface RivalKit {
  /** How sharp he is, for somebody who's beaten him this many times. */
  keen(grown: number): number;
  /** Rook, for a side, at a spot. */
  spawn(team: 0 | 1, x: number, z: number): Unit;
  remove(u: Unit): void;
  act(id: string, x: number, z: number, u?: Unit): void;
  lock(u: Unit): void;
  put(u: Unit, x: number, z: number): void;
  /** The armies stand back from a spot. */
  room(x: number, z: number, r: number): void;
  feed(text: string): void;
  /** Their army loses heart: this share of the reserves it came with. */
  dismay(share: number): number;
  /** Your side's name for who hired them. */
  hirer: string;
}

/** On a front they come once you've been at it this long, or have bled this share of the enemy's reserves. */
const COME = { time: 24, least: 7, left: 0.8 };
const FROM = 24;
/** Beaten at this share of their health. */
const DONE = 0.08;
const DISMAY = 0.14;
const TALK = 2.6;
const KNEE_TIME = 6;
const APART = 34;
/** The armies keep this far from the two of you. */
const ROOM = 11.5;

export const makeRival = (call: RivalCall): Rival => ({ call, rook: null, stage: 'wait', t: 0, clock: 0, line: null, lineLeft: 0, voice: 'rook', queue: [], hint: '', hintLeft: 0, outcome: undefined, wave: 1, surge: 0, away: true, knee: 0, said: 0 });

/** Whether they've still got something to tell you, that you'll only hear by beating them: the war waits for it. (Won
 *  too soon, with an army felled at a stroke, it'd be over with them hardly scratched, and the story stuck.) */
export const owed = (r: Rival) => r.call.side === 'foe' && !r.call.path && !r.call.again && (r.stage === 'wait' || r.stage === 'arrive' || r.stage === 'here');
/** Their army's spent, and there's only them left. */
export function lastStand(r: Rival, kit: Pick<RivalKit, 'feed' | 'lock'>) {
  if (r.last) return;
  r.last = true;
  kit.feed('Their line’s broken! Only Perrin Rook is left.');
  r.hint = 'You’ve won the field. Now beat Perrin!';
  r.hintLeft = 5;
  if (r.stage !== 'here') return;
  sayNext(r, [STAYED]);
  if (r.rook) kit.lock(r.rook);
}

/** Beside you, and the last wave's down: what they found, said once, in the quiet. The win waits till they've finished
 *  (a tap hurries them, as ever). */
export function lastWord(r: Rival): boolean {
  const { call } = r;
  if (call.side !== 'ally' || call.again || call.path || call.staged) return false;
  if (!r.told) {
    r.told = true;
    const found = meeting(call).found;
    if (found) {
      sayNext(r, found);
      r.hint = 'Perrin’s found something';
      r.hintLeft = 4;
    }
  }
  return !!r.line || r.queue.length > 0;
}

export function say(r: Rival, lines: Said[]) {
  r.queue = [...lines];
  r.line = null;
  r.lineLeft = 0;
}
/** The same, once whoever's talking has finished. */
export function sayNext(r: Rival, lines: Said[]) {
  if (!r.line && !r.queue.length) say(r, lines);
  else r.queue.push(...lines);
}
/** One of these, not the one you had last. */
const oneOf = (r: Rival, lines: string[]) => [lines[(r.call.seed + r.said++) % lines.length]];
/** You've done something together (see backtoback.ts), and he's somebody who'd mention it. (His own follow-up to your move was in it.) */
export function wellDone(r: Rival, surge: number) {
  r.surge = surge;
  if (!r.line && !r.queue.length) say(r, oneOf(r, TEAMWORK));
}
/** On to the next thing being said (a tap on it). */
export function hurryRival(r: Rival) {
  r.lineLeft = Math.min(r.lineLeft, 0.01);
  r.read = !!r.line;
}
/** They're talking to you, and it's waiting for you to go on. */
export const awaits = (r: Rival) => !!r.calm && (!!r.line || r.queue.length > 0);
export function warnRival(r: Rival, move: RookMove) {
  if (move !== 'vanish') return;
  r.hint = 'Perrin’s gone. Get out of the ring!';
  r.hintLeft = 3;
}
/** (The siege has a script of its own: see siege.ts.) */
const meeting = (call: RivalCall): Pick<Meeting, 'hello' | 'yield' | 'waves' | 'found'> => (call.job ? jobOf(call.job, call.contract)! : call.contract === GATE ? { hello: SIEGE.hello as string[] } : call.contract === BELL ? { hello: TRUCE.hello as string[] } : call.contract === TOMBS ? { hello: HILL[call.road ?? 'overthrow'].hello as string[] } : RISING[call.contract]);
function to(r: Rival, stage: Rival['stage']) {
  r.stage = stage;
  r.t = 0;
}

export function stepRival(r: Rival, sim: Sim, dt: number, kit: RivalKit) {
  const { call } = r;
  const p = sim.player;
  const here = p.down === 0 && !p.travel;
  const b = sim.battle!;
  r.t += dt;
  r.hintLeft = Math.max(0, r.hintLeft - dt);
  if (here) r.clock += dt;
  if (r.line && (r.lineLeft -= dt) <= 0 && (!r.calm || r.read)) r.line = null;
  // (Not to nobody: it waits till you've landed. Going down, you still hear them.)
  if (!r.line && r.queue.length && (here || (r.clock > 0 && p.down > 0))) {
    const next = r.queue.shift()!;
    [r.voice, r.line] = typeof next === 'string' ? ['rook', next] : next;
    r.lineLeft = reading(r.line);
    r.read = false;
  }
  if (call.path || call.staged) return; // (the Sundering has a script of its own: see sunder.ts; and so do the nights between: night.ts)
  if (call.side === 'ally') {
    beside(r, sim, dt, kit, here);
    return;
  }
  const meet = meeting(call);
  const u = r.rook;
  const m = u?.rook;
  if (r.stage === 'wait') {
    if (!here || r.clock < COME.least) return;
    if (r.clock < COME.time && b.tickets[1] > b.contract.reserves * 7 * COME.left) return;
    // In front of you, from their side of the field.
    const x = p.x + Math.sin(p.yaw) * 3;
    const n = kit.spawn(1, x, p.z - 9);
    r.rook = n;
    n.leap = FROM;
    Object.assign(n.rook!, { role: 'still', grown: call.grown, keen: kit.keen(call.grown) });
    n.rook!.mark = { x: p.x, z: p.z };
    kit.act('rook.arrive', n.x, n.z);
    kit.feed(`${kit.hirer} has hired Perrin Rook!`);
    r.outcome = 'met';
    to(r, 'arrive');
  } else if (r.stage === 'arrive' && u && m) {
    kit.room(u.x, u.z, ROOM);
    // (Straight down, in the last of it.)
    u.leap = r.t < ARRIVE ? FROM * Math.min(1, Math.max(0, (ARRIVE - r.t) / 0.22)) : 0;
    m.mark = { x: p.x, z: p.z };
    if (r.t < ARRIVE) return;
    if (r.said === 0) {
      say(r, call.again ? oneOf(r, AGAIN.foe.hello) : [...meet.hello, ...(call.grown > 0 ? [PRACTISED[Math.min(call.grown, PRACTISED.length) - 1]] : [])]);
      r.said ||= 1;
      if (here) kit.lock(u);
      return;
    }
    // (They let you hear the first of it. The rest they'll say over the spear.)
    if (r.t < ARRIVE + TALK) return;
    r.away = false;
    Object.assign(m, { role: 'duel', move: 'rest', wait: 0.4, t: 0 });
    to(r, 'here');
  } else if (r.stage === 'here' && u && m) {
    if (!here) {
      // You've gone down. They wait for you, where they are.
      if (!r.away) {
        r.away = true;
        if (p.down > 0) {
          say(r, oneOf(r, FELL.foe));
          m.ease = Math.max(0.5, m.ease * 0.85);
          if (!r.last) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.1);
        }
        Object.assign(m, { role: 'still', bolts: [], home: { x: u.x, z: u.z }, mark: { x: p.x, z: p.z } });
        Object.assign(u, { state: 'move', timer: 0, leap: 0, brace: 0 });
      }
      return;
    }
    if (r.away) {
      r.away = false;
      Object.assign(m, { role: 'duel', move: 'rest', wait: 1.2, t: 0 });
    }
    if (Math.hypot(u.x - p.x, u.z - p.z) < 16) kit.room((u.x + p.x) / 2, (u.z + p.z) / 2, ROOM);
    if (u.hp > u.maxHp * DONE) return;
    r.outcome = 'beaten';
    r.hintLeft = 0;
    u.team = 0;
    Object.assign(u, { state: 'move', timer: 0, brace: 0, leap: 0, stun: 0, down: 0, burn: 0, slow: 0, frozen: 0 });
    Object.assign(m, { role: 'still', bolts: [], home: { x: u.x, z: u.z }, mark: { x: p.x, z: p.z } });
    const lost = kit.dismay(DISMAY);
    kit.feed(r.last ? 'Perrin Rook is beaten!' : `Perrin Rook is beaten! ${lost} of their reserves lose heart.`);
    say(r, call.again ? oneOf(r, AGAIN.foe.yield) : meet.yield!);
    to(r, 'yield');
  } else if (r.stage === 'yield' && u && m) {
    m.mark = { x: p.x, z: p.z };
    kit.room((u.x + p.x) / 2, (u.z + p.z) / 2, ROOM - 2);
    if (r.line || r.queue.length) return;
    kit.act('rook.vanish', u.x, u.z, u);
    to(r, 'gone');
  } else if (r.stage === 'gone' && u && r.t > 0.2) {
    kit.remove(u);
    r.rook = null;
  }
}

function beside(r: Rival, sim: Sim, dt: number, kit: RivalKit, here: boolean) {
  const { call } = r;
  const meet = meeting(call);
  const p = sim.player;
  const b = sim.battle!;
  if (!r.rook) {
    r.rook = kit.spawn(0, p.x + 3, p.z - 2);
    Object.assign(r.rook.rook!, { role: 'fight', move: 'idle', phase: 2, wait: 0.5 });
    r.outcome = 'beside';
    to(r, 'here');
  }
  const u = r.rook;
  const m = u.rook!;
  if (here && r.away) {
    r.away = false;
    if (r.said === 0) {
      r.queue.unshift(...(call.again ? oneOf(r, AGAIN.ally.hello) : meet.hello));
      r.said ||= 1;
    }
  } else if (!here && !r.away) {
    r.away = true;
    if (p.down > 0) say(r, oneOf(r, FELL.ally));
  }
  // Left behind (or you've been dropped somewhere else): they come to you by the quick way.
  if (here && (p.onGround || p.wings?.open) && m.role === 'fight' && !u.leap && Math.hypot(u.x - p.x, u.z - p.z) > APART) {
    kit.act('rook.vanish', u.x, u.z);
    kit.put(u, p.x + Math.cos(p.yaw) * 3, p.z - Math.sin(p.yaw) * 3);
    kit.act('rook.vanish', u.x, u.z);
    Object.assign(m, { move: 'rest', wait: 0.3, t: 0 });
  }
  // The field's quiet for a moment, and there's something to look at.
  const next = b.waveTimer > 0 ? b.wave + 1 : b.wave;
  if (next > r.wave) {
    r.wave = next;
    const lines = call.again ? undefined : meet.waves?.[next];
    if (lines) r.queue.push(...lines);
  }
  // Your special move, and then theirs.
  if (r.surge >= 1 && p.surge < 1 && m.role === 'fight') m.next = 'leap';
  r.surge = p.surge;
  // You're in trouble: gone from where they were, and down in the middle of whoever's round you.
  r.saveIn = (r.saveIn ?? 0) - dt;
  if (here && r.saveIn <= 0 && m.role === 'fight' && (m.move === 'idle' || m.move === 'rest') && p.hp < (sim.worn?.maxHp ?? 100) * 0.4) {
    const on = sim.units.filter((f) => f.team === 1 && f.state !== 'dead' && f.target === 'player' && !f.def.ranged && Math.hypot(f.x - p.x, f.z - p.z) < 6);
    if (on.length >= 2) {
      r.saveIn = 16;
      m.next = 'vanish';
      if (m.move === 'rest') m.wait = 0;
      if (!r.line && !r.queue.length) say(r, oneOf(r, RESCUE));
    }
  }
  // Down, but only to one knee.
  if (m.role === 'fight' && u.hp <= u.maxHp * 0.03) {
    r.knee = KNEE_TIME;
    Object.assign(m, { role: 'still', bolts: [], home: { x: u.x, z: u.z } });
    // (Spear across them, till they have their breath back.)
    Object.assign(u, { state: 'move', timer: 0, leap: 0, brace: KNEE_TIME, stun: 0, burn: 0 });
    if (!r.line && !r.queue.length) say(r, oneOf(r, KNEE));
  }
  if (r.knee > 0) {
    m.mark = { x: p.x, z: p.z };
    u.hp = Math.min(u.maxHp * 0.7, u.hp + (u.maxHp * 0.7 * dt) / KNEE_TIME);
    if ((r.knee -= dt) <= 0) {
      u.brace = 0;
      Object.assign(m, { role: 'fight', move: 'rest', wait: 0.2, t: 0 });
    }
  }
}

/** What the screen shows of it. */
export interface RivalView {
  who: string;
  color: string;
  text: string | null;
  hint: string | null;
  /** Whoever you're up against: their health (0 to 1) while it's a duel, and their name. */
  foe: number | null;
  name: string;
  /** What they're made of, if they're anything in particular (see engine/affinity.ts). */
  element?: Element;
  /** What's said stays up until they go on (see `awaits`). */
  waits: boolean;
}
export function rivalView(r: Rival, boss?: Unit | null, as: Voice = 'arbiter'): RivalView | null {
  const foe = boss ? Math.max(0, Math.round((boss.hp / boss.maxHp) * 100) / 100) : r.call.side === 'foe' && r.rook && (r.stage === 'here' || r.stage === 'arrive') ? Math.max(0, Math.round((r.rook.hp / r.rook.maxHp) * 100) / 100) : null;
  const waits = awaits(r);
  if (!r.line && !waits && foe === null && r.hintLeft <= 0) return null;
  // (What's just about to be said, if nothing is yet: the box isn't to blink between one line and the next.)
  const next = waits && !r.line ? r.queue[0] : null;
  const [voice, text]: [Voice, string | null] = next ? (typeof next === 'string' ? ['rook', next] : next) : [r.voice, r.line];
  return { waits, who: SPEAKER[voice].name, color: SPEAKER[voice].color, text, hint: r.hintLeft > 0 ? r.hint : null, foe, name: SPEAKER[boss ? as : 'rook'].name, element: (boss ?? r.rook)?.element };
}
