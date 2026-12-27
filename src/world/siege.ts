/* Drakmoor Gate, once you have all six of Perrin's clues (act three; what's said is in engine/story.ts and records.ts).
   It takes two days. The first is the siege:

     front    the siege, as anybody would find it, with Perrin beside you
     case     a courier goes down with a Concord seal on their bag: go and get it
     reading  the world stands still while you read what was in it
     run      the Concord's own guards want it back: get to your camp with it
     home     ...and you have

   And the second is the evening bell, a few nights later:

     meet     the armies have stopped for an hour, and stand facing each other: show the League's captain the letters
     captain  (being shown them)
     cross    over to the other side, to Drakmoor's marshal
     marshal  (being shown them), and the bell goes
     turn     both armies are round you in a ring
     waves    they come out of it at you, a few at a time, from both sides
     arrive   Arbiter Selwyn, who'd rather do it herself (see arbiter.ts)
     duel     ...and twice in it, a seal over the whole field that only Perrin's ward keeps out
     yield    beaten, she tells you why, and goes
     out      and so do you

   From the turn on it isn't a front any more: there are no reserves or banners in it, only the four times Perrin can get
   you back up. The sim runs it (`stepSiege`); Perrin's own part is the same as on any contract (see rival.ts). */
import { RUN, TRUCE } from '../engine/records';
import { SIEGE, type Said } from '../engine/story';
import { ARB_ARRIVE, calmArb, SEAL_TIME, SEAL_WIDE, WARD_WIDE, type ArbMove } from './arbiter';
import { say, sayNext, type Rival } from './rival';
import type { Sim, Unit } from './sim';
import { landed } from './wings';

export type SiegeStage = 'front' | 'case' | 'reading' | 'run' | 'home' | 'meet' | 'captain' | 'cross' | 'marshal' | 'turn' | 'waves' | 'arrive' | 'duel' | 'yield' | 'out' | 'done';
export interface Siege {
  day: 1 | 2;
  stage: SiegeStage;
  /** Seconds into that, and that you've been on the field. */
  t: number;
  clock: number;
  /** Where the bag fell, which is the middle of the ring later, and how far across the ring you can go. */
  x: number;
  z: number;
  r: number;
  /** The papers have been read and put away. */
  read: boolean;
  /** Both armies are after you. */
  turned: boolean;
  wave: number;
  pause: number;
  boss: Unit | null;
  /** How many of her seals you've been through; seconds into the one that's coming down (-1: none is); and where Perrin's
      ward is. */
  /** Her dome is up over the ring, and nobody outside it can hear what's said. */
  hushed?: boolean;
  seals: number;
  seal: number;
  ward: { x: number; z: number };
  away: boolean;
  /** Said already. */
  told: Partial<Record<'long' | 'nobody' | 'second' | 'bell', boolean>>;
  /** Your camp, on the first day; and whoever each army has speaking for it, on the second. */
  camp: { x: number; z: number };
  captain: Unit | null;
  marshal: Unit | null;
}
/** What it may ask of the sim. */
export interface SiegeKit {
  /** Somewhere open, not far off, for the bag to have fallen (and the ring to stand round). */
  open(): { x: number; z: number };
  bag(x: number, z: number): void;
  /** Everybody left stops fighting, and stands round this. */
  surround(s: { x: number; z: number }): void;
  /** So many of them step out of the ring at you. */
  call(n: number): void;
  called(): number;
  arbiter(x: number, z: number): Unit;
  remove(u: Unit): void;
  act(id: string, x: number, z: number, u?: Unit): void;
  lock(u: Unit): void;
  put(u: Unit, x: number, z: number): void;
  hurt(share: number, by: Unit): void;
  /** The Concord's guards, so many of them, about a spot; and off they go again. */
  guards(x: number, z: number, n: number): void;
  dismiss(): void;
  bell(): void;
  /** Her seal comes down on her own side as well: whoever's in reach is knocked flat, and some don't get up. */
  topple(x: number, z: number, r: number): void;
  feed(text: string): void;
}

/** The bag falls once you've been at it this long, or have bled this share of the enemy's reserves. */
const COME = { time: 38, least: 12, left: 0.82 };
export const RING = 17;
const CALLED = [9, 11];
/** Her seals, at these shares of her health (each comes down when she's that far gone, however fast you got her there); and beaten, at this. */
const SEALS = [0.62, 0.28];
const DONE = 0.05;
const SPENT = 4.5;
const SEAL_HARM = 0.85;
/** Out of the way of what's happening to her. */
const ALOFT = 4.5;
export const SECOND_WINDS = 4;

