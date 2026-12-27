/* Perrin Rook, the other candidate: a spear fighter with storm magic, and the first mage you ever fight one to one. Not
   one of the soldiers' minds (see stepUnit in sim.ts) but one of their own, made of moves that can each be read and
   answered: every one shows what it's about to do, does it, and leaves an opening after.

     lunge   a line lights along the ground, then nine metres of spear down it: step aside
     flurry  two thrusts and a wide sweep, up close: back off, or dash through the last
     bolts   rings on the ground where you are, and lightning into each: keep moving
     leap    gone up into the air, a great ring following you, then down on it: get out of it
     guard   spear across the body, until it's broken by a heavy blow or turns into a lunge
     vanish  gone in a bolt, and a ring under you: they're back in the middle of it, spear swinging (only once you've
             beaten them on a contract)

   Which of them comes next is what suits the moment, and what's been landing on you (see wits.ts): stand still and there's
   lightning on you, run in a straight line and it's where you're going, and with no dash left they come straight in. The
   more often you've beaten them the better they are at all of that; and they'll roll out from under what you throw.

   Hired beside you (see rival.ts), they do all of it to whoever's in the way (`fight`): first of all to whoever's on you,
   from the other side of them, with whichever move catches the most.

   The sim owns the world; this decides, and asks it through a `RookKit`. What each move looks like is a script (an act:
   see cutaway.ts) that only shows: the harm is all done here. */