/** How far off the camp the second lot of guards are waiting, and how near is home. */
const CUT_OFF = 46;
const HOME = 13;
const CLOSE = 5;

export const makeSiege = (day: 1 | 2 = 1, camp = { x: 0, z: 0 }): Siege => ({ day, camp, captain: null, marshal: null, stage: day === 1 ? 'front' : 'meet', t: 0, clock: 0, x: 0, z: 0, r: RING, read: false, turned: false, wave: 0, pause: 0, boss: null, seals: 0, seal: -1, ward: { x: 0, z: 0 }, away: false, told: {} });

/** The least health she can be brought to. (Not held up at each seal: hit her hard enough and she's to do both, one after the other.) */
export const floorOf = (_: Siege, u: Unit) => u.maxHp * DONE;
/** You've picked up the bag. */
export function takeBag(s: Siege) {
  if (s.stage === 'case') to(s, 'reading');
}
const ANSWER: Partial<Record<ArbMove, string>> = {
  lances: 'Stand between the lines!',
  stars: 'Keep moving! Stay out of the rings.',
  bind: 'It’s following you. Dash out when it stops!',
  step: 'She’s left a seal behind. Get away from it!',
};
/** She's shown you something new. */
export function warnSiege(r: Rival, move: ArbMove) {
  const text = ANSWER[move];
  if (text) hint(r, text, 3.5);
}
function hint(r: Rival, text: string, time: number) {
  r.hint = text;
  r.hintLeft = time;
}
function to(s: Siege, stage: SiegeStage) {
  s.stage = stage;
  s.t = 0;
}
/** Said without cutting anyone off. */
const add = (r: Rival, lines: Said[]) => void r.queue.push(...lines);
/** Nobody's going to hit you while you read: the truce, and whatever's said round the fights after it. */
export const calmSiege = (s: Siege) => s.day === 2 && s.stage !== 'waves' && s.stage !== 'duel';
const quiet = (r: Rival) => !r.line && !r.queue.length;