import type { Element } from '../engine/types';
import type { ArbMind } from './arbiter';
import { beats, card, defineAct, during, easeIn, easeOut, ground, lerp, light, on, prop, propTo, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import type { Sim, Unit } from './sim';
import { felt, floor, jolt, ringOut, STORM, strike } from './spells';
import { rolledFar, ROLL_TIME } from './roll';
import { bound, incoming, type Lore, makeLore, weigh, whole } from './wits';

export type RookMove = 'idle' | 'lunge' | 'flurry' | 'bolts' | 'leap' | 'guard' | 'vanish' | 'rest';
export interface RookMind {
  /** What they're there to do: stand by, practise at their own post, fight beside you (in the exam as
      any soldier would; on a contract with all they have), or fight you. */
  role: 'still' | 'post' | 'ally' | 'fight' | 'duel';
  move: RookMove;
  /** Seconds into it, and how far through its steps. */
  t: number;
  step: number;
  /** Seconds before the next move, before they'll guard again, and for which nothing staggers them. */
  wait: number;
  guardIn: number;
  steady: number;
  /** Which way they're stepping round you. */
  side: 1 | -1;
  turnIn: number;
  /** Whom this move has already caught (you're 0). */
  hits: number[];
  /** Where the leap will come down, and how high up they are. */
  gx: number;
  gz: number;
  last: RookMove;
  /** 2 once they've stopped holding back. */
  phase: 1 | 2;
  /** How much they've learned from losing to you (0 to 3). */
  grown: number;
  /** 0..1: how little he wastes (see `keenness` in wits.ts). 0 the first time you meet, and beside you. */
  keen?: number;
  /** Been knocked down, off his feet or senseless, just now; and how long he'll not be had that way again. */
  held?: boolean;
  sure?: number;
  /** (Selwyn, to the King.) Down on one knee; and staying where they are, though you've moved off. */
  kneel?: boolean;
  stay?: boolean;
  /** What they'll do next, whatever they'd have chosen. */
  next?: RookMove;
  /** How hard they hit you (1; less after each time you fall). */
  ease: number;
  /** Harm taken lately, that adds up to a stagger; and blows caught on the guard. */
  hurt: number;
  caught: number;
  /** What one special move has done to them: it can only do so much (they ride it). */
  ridden?: { key: number; dealt: number };
  /** Lightning on its way down. */
  bolts: { x: number; z: number; t: number }[];
  /** Moves they've shown you (the first time, you're told what to do about it). */
  seen: Partial<Record<RookMove, boolean>>;
  /** Their post, for `post`, and what they look at while they stand. */
  home: { x: number; z: number };
  mark: { x: number; z: number };
  /** It isn't Rook at all: Arbiter Selwyn (see arbiter.ts), who's fought the same way but thinks for herself. */
  arb?: ArbMind;
  /** Nor is this: it's the King, as he's known or as he was, or something that only looks like him (see king.ts). */
  king?: 'king' | 'lorne' | 'shade';
  /** In the Concord's coat; and the last push of it, while it lasts (see sunder.ts). */
  coat?: boolean;
  /** How fast they're walking along with you, if they are (see keepUp). */
  gait?: number;
  clash?: { k: number; t: number } | null;
  /** What's been working on you; moves since the last leap; and seconds before they'll roll clear of anything again. */
  lore: Lore;
  sinceLeap: number;
  rollIn: number;
  /** Beside you: whoever they're on. */
  on?: number;
}

export interface RookKit {
  move(u: Unit, dx: number, dz: number): void;
  /** You're hurt by this share of your whole health. */
  hurt(share: number, u: Unit): void;
  /** Fighting beside you: everyone there is to fight; and one of them caught by a move worth `share`. */
  foes(): Unit[];
  harm(foe: Unit, share: number, u: Unit): void;
  /** A practice blow on the dummy at `at`: it shows, and does nothing. */
  rap(at: { x: number; z: number }): void;
  /** They're somewhere else, all at once. */
  put(u: Unit, x: number, z: number): void;
  act(id: string, element: Element, o: { x: number; y: number; z: number; yaw?: number; pow: number; rad?: number; targets?: Unit[]; color?: string }): void;
}

/** Someone to fight. */
type Mark = { x: number; y: number; z: number; vx: number; vz: number };

export const makeMind = (x: number, z: number): RookMind => ({ role: 'still', move: 'rest', t: 0, step: 0, wait: 1, guardIn: 3, steady: 0, side: 1, turnIn: 2, hits: [], grown: 0, gx: x, gz: z, last: 'rest', phase: 1, ease: 1, hurt: 0, caught: 0, bolts: [], seen: {}, home: { x, z }, mark: { x, z: z - 3 }, lore: makeLore(), sinceLeap: 0, rollIn: 2 });

/** Walking along with you, to a spot that goes where you go: off once it's left them behind, up to speed and down again,
 *  and there before they stop. True while they're on their way (and looking where they're going). */
export function keepUp(u: Unit, x: number, z: number, dt: number, walk: (u: Unit, dx: number, dz: number) => void): boolean {
  const m = u.rook!;
  const dx = x - u.x;
  const dz = z - u.z;
  const d = Math.hypot(dx, dz);
  // (They don't shuffle about every time you turn round.)
  const want = d > (m.gait ? 0.5 : 2.4) ? Math.min(9, 1 + d * 2) : 0;
  const was = m.gait ?? 0;
  m.gait = want > was ? Math.min(want, was + 22 * dt) : Math.max(want, was - 30 * dt);
  if (m.gait <= 0 || d < 0.05) {
    m.gait = 0;
    return false;
  }
  const v = Math.min(d, m.gait * dt) / d;
  walk(u, dx * v, dz * v);
  m.mark = { x: u.x + (dx / d) * 5, z: u.z + (dz / d) * 5 };
  return true;
}

/** The seconds each move shows itself before it lands. */
export const TELL = { lunge: 0.72, stab: 0.42, sweep: 0.6, bolt: 0.95, leap: 1.75, fall: 0.5, vanish: 1.05 };
export const BOLT_WIDE = 2.3;
export const LEAP_WIDE = 5.2;
export const VANISH_WIDE = 3.5;
/** Out of sight: this high. */
const GONE = 60;
const LUNGE_FAR = 9.5;
const LUNGE_TIME = 0.2;
const STAB_REACH = 4;
const SWEEP_REACH = 4.7;
/** Shares of your health. */
const HARM = { lunge: 0.13, stab: 0.07, sweep: 0.12, bolt: 0.11, leap: 0.2, vanish: 0.13 };
const STAGGER = 0.13;
/** The most a single special move or great spell takes off them. */
const RIDE = 0.28;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** They wind up a blow: the scene plays it to land `time` from now (`swing` says which: 0 a thrust, 2 a sweep, 3 the
    spear raised to call the storm). */
function windUp(u: Unit, time: number, swing: number) {
  u.state = 'windup';
  u.timer = time;
  u.swing = swing;
  u.blows++;
}
function begin(m: RookMind, u: Unit, move: RookMove) {
  Object.assign(m, { move, t: 0, step: 0, hits: [], caught: 0 });
  if (move !== 'idle' && move !== 'rest') m.last = move;
  if (move !== 'guard') u.brace = 0;
}
function rest(m: RookMind, u: Unit, time: number) {
  begin(m, u, 'rest');
  u.state = 'recover';
  u.timer = time;
  u.leap = 0;
  m.wait = time * (m.phase === 2 ? 0.75 : 1) * (1 - 0.3 * (m.keen ?? 0));
}

/** A blow of yours on them: what gets through. (`heavy`: it goes through a guard, and breaks it. `cut`: which
    special move it's part of, if one's playing.) */
export function strikeRook(u: Unit, amount: number, heavy: boolean, cut?: number, more = 1): { through: number; broke: boolean } {
  const m = u.rook!;
  if (cut !== undefined) {
    if (m.ridden?.key !== cut) m.ridden = { key: cut, dealt: 0 };
    const through = Math.min(amount, Math.max(0, u.maxHp * RIDE * more - m.ridden.dealt));
    m.ridden.dealt += through;
    return { through, broke: false };
  }
  if (m.role === 'duel' && m.move === 'guard') {
    if (heavy) {
      rest(m, u, 0.2);
      u.stun = 1.7;
      m.steady = 5.5;
      m.sure = 0; // (however sure of his feet he was)
      return { through: amount * 1.4, broke: true };
    }
    m.caught++;
    u.guard = 0.35;
    return { through: amount * 0.2, broke: false };
  }
  m.hurt += amount;
  if (m.role === 'duel' && m.steady <= 0 && m.move !== 'leap' && m.hurt > u.maxHp * STAGGER) {
    // Enough of it at once rocks them out of whatever they were doing.
    m.hurt = 0;
    m.steady = 5 + 3 * (m.keen ?? 0);
    rest(m, u, 0.25);
    u.stun = Math.max(u.stun, 0.75);
  }
  return { through: amount, broke: false };
}

/** Thrown or stunned the once, they find their feet; and they'll not be had that way again for a while (the keener, the
    longer). Otherwise anybody with the money for it keeps them up in the air till they're done for. */
export function findFeet(u: Unit, dt: number) {
  const m = u.rook!;
  if (!m.keen) return;
  const now = u.stun > 0 || u.air > 0 || u.down > 0;
  if ((m.sure ?? 0) > 0) {
    m.sure! -= dt;
    if (now) Object.assign(u, { stun: 0, air: 0, down: 0, vx: 0, vy: 0, vz: 0 });
  } else if (now) m.held = true;
  else if (m.held) {
    m.held = false;
    m.sure = 6 * m.keen;
    if (m.move === 'rest') m.wait = Math.min(m.wait, 0.3);
  }
}

/** One step of them. Returns the move they've just shown you for the first time, if they have. */
export function stepRook(sim: Sim, u: Unit, dt: number, kit: RookKit): RookMove | null {
  const m = u.rook!;
  // Whoever they're fighting: you, or (beside you) whoever's nearest, near enough to you to be worth it.
  const beside = m.role === 'fight';
  const you = sim.player;
  // (Not off across the field after someone: whoever's near you, or near them.)
  const foes = beside ? kit.foes().filter((f) => Math.hypot(f.x - you.x, f.z - you.z) < 30 || Math.hypot(f.x - u.x, f.z - u.z) < 9) : [];
  let p: Mark = you;
  let nd = Infinity;
  // (The nearest, but for this: whoever's on you, and the more so the worse you're doing; one that's nearly done for, or
  // can't answer back; whoever you've picked out yourself; and the one they were on already.)
  const peril = beside ? 1 - Math.min(1, you.hp / (sim.worn?.maxHp ?? 100)) : 0;
  const was = m.on;
  for (const f of foes) {
    const off = Math.hypot(f.x - you.x, f.z - you.z);
    let near = Math.hypot(f.x - u.x, f.z - u.z) + 0.6 * off;
    if (f.target === 'player') near -= (off < 7 ? 3 : f.def.ranged ? 2 : 0) + 8 * Math.max(0, peril - 0.35);
    near -= 3 * (1 - f.hp / f.maxHp) + (f.stun > 0 || f.down > 0 || (f.frozen ?? 0) > 0 ? 1.5 : 0) + (f.uid === sim.lock ? 2.5 : 0) + (f.uid === was ? 2 : 0);
    if (near < nd) {
      nd = near;
      p = f;
      m.on = f.uid;
    }
  }
  const dx = p.x - u.x;
  const dz = p.z - u.z;
  const d = Math.hypot(dx, dz) || 1e-3;
  /** Everyone a blow reaches is caught by it (`once`: only the first time in a move). */
  const lash = (share: number, reaches: (q: Mark) => boolean, once = false, by: RookMove = m.move) => {
    if (!beside) {
      if ((once && m.hits.includes(0)) || !reaches(you)) return;
      m.hits.push(0);
      const had = whole(you);
      kit.hurt(share * m.ease, u);
      if (whole(you) < had) m.lore.told[by] = (m.lore.told[by] ?? 0) + 1;
      return;
    }
    for (const f of foes) {
      if ((once && m.hits.includes(f.uid)) || !reaches(f)) continue;
      m.hits.push(f.uid);
      kit.harm(f, share, u);
    }
  };
  const warn = beside ? STORM : WARN;
  m.t += dt;
  m.steady = Math.max(0, m.steady - dt);
  m.hurt = Math.max(0, m.hurt - u.maxHp * 0.05 * dt);
  const land = () => (u.y = sim.arena.heightAt(u.x, u.z) + (u.leap ?? 0));

  // (Never standing in the same place as you: they step clear.)
  const ex = you.x - u.x;
  const ez = you.z - u.z;
  const e = Math.hypot(ex, ez);
  if (e < 1.5 && !u.leap && m.move !== 'lunge') {
    const k = Math.min(1.5 - e, 6 * dt);
    if (e > 0.05) kit.move(u, (-ex / e) * k, (-ez / e) * k);
    else kit.move(u, k, 0);
  }

  // Lightning already called comes down whatever has happened to them since.
  for (const b of m.bolts) {
    b.t -= dt;
    if (b.t <= 0) lash(HARM.bolt, (q) => Math.hypot(q.x - b.x, q.z - b.z) < BOLT_WIDE + 0.3, false, 'bolts');
  }
  m.bolts = m.bolts.filter((b) => b.t > 0);

  if (u.stun > 0 || u.down > 0) {
    // (Nothing holds them for long, and not twice running.)
    if (m.steady > 0 && m.steady < 3 && u.stun > 0.3) u.stun = 0.3;
    if (m.steady <= 0) m.steady = 5;
    u.stun = Math.max(0, u.stun - dt);
    u.down = Math.max(0, u.down - dt);
    if (m.move !== 'rest') rest(m, u, 0.3);
    u.state = 'move';
    u.leap = u.roll = 0;
    land();
    return null;
  }
  const face = (rate = 9) => (u.yaw += wrap(Math.atan2(dx, dz) - u.yaw) * Math.min(1, rate * dt));
  const go = (x: number, z: number, speed: number) => {
    const l = Math.hypot(x, z) || 1;
    kit.move(u, (x / l) * speed * dt, (z / l) * speed * dt);
    u.moving = true;
  };

  if (m.role !== 'duel' && m.role !== 'fight') {
    u.leap = u.roll = 0;
    const hx = m.home.x - u.x;
    const hz = m.home.z - u.z;
    const far = Math.hypot(hx, hz);
    if (u.state !== 'move' && (u.timer -= dt) <= 0) {
      if (u.state === 'windup' && m.role === 'post') {
        kit.act(m.step % 3 === 2 ? 'rook.sweep' : 'rook.stab', 'storm', { x: u.x, y: u.y, z: u.z, yaw: u.yaw, pow: 0, targets: [u] });
        kit.rap(m.mark);
      }
      u.state = 'move';
    }
    if (far > 0.4) {
      go(hx, hz, Math.min(5, far * 3));
      u.yaw += wrap(Math.atan2(hx, hz) - u.yaw) * Math.min(1, 9 * dt);
    } else {
      const to = Math.atan2(m.mark.x - u.x, m.mark.z - u.z);
      u.yaw += wrap(to - u.yaw) * Math.min(1, 6 * dt);
      // At their own post: thrust, thrust, sweep, over and over, exactly the same every time.
      if (m.role === 'post' && u.state === 'move' && (m.wait -= dt) <= 0) {
        m.step++;
        m.wait = m.step % 3 === 2 ? 1.9 : 0.75;
        windUp(u, m.step % 3 === 2 ? 0.5 : 0.34, m.step % 3 === 2 ? 2 : 0);
      }
    }
    land();
    return null;
  }

  // Nobody to fight: at your shoulder, or wherever you've got to.
  if (beside && !foes.length && (m.move === 'idle' || m.move === 'rest')) {
    if (u.state !== 'move' && (u.timer -= dt) <= 0) u.state = 'move';
    if (e > 4.5) go(ex, ez, Math.min(9, (e - 4) * 2));
    u.yaw += wrap(Math.atan2(ex, ez) - u.yaw) * Math.min(1, 6 * dt);
    land();
    return null;
  }

  // --- Over and up again, clear of something: nothing else till it's done.
  const keen = beside ? 0 : (m.keen ?? 0);
  m.rollIn -= dt;
  if ((u.roll ?? 0) > 0) {
    const from = rolledFar(1 - u.roll! / ROLL_TIME);
    u.roll = Math.max(0, u.roll! - dt);
    const v = (rolledFar(1 - u.roll / ROLL_TIME) - from) * u.rollFar!;
    kit.move(u, u.dodgeX * v, u.dodgeZ * v);
    if (u.roll < ROLL_TIME * 0.14) u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
    land();
    return null;
  }
  const roll = (x: number, z: number, far = 3.6) => {
    Object.assign(u, { roll: ROLL_TIME, rollFar: far, dodgeX: x, dodgeZ: z, yaw: Math.atan2(x, z), state: 'move', timer: 0, brace: 0 });
    m.rollIn = (beside ? 2.6 : 6 - 3 * keen) + sim.random() * 2;
    // (And straight back at whoever it was, off the end of it.)
    if (beside || m.grown > 0) m.wait = Math.min(m.wait, beside ? 0.05 : 0.3);
  };
  if (m.move === 'idle' && m.rollIn <= 0) {
    // (Seen coming, and dived out from under; or not. Better at it each time you've beaten them.)
    const way = incoming(sim, u);
    const slam = way ? undefined : sim.units.find((o) => o.team !== u.team && o.def.kind === 'boss' && o.state === 'windup' && o.timer < 0.5 && Math.hypot(o.x - u.x, o.z - u.z) < 6.8);
    if (way || slam) {
      if (sim.random() >= (beside ? 0.75 : 0.14 + 0.06 * m.grown + 0.3 * keen)) {
        m.rollIn = beside ? 0.8 : 1.8 - keen;
        // (No time to be out of it: on the shaft of the spear, then, and back at you off that. A heavy one goes through.)
        if (way && m.guardIn <= 0 && you.charge <= 0 && sim.random() < keen) begin(m, u, 'guard');
      } else {
        if (way) roll(way.x, way.z);
        else {
          const l = Math.hypot(u.x - slam!.x, u.z - slam!.z) || 1;
          roll((u.x - slam!.x) / l, (u.z - slam!.z) / l, 4.6);
        }
        land();
        return null;
      }
    }
  }

  // --- The duel.
  let shown: RookMove | null = null;
  const seeing = sim.wits;
  const wit = Math.min(1, 0.35 + 0.2 * m.grown + 0.2 * keen);
  const choose = (move: RookMove) => {
    begin(m, u, move);
    if (!beside) m.lore.tried[move] = (m.lore.tried[move] ?? 0) + 1;
    m.sinceLeap = move === 'leap' ? 0 : m.sinceLeap + 1;
    if (!m.seen[move]) {
      m.seen[move] = true;
      shown = move;
    }
  };
  if (m.phase === 1 && u.hp < u.maxHp * (0.5 + 0.1 * m.grown) && (m.move === 'idle' || m.move === 'rest')) {
    m.phase = 2;
    m.wait = 0.9;
    m.guardIn = 5;
    m.steady = 3;
    kit.act('rook.rouse', 'storm', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u] });
    windUp(u, 0.5, 3);
  }
  const quick = beside ? 0.72 : m.phase === 2 ? 0.86 : 1;

  if (m.move === 'rest') {
    face(5);
    if (u.state !== 'move' && (u.timer -= dt) <= 0) u.state = 'move';
    if ((m.wait -= dt) <= 0) {
      u.state = 'move';
      begin(m, u, 'idle');
      m.wait = beside ? 0.2 + sim.random() * 0.4 : (0.5 + sim.random() * 0.8) * quick * (1 - 0.5 * keen);
    }
  } else if (m.move === 'idle') {
    // Circling, out of reach, eyes on you.
    face();
    if (u.state !== 'move' && (u.timer -= dt) <= 0) u.state = 'move';
    const nx = dx / d;
    const nz = dz / d;
    if ((m.turnIn -= dt) <= 0) {
      m.turnIn = 1.4 + sim.random() * 2;
      // (Beside you, round to the far side of them from you: whichever of you they turn to, the other's behind them.)
      m.side = beside ? (nz * ex - nx * ez > 0 ? 1 : -1) : m.side === 1 ? -1 : 1;
    }
    const want = beside ? 4.5 : 6.5;
    const inward = d > want + 5 ? 2.4 : Math.max(-1, Math.min(1, (d - want) * 0.7));
    go(-nz * m.side + nx * inward, nx * m.side + nz * inward, d > want + 5 ? (beside || d > 18 ? 8.5 : 7) : 3.6);
    m.guardIn -= dt * (1 + 0.6 * keen);
    // Someone winding up, or laying into them: the spear comes across.
    if (m.next) {
      choose(m.next);
      m.next = undefined;
    } else if (beside) {
      // Beside you there's no weighing it up: the worst of the crowd gets the worst of it.
      if ((m.wait -= dt) <= 0 && d < 24) {
        // (Whichever catches the most of them, from where they're standing.)
        let packed = 0;
        let row = 0;
        let near = 0;
        for (const f of foes) {
          const x = f.x - u.x;
          const z = f.z - u.z;
          const ahead = x * nx + z * nz;
          if (Math.hypot(f.x - p.x, f.z - p.z) < LEAP_WIDE) packed++;
          if (ahead > 0 && ahead < LUNGE_FAR + 1.5 && Math.abs(x * nz - z * nx) < 1.1) row++;
          if (Math.hypot(x, z) < SWEEP_REACH && ahead > 0) near++;
        }
        choose(weigh<RookMove>({ leap: packed >= 3 ? packed * 0.9 : 0, flurry: d < 5 ? 1 + near : 0, lunge: d < 10 ? 0.6 + row : 0, bolts: d > 8 ? 2 : 0.8 }, m.last, m.lore, 1, sim.random));
      }
    } else if (m.guardIn <= 0 && d < 12 && (you.casting > 0 || (you.charge > 0 && m.grown < 2)) && sim.random() < 2.2 * dt) choose('guard');
    else if (you.charge > 0.25 && d < 6.5 && m.rollIn <= 0 && m.grown >= 2 && sim.random() < 3 * dt) roll(-nz * m.side, nx * m.side); // (a heavy one goes through a guard: they've learned that)
    // (Too far off to be worth it: they come to you, by the quick way if they've got it.)
    else if (d > 18) {
      if ((m.wait -= dt) <= 0 && m.grown > 0 && m.last !== 'vanish') choose('vanish');
    } else if ((m.wait -= dt * (seeing?.winded && d < 14 ? 1.15 + 0.2 * m.grown + 0.3 * keen : 1)) <= 0) {
      const still = (seeing?.still ?? 0) > 0.5;
      const open = seeing?.winded || (you.bound ?? 0) > 0;
      choose(
        weigh<RookMove>(
          {
            flurry: d < 5 ? 2.4 : d < 7.5 && open ? 1.4 : 0,
            lunge: (d < 3.5 ? 0.5 : d < 13 ? 1.2 : 0.7) * (seeing?.busy || still ? 1.2 : 1) * (open ? 1.5 : 1),
            bolts: (d < 5 ? 0.45 : d < 13 ? 1 : 1.7) * (still ? 1.7 : 1),
            // (The leap never long in coming once they mean it.)
            leap: m.phase === 2 && d < 20 ? (0.4 + 0.3 * m.sinceLeap) * (open || still ? 1.4 : 1) : 0,
            vanish: m.grown > 0 && d < 20 ? (m.phase === 2 ? 0.8 : 0.5) * (d > 9 ? 1.4 : 1) : 0,
          },
          m.last,
          m.lore,
          wit,
          sim.random,
        ),
      );
    }
  } else if (m.move === 'lunge') {
    const tell = TELL.lunge * quick;
    if (m.step === 0) {
      m.step = 1;
      windUp(u, tell, 0);
      kit.act('rook.line', 'storm', { x: u.x, y: u.y, z: u.z, pow: 0, rad: tell, targets: [u], color: warn });
    }
    // (They stop following you a moment before they go: that moment's yours.)
    if (m.t < tell - 0.2) {
      // (And once they know you, it's where you're going that they point it.)
      if (beside || m.grown < 1) face(14);
      else {
        const q = bound(sim, 0.12 * m.grown);
        u.yaw += wrap(Math.atan2(q.x - u.x, q.z - u.z) - u.yaw) * Math.min(1, 14 * dt);
      }
    } else if (m.t >= tell) {
      if (m.step === 1) {
        m.step = 2;
        kit.act('rook.dash', 'storm', { x: u.x, y: u.y, z: u.z, yaw: u.yaw, pow: 0, targets: [u] });
      }
      const n = 4;
      for (let i = 0; i < n; i++) {
        kit.move(u, (Math.sin(u.yaw) * LUNGE_FAR * dt) / LUNGE_TIME / n, (Math.cos(u.yaw) * LUNGE_FAR * dt) / LUNGE_TIME / n);
        // (Caught by the point, a stride ahead of them, or run into.)
        lash(
          HARM.lunge,
          (q) => {
            const ahead = (q.x - u.x) * Math.sin(u.yaw) + (q.z - u.z) * Math.cos(u.yaw);
            const off = Math.abs((q.x - u.x) * Math.cos(u.yaw) - (q.z - u.z) * Math.sin(u.yaw));
            return ahead > -0.8 && ahead < 2.4 && off < 1.05 && q.y - u.y < 2.2;
          },
          true,
        );
      }
      if (m.t >= tell + LUNGE_TIME) rest(m, u, 1.15);
    }
  } else if (m.move === 'flurry') {
    // Thrust, thrust, sweep: each begun as the last is done.
    const at = [TELL.stab, TELL.stab * 0.85, TELL.sweep].map((t) => t * quick);
    const i = m.step >> 1;
    if (m.step % 2 === 0) {
      m.step++;
      m.t = 0;
      windUp(u, at[i], i === 2 ? 2 : 0);
    }
    if (m.t < at[i] - 0.1) {
      face(12);
      if (d > 2.6) go(dx, dz, 5.5);
    }
    if (m.t >= at[i]) {
      const reach = i === 2 ? SWEEP_REACH : STAB_REACH;
      const arc = i === 2 ? 1.75 : 0.42;
      kit.act(i === 2 ? 'rook.sweep' : 'rook.stab', 'storm', { x: u.x, y: u.y, z: u.z, yaw: u.yaw, pow: 0, targets: [u] });
      lash(i === 2 ? HARM.sweep : HARM.stab, (q) => Math.hypot(q.x - u.x, q.z - u.z) < reach && Math.abs(wrap(Math.atan2(q.x - u.x, q.z - u.z) - u.yaw)) < arc && q.y - u.y < 2);
      if (i === 2) rest(m, u, 1.3);
      else m.step++;
    }
  } else if (m.move === 'bolts') {
    const n = m.phase === 2 ? 5 : 3;
    const gap = 0.42 * quick;
    face();
    if (m.step === 0) {
      m.step = 1;
      windUp(u, 0.45, 3);
    }
    if (d < 5 && !beside) go(-dx, -dz, 4);
    if (m.t >= 0.3 + (m.step - 1) * gap) {
      // One where you are, one where you're going, one where you are...
      const lead = m.step % 2 ? 0 : 0.75;
      // (Beside you: a different one of them each time.)
      const q: Mark = beside ? (foes.filter((f) => Math.hypot(f.x - u.x, f.z - u.z) < 26)[Math.floor(sim.random() * 8)] ?? p) : p;
      const to = beside ? { x: q.x + q.vx * lead, z: q.z + q.vz * lead } : bound(sim, lead);
      const { x, z } = to;
      m.bolts.push({ x, z, t: TELL.bolt });
      kit.act('rook.bolt', 'storm', { x, y: sim.arena.heightAt(x, z), z, pow: 0, color: warn });
      if (m.step++ >= n) rest(m, u, 0.9);
    }
  } else if (m.move === 'leap') {
    if (m.step === 0) {
      m.step = 1;
      m.gx = p.x;
      m.gz = p.z;
      windUp(u, TELL.leap, 2);
      kit.act('rook.leap', 'storm', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u], color: warn });
    }
    const lock = TELL.leap - TELL.fall;
    u.leap = m.t < lock + 0.32 ? 9 * easeOut(Math.min(1, m.t / 0.45)) : 9 * (1 - easeIn(Math.min(1, (m.t - lock - 0.32) / (TELL.fall - 0.32))));
    if (m.t < lock) {
      const k = 1 - Math.exp(-5 * dt);
      m.gx += (p.x - m.gx) * k;
      m.gz += (p.z - m.gz) * k;
    }
    if (m.t > 0.2) kit.move(u, (m.gx - u.x) * Math.min(1, 6 * dt), (m.gz - u.z) * Math.min(1, 6 * dt));
    if (m.t >= TELL.leap) {
      u.leap = 0;
      lash(HARM.leap, (q) => Math.hypot(q.x - m.gx, q.z - m.gz) < LEAP_WIDE && q.y - sim.arena.heightAt(q.x, q.z) < 2.4);
      rest(m, u, beside ? 1 : 1.7);
    }
  } else if (m.move === 'vanish') {
    if (m.step === 0) {
      m.step = 1;
      windUp(u, 0.2, 3);
      kit.act('rook.vanish', 'storm', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u] });
    }
    if (m.step === 1 && m.t >= 0.2) {
      // Gone; and the ring's under you, where you are now.
      m.step = 2;
      m.gx = p.x;
      m.gz = p.z;
      u.leap = GONE;
      windUp(u, TELL.vanish - 0.2, 2);
      kit.act('rook.return', 'storm', { x: m.gx, y: sim.arena.heightAt(m.gx, m.gz), z: m.gz, pow: 0, targets: [u], color: warn });
    }
    if (m.t >= TELL.vanish) {
      u.leap = 0;
      // (At your back, not on top of you.)
      const back = beside ? 0 : Math.hypot(you.x - m.gx, you.z - m.gz) < 2.4 ? 1.9 : 0;
      kit.put(u, m.gx - Math.sin(you.yaw) * back, m.gz - Math.cos(you.yaw) * back);
      u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
      kit.act('rook.sweep', 'storm', { x: u.x, y: u.y, z: u.z, yaw: u.yaw, pow: 0, targets: [u] });
      lash(HARM.vanish, (q) => Math.hypot(q.x - m.gx, q.z - m.gz) < VANISH_WIDE && q.y - sim.arena.heightAt(q.x, q.z) < 2.4);
      rest(m, u, 1.5);
    }
  } else if (m.move === 'guard') {
    face(12);
    u.brace = 0.3;
    if (m.t > 1.3 || m.caught >= 4) {
      m.guardIn = 6 + sim.random() * 3;
      choose(d < 4.5 ? 'flurry' : 'lunge');
    }
  }
  land();
  return shown;
}