/** One step. Something for the camera to come round to, if there is. */
export function stepSiege(s: Siege, r: Rival, sim: Sim, dt: number, kit: SiegeKit): { x: number; z: number } | null {
  const p = sim.player;
  const b = sim.battle!;
  const here = p.down === 0 && !p.travel;
  s.t += dt;
  if (here) s.clock += dt;
  const rook = r.rook;
  if (s.turned && here) {
    // (There's no way out through them.)
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    if (d > s.r) {
      p.x = s.x + ((p.x - s.x) * s.r) / d;
      p.z = s.z + ((p.z - s.z) * s.r) / d;
    }
  }

  if (s.stage === 'front') {
    if (!here || !quiet(r) || s.clock < COME.least) return null;
    if (s.clock < COME.time && b.tickets[1] > b.contract.reserves * 7 * COME.left) return null;
    if (!landed(p)) return null;
    Object.assign(s, kit.open());
    kit.bag(s.x, s.z);
    kit.feed('A Concord courier has gone down!');
    say(r, SIEGE.courier);
    to(s, 'case');
    return { x: s.x, z: s.z };
  }
  if (s.stage === 'case') {
    // (In fives: it isn't a race.)
    const far = Math.round(Math.hypot(p.x - s.x, p.z - s.z) / 5) * 5;
    hint(r, far > 3 ? `Get to the courier’s bag, in the gold light · ${far} m` : 'Pick up the courier’s bag', 0.5);
    return null;
  }
  if (s.stage === 'reading') {
    if (!s.read) return null;
    // Between you and where they've come from: which is to say, not between you and your camp.
    const a = Math.atan2(p.x - s.camp.x, p.z - s.camp.z);
    kit.guards(p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9, 5);
    kit.feed('The Concord wants its bag back!');
    say(r, RUN.first);
    to(s, 'run');
    return null;
  }
  if (s.stage === 'run') {
    const dx = p.x - s.camp.x;
    const dz = p.z - s.camp.z;
    const far = Math.hypot(dx, dz);
    if (!here) return null;
    hint(r, `Take the bag back to your camp · ${Math.round(far / 5) * 5} m`, 0.5);
    if (!s.told.second && far > HOME && far < CUT_OFF && s.t > 3) {
      s.told.second = true;
      // (In the way, but with room to go round them.)
      kit.guards(s.camp.x + (dx / far) * Math.max(HOME + 6, far - 13), s.camp.z + (dz / far) * Math.max(HOME + 6, far - 13), 6);
      say(r, RUN.second);
    }
    if (far > HOME) return null;
    r.hintLeft = 0;
    kit.dismiss();
    say(r, RUN.home);
    to(s, 'home');
    return null;
  }
  if (s.stage === 'home') {
    if (s.t > 1.5 && quiet(r)) to(s, 'done');
    return null;
  }

  // --- The second day.
  if (s.stage === 'meet' || s.stage === 'cross') {
    const u = (s.stage === 'meet' ? s.captain : s.marshal)!;
    const far = Math.hypot(p.x - u.x, p.z - u.z);
    if (!here) return null;
    if (quiet(r) || s.stage === 'cross') hint(r, s.stage === 'meet' ? 'Show the letters to the League’s captain' : 'Show the letters to Drakmoor’s marshal', 0.5);
    if (far > CLOSE || (s.stage === 'meet' && s.t < 1) || !landed(p)) return null;
    r.hintLeft = 0;
    sayNext(r, s.stage === 'meet' ? TRUCE.captain : TRUCE.marshal);
    to(s, s.stage === 'meet' ? 'captain' : 'marshal');
    return { x: u.x, z: u.z };
  }
  if (s.stage === 'captain') {
    if (s.t > 0.5 && quiet(r)) to(s, 'cross');
    return null;
  }
  if (s.stage === 'marshal') {
    if (!s.told.bell && s.t > 0.5 && !r.queue.length) {
      s.told.bell = true;
      kit.bell();
      kit.feed('The evening bell is ringing.');
    }
    if (s.t < 0.5 || !quiet(r)) return null;
    s.read = true;
    s.turned = true;
    kit.surround(s);
    say(r, SIEGE.turn);
    kit.feed('New orders: both mages are to be killed.');
    to(s, 'turn');
    return null;
  }
  if (s.stage === 'turn') {
    if (s.t < 2 || !quiet(r)) return null;
    call(s, r, kit);
    to(s, 'waves');
    return null;
  }
  if (s.stage === 'waves') {
    if (s.t < 1 || kit.called() > 0) {
      s.pause = 1.6;
      return null;
    }
    if (!here || (s.pause -= dt) > 0) return null;
    if (s.wave < CALLED.length) {
      call(s, r, kit);
      s.t = 0;
      return null;
    }
    // On the far side of the ring from you.
    const a = Math.atan2(s.x - p.x, s.z - p.z);
    const x = s.x + Math.sin(a) * 7;
    const z = s.z + Math.cos(a) * 7;
    kit.act('arbiter.arrive', x, z);
    to(s, 'arrive');
    return { x, z };
  }
  const u = s.boss;
  if (s.stage === 'arrive') {
    if (rook) hold(rook, p);
    if (!u) {
      if (s.t < ARB_ARRIVE) return null;
      const a = Math.atan2(s.x - p.x, s.z - p.z);
      s.boss = kit.arbiter(s.x + Math.sin(a) * 7, s.z + Math.cos(a) * 7);
      s.boss.rook!.mark = { x: p.x, z: p.z };
      say(r, SIEGE.arrive);
      return null;
    }
    u.rook!.mark = { x: p.x, z: p.z };
    // (Not a word of the rest till the dome's up.)
    if (!s.hushed && r.line === (SIEGE.arrive[1] as [string, string])[1]) {
      s.hushed = true;
      kit.act('arbiter.hush', s.x, s.z, u);
    }
    if (!quiet(r) || !here) return null;
    release(rook);
    u.rook!.role = 'duel';
    kit.lock(u);
    to(s, 'duel');
    return null;
  }
  if (s.stage === 'duel' && u) {
    const m = u.rook!.arb!;
    if (!here) {
      // You've gone down. She waits: it'd be rude not to.
      if (!s.away) {
        s.away = true;
        calmArb(u);
        u.rook!.role = 'still';
        u.leap = 0;
        if (s.seal >= 0) {
          s.seal = -1;
          m.sealing = false;
          release(rook);
        }
        if (p.down > 0) {
          m.ease = Math.max(0.55, m.ease * 0.88);
          u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.05);
        }
      }
      u.rook!.mark = { x: s.x, z: s.z };
      return null;
    }
    if (s.away) {
      s.away = false;
      u.rook!.role = 'duel';
      m.wait = 1.3;
      kit.lock(u);
    }
    const left = u.hp / u.maxHp;
    if (s.seal < 0) {
      if (s.seals < SEALS.length && left <= SEALS[s.seals] + 0.002 && (m.move === 'idle' || m.move === 'rest')) {
        // The seal. Perrin's ward goes up away from you both: near enough to reach, too far to be in already.
        s.seal = 0;
        calmArb(u);
        m.sealing = true;
        u.rook!.role = 'still';
        s.ward = wardSpot(s, p);
        if (rook) {
          r.knee = 0;
          kit.act('rook.vanish', rook.x, rook.z);
          kit.put(rook, s.ward.x, s.ward.z);
          hold(rook, u);
          s.ward = { x: rook.x, z: rook.z };
          kit.act('rook.shelter', rook.x, rook.z, rook);
        }
        kit.act('arbiter.seal', s.x, s.z, u);
        say(r, s.seals === 0 ? SIEGE.seal : SIEGE.seal2);
        r.lineLeft = 0;
        return s.ward;
      }
      if (s.seals === 1 && left < 0.45 && !s.told.long) {
        s.told.long = true;
        add(r, SIEGE.long);
      }
      if (s.seals < SEALS.length || left > DONE + 0.002) return null;
      calmArb(u);
      Object.assign(u.rook!, { role: 'still', mark: { x: p.x, z: p.z } });
      r.hintLeft = 0;
      if (rook) hold(rook, u);
      say(r, SIEGE.yield);
      to(s, 'yield');
      return null;
    }
    s.seal += dt;
    u.leap = ALOFT * Math.min(1, s.seal / 1.2);
    u.rook!.mark = { x: p.x, z: p.z };
    const inside = Math.hypot(p.x - s.ward.x, p.z - s.ward.z) < WARD_WIDE;
    hint(r, inside ? `Stay inside the ward · ${Math.max(1, Math.ceil(SEAL_TIME - s.seal))}` : `Get inside Perrin’s ward! · ${Math.max(1, Math.ceil(SEAL_TIME - s.seal))}`, 0.4);
    if (s.seal < SEAL_TIME) return null;
    if (!inside) kit.hurt(SEAL_HARM, u);
    kit.topple(s.x, s.z, SEAL_WIDE);
    s.seal = -1;
    s.seals++;
    m.sealing = false;
    m.phase = s.seals === 1 ? 2 : 3;
    m.spent = SPENT;
    u.leap = 0;
    u.rook!.role = 'duel';
    release(rook);
    hint(r, 'She’s worn out. Hit her now!', SPENT);
    say(r, s.seals === 1 ? SIEGE.safe : SIEGE.nobody);
    if (s.seals === 2) s.r = RING + 2;
    kit.lock(u);
    return null;
  }
  if (s.stage === 'yield' && u) {
    u.rook!.mark = { x: p.x, z: p.z };
    if (rook) hold(rook, u);
    if (!quiet(r)) return null;
    kit.act('arbiter.leave', u.x, u.z, u);
    to(s, 'out');
    return null;
  }
  if (s.stage === 'out') {
    if (u && s.t > 0.7) {
      s.hushed = false;
      kit.remove(u);
      s.boss = null;
      add(r, SIEGE.end);
      if (rook) hold(rook, p);
    }
    if (!u && s.t > 1.2 && quiet(r)) to(s, 'done');
  }
  return null;
}

function call(s: Siege, r: Rival, kit: SiegeKit) {
  kit.call(CALLED[s.wave]);
  s.wave++;
  add(r, s.wave === 1 ? SIEGE.first : SIEGE.second);
}
/** Perrin, standing where they are; and back in it. */
function hold(u: Unit, at: { x: number; z: number }) {
  const m = u.rook!;
  if (m.role !== 'still') {
    Object.assign(m, { role: 'still', bolts: [], home: { x: u.x, z: u.z } });
    Object.assign(u, { state: 'move', timer: 0, leap: 0, brace: 0, stun: 0, burn: 0 });
  }
  m.mark = { x: at.x, z: at.z };
}
function release(u: Unit | null) {
  if (u) Object.assign(u.rook!, { role: 'fight', move: 'rest', wait: 0.4, t: 0 });
}
/** Ten paces from you, towards the middle (or across it). */
function wardSpot(s: Siege, p: { x: number; z: number }) {
  const dx = s.x - p.x;
  const dz = s.z - p.z;
  const d = Math.hypot(dx, dz);
  const a = d > 1 ? Math.atan2(dx, dz) + 0.35 : 0.6;
  return { x: p.x + Math.sin(a) * 11, z: p.z + Math.cos(a) * 11 };
}
/** The line over the fight, once it's turned. */
export function siegeLabel(s: Siege, left: number): string | null {
  if (s.stage === 'waves') return left > 0 ? `Both armies · ${left} coming at you` : 'Both armies';
  if (s.stage === 'run' || s.stage === 'home') return 'The courier’s bag';
  if (s.day === 2 && !s.turned) return 'The truce';
  return s.turned ? (s.stage === 'duel' ? 'The Concord' : 'Surrounded') : null;
}