// ---------------------------------------------------------------------------------------------------------------------
// What each of them looks like.

/** Where danger is about to be: warm, so it's never taken for one of your own circles. */
const WARN = '#ff7a4a';
const who = () => st.c.victims[0].u;
const ux = (d: number, s = 0) => who().x + Math.sin(who().yaw) * d + Math.cos(who().yaw) * s;
const uz = (d: number, s = 0) => who().z + Math.cos(who().yaw) * d - Math.sin(who().yaw) * s;

defineAct('rook.line', 0.75, () => {
  const u = who();
  const time = st.c.rad || 0.7;
  if (u.rook?.move !== 'lunge' || st.t > time) return;
  if (on(0)) sound('charge', u.x, u.z, 40, 0.45);
  // The way they'll come, lit along the ground: brighter as it gets nearer.
  const k = seg(0, time);
  const pr = propTo(0, 'beam', ux(0.8), u.y + 0.12, uz(0.8), ux(LUNGE_FAR + 1.5), ground(ux(LUNGE_FAR + 1.5), uz(LUNGE_FAR + 1.5)) + 0.12, uz(LUNGE_FAR + 1.5), 0.1 + 0.16 * k, 0.45 + 0.55 * k, st.c.color);
  pr.m = 1;
  beats(0, time, 6, (i) => jolt(ux(1.1), u.y + 1.5, uz(1.1), 0.25 + 0.05 * i, i));
});
defineAct('rook.dash', 0.45, () => {
  const u = who();
  const c = st.c;
  if (on(0)) {
    sound('swing_heavy', u.x, u.z, 40, 0.9);
    sound('cast_lightning', u.x, u.z, 40, 0.6);
    ringOut(c.ax, c.az, 1, 5, 0.3, { color: STORM });
  }
  if (st.t < 0.32) {
    const k = seg(0, 0.32);
    propTo(0, 'spear', ux(0.4), u.y + 1.4, uz(0.4), ux(4), u.y + 1.35, uz(4), 5.5, 1 - k * k, STORM);
  }
  beats(0, 0.2, 5, (i) => {
    streak(c.ax, u.y + 1.3, c.az, ux(1.5), u.y + 1.3, uz(1.5), 0.28 - i * 0.03, 0.22, '#e6d8ff');
    card({ tile: 'arcs', x: ux(-0.5), y: u.y + 0.8, z: uz(-0.5), size: 1.6, grow: 1.4, life: 0.25, rot: rnd(i) * 6, color: STORM, hot: 0.9 });
  });
  if (on(0.2)) jolt(ux(2.2), u.y + 1.3, uz(2.2), 0.9, 3);
});
defineAct('rook.stab', 0.35, () => {
  const u = who();
  if (on(0)) {
    sound('swing', u.x, u.z, 30, 0.8);
    streak(ux(0.6), u.y + 1.4, uz(0.6), ux(4.6), u.y + 1.3, uz(4.6), 0.26, 0.2, '#e6d8ff');
  }
  const k = seg(0, 0.28);
  if (k < 1) propTo(0, 'spear', ux(lerp(-0.6, 0.6, easeOut(k)), 0.3), u.y + 1.45, uz(lerp(-0.6, 0.6, easeOut(k)), 0.3), ux(4, 0.1), u.y + 1.35, uz(4, 0.1), 4.2, 0.85 * (1 - k * k * k), STORM);
});
defineAct('rook.sweep', 0.45, () => {
  const u = who();
  if (on(0)) sound('swing_heavy', u.x, u.z, 34, 0.9);
  const k = seg(0, 0.32);
  const d = lerp(0.6, SWEEP_REACH - 0.6, easeOut(k));
  if (k < 1) propTo(0, 'crescent', ux(d), u.y + 1.15, uz(d), ux(d + 1), u.y + 1.15, uz(d + 1), 7.5 * (0.6 + 0.4 * k), 1 - k * k, STORM).h = 0;
  if (on(0.04)) ringOut(u.x, u.z, 2, 9.5, 0.3, { alpha: 0.5, color: STORM });
});
defineAct('rook.bolt', TELL.bolt + 0.5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = TELL.bolt;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, BOLT_WIDE, 0.35 + 0.65 * k, st.c.color);
    // (A second ring closing on the first: when they meet, it lands.)
    prop(1, 'circle', x, y + 0.12, z, BOLT_WIDE * lerp(2.1, 1, k), 0.6 * k, '#ffd0a8');
  }
  beats(0.1, T, 4, (i) => card({ tile: 'crackle', x, y: y + 0.4, z, size: 1 + i * 0.3, grow: 1.4, life: 0.16, rot: rnd(i) * 6, color: STORM, hot: 0.8 }));
  if (!on(T)) return;
  strike(x, y, z, 22, 0.42, 0.26, st.c.key);
  jolt(x, y + 0.6, z, 1.3, 2);
  floor('crackle', x, z, 4.4, 0.9, { grow: 1.3, color: STORM, body: 0.4 });
  ringOut(x, z, 1, 6.5, 0.35, { color: STORM });
  scorch(x, z, 1.7);
  light(x, y + 2, z, 7, 18, 0.25, STORM);
  shake(0.32 * felt(x, z));
  sound('thunder', x, z, 70, 0.6);
});
defineAct('rook.leap', TELL.leap + 0.7, () => {
  const u = who();
  const m = u.rook!;
  const T = TELL.leap;
  const x = m.gx;
  const z = m.gz;
  const y = ground(x, z);
  if (on(0)) {
    sound('cast_whoosh', u.x, u.z, 50, 1);
    sound('charge', u.x, u.z, 60, 0.8);
    ringOut(st.c.ax, st.c.az, 1, 9, 0.4, { color: STORM });
    sparks(st.c.ax, y + 0.4, st.c.az, 20, 9, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: STORM, gravity: 6, drag: 2 });
  }
  if (st.t < T && m.move === 'leap') {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, LEAP_WIDE * easeOut(seg(0, 0.35)), 0.4 + 0.6 * k, st.c.color);
    prop(1, 'circle', x, y + 0.13, z, LEAP_WIDE * lerp(1.7, 1, k), 0.5 * k, '#ffd0a8');
    beats(0.3, T, 9, (i) => jolt(u.x, u.y + 1.5, u.z, 0.6 + 0.08 * i, i));
    // The lance they mean to bring down with them.
    if (st.t > 0.4) propTo(2, 'spear', u.x, u.y + 2.6, u.z, x, y, z, 5 + 3 * k, 0.9 * seg(0.4, 0.7), STORM);
  }
  if (!during(T, T + 1) || st.c.mem[0]) return;
  st.c.mem[0] = 1;
  if (m.move === 'leap' && m.t < T - 0.1) return;
  strike(x, y, z, 30, 0.8, 0.35, 3);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd(i);
    jolt(x + Math.sin(a) * 2.8, y + 0.5, z + Math.cos(a) * 2.8, 1, i + 4);
  }
  floor('crackle', x, z, 10, 1.2, { grow: 1.2, color: STORM, body: 0.4 });
  ringOut(x, z, 2, 15, 0.45, { color: STORM });
  // (Burnt, not broken open: there's a ring to fight in afterwards.)
  scorch(x, z, 2.3);
  light(x, y + 2, z, 12, 30, 0.35, STORM);
  shake(0.8 * felt(x, z));
  sound('thunder', x, z, 110, 1);
  sound('boom', x, z, 80, 0.8);
});
defineAct('rook.rouse', 1.1, () => {
  const u = who();
  if (on(0)) sound('charge', u.x, u.z, 60, 0.9);
  if (on(0.45)) {
    strike(u.x, u.y, u.z, 28, 0.7, 0.4, 1);
    ringOut(u.x, u.z, 1, 14, 0.5, { color: STORM });
    floor('crackle', u.x, u.z, 8, 1.2, { grow: 1.3, color: STORM });
    light(u.x, u.y + 2, u.z, 12, 28, 0.4, STORM);
    shake(0.6);
    sound('thunder', u.x, u.z, 110, 1);
  }
  beats(0.45, 1, 6, (i) => jolt(ux(0, (i % 2 ? 1 : -1) * 0.5), u.y + 0.6 + i * 0.25, uz(0, (i % 2 ? 1 : -1) * 0.5), 0.6, i));
});
/** Gone: a bolt up from where they stood. */
defineAct('rook.vanish', 0.7, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('charge', x, z, 40, 0.6);
  if (!on(0.18)) return;
  strike(x, y, z, 26, 0.4, 0.28, st.c.key);
  ringOut(x, z, 0.6, 6, 0.35, { color: STORM });
  sparks(x, y + 1.2, z, 18, 8, { life: 0.45, size: 0.28, color: '#ffffff', fadeTo: STORM, gravity: 2, drag: 3 });
  light(x, y + 2, z, 8, 18, 0.25, STORM);
  sound('cast_lightning', x, z, 60, 0.9);
});
/** And back, in the middle of the ring. */
defineAct('rook.return', TELL.vanish + 0.4, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = TELL.vanish - 0.2;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, VANISH_WIDE * easeOut(seg(0, 0.2)), 0.45 + 0.55 * k, st.c.color);
    prop(1, 'circle', x, y + 0.13, z, VANISH_WIDE * lerp(1.8, 1, k), 0.55 * k, '#ffd0a8');
    beats(0.1, T, 5, (i) => jolt(x + Math.sin(i * 2.4) * VANISH_WIDE * 0.8, y + 0.4, z + Math.cos(i * 2.4) * VANISH_WIDE * 0.8, 0.5, i));
  }
  if (!on(T)) return;
  strike(x, y, z, 26, 0.5, 0.3, st.c.key);
  floor('crackle', x, z, 7, 0.9, { grow: 1.2, color: STORM, body: 0.4 });
  ringOut(x, z, 1, 10, 0.35, { color: STORM });
  light(x, y + 2, z, 9, 22, 0.28, STORM);
  shake(0.45 * felt(x, z));
  sound('thunder', x, z, 80, 0.8);
});
/** How long the ring shows before they come down into a contract. */
export const ARRIVE = 1.1;
defineAct('rook.arrive', ARRIVE + 0.8, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('charge', x, z, 90, 1);
  if (st.t < ARRIVE) {
    const k = seg(0, ARRIVE);
    prop(0, 'circle', x, y + 0.1, z, 4.2 * easeOut(seg(0, 0.4)), 0.4 + 0.6 * k, STORM);
    prop(1, 'circle', x, y + 0.13, z, 4.2 * lerp(1.7, 1, k), 0.5 * k, '#e6d8ff');
    prop(2, 'pillar', x, y, z, 0.5 + 0.7 * k, 0.5 * k, STORM).h = 40;
    beats(0.2, ARRIVE, 7, (i) => jolt(x + rnd(i) * 3 - 1.5, y + 0.5, z + rnd(i + 9) * 3 - 1.5, 0.6 + i * 0.1, i));
  }
  if (!on(ARRIVE)) return;
  strike(x, y, z, 34, 0.9, 0.4, 5);
  for (let i = 0; i < 6; i++) jolt(x + Math.sin(i) * 2.6, y + 0.5, z + Math.cos(i) * 2.6, 1, i + 4);
  floor('crackle', x, z, 10, 1.3, { grow: 1.2, color: STORM, body: 0.4 });
  ringOut(x, z, 2, 17, 0.5, { color: STORM });
  light(x, y + 2, z, 13, 32, 0.4, STORM);
  shake(0.8 * felt(x, z));
  sound('thunder', x, z, 120, 1);
});
