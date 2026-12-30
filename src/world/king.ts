/* Emeric Lorne, King of Aurelia: the last fight, on both roads (what's said is in engine/after.ts). In Magacia's square, or
   at his own empty tomb; just him, and you.

     hello    he says who he is
     mind     (uphold) he can't tell you why, so you go and look: through what he remembers (see mind.ts), to what's left
              of him in the middle of it. That's who you fight, with Perrin and Selwyn, and his better half at the end
     duel     he's had a little of everybody's magic for three hundred years, so he has all eight schools:
                fire    walls of it across the whole ring: get through the gap
                frost   rings out along the ground: jump
                storm   bolts where you are and where you're going: keep moving
                earth   rows of stone coming at you: step between
                light   a beam sweeping round: jump it
                wind    drags you in, and then goes off: get away from him
                shadow  four of him, and only one of them real
                arcane  a thread that feeds your mana to him: get away, or hit him till he drops it
              a sword with nine kings' names on it (his; `NAMES`), that go out one at a time. Every other thing he does is
              done with it:
                sword   he comes at you and swings it: get back, or get round behind him
                lunge   from further off, straight down a line at you: step off it
                guard   his blade up between you, turning whatever's thrown at it, and a lunge out of it: get round
                        behind him, or put a special move through it
                crowns  the Nine Crowns, once he's been driven a third of the way down: up he goes, a sword for every
                        king comes down after you one at a time, and then he does: keep moving, and jump
              (He watches you, too: `pick` has him choose what suits where you are and what you're doing, and more of
              whatever's been landing; and he'll sidestep a shot, or have his guard up for it.)
              and a ninth school, that he never let anybody teach (see blood.ts):
                blood   one of eight spells, whichever kind it comes up as; the rarer, the worse
     pour     a third of the way down, the rest of it comes to him from all over the city
     face     another third, and there's no more King: only who he was. Two things at once, from here on.
     seal     the last of it: he has you; and then Perrin's there
     clash    all you have (and Perrin, and whoever else has come) against all he has
     wake     (uphold) and back to the tomb, where he's himself again
     kneel    beaten. (Uphold: and then he can go.) What happens to him, or to the seat, is up to you (`choose`)
     after    and what you did

   Everything you hit him with lands in full, always (but for what his guard's up for): what makes him hard is how he fights.
   He hurries when you're out of dashes or busy with a spell, steps round behind whoever stands and hacks at him, comes after
   whoever's dodged, aims at where you're going, and does more of what's been landing. And nothing holds him up between one
   part of it and the next: hit him hard enough and he's that much further down. Get out
   of the way of what he does, all of it, and he's left wide open for a moment, down on a knee with a light round him
   (`spent`), and that's when it tells (`WIDE`). Whatever catches you, there's no opening after.

   Everything that hurts is written on the ground before it does. The sim runs it (`stepKing`). */
import { ENDING, LORNE, type Ending } from '../engine/after';
import { ELEMENT_COLOR } from '../engine/content';
import { ELEMENTS } from '../engine/schools';
import type { Path, Said } from '../engine/story';
import type { Element } from '../engine/types';
import { beats, card, defineAct, dusk, easeOut, ground, lerp, light, on, prop, propTo, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import { atHour, HALLS } from './places';
import { say, type Rival } from './rival';
import { DRAWN } from './pouring';
import { ARRIVE, BOLT_WIDE, TELL } from './rook';
import type { Sim, Unit } from './sim';
import { bound } from './wits';
import { landed } from './wings';
import { felt, floor, jolt, ringOut, STORM, strike } from './spells';
import type { Clash } from './sunder';
import { BLOOD, LIGHT_WIDE, LOT, BT, MEND_TIME, RED, rollBlood, THORN, TIDE_WIDE, VEIN_SPEED, type Blood } from './blood';
import { makeMind, mindLabel, REST, stepMind, VEIL, type Look, type Mind } from './mind';

export type KingStage = 'hello' | 'mind' | 'wake' | 'rest' | 'duel' | 'pour' | 'face' | 'seal' | 'clash' | 'kneel' | 'choose' | 'after' | 'done';
type Steel = 'sword' | 'lunge' | 'guard' | 'crowns';
type Move = Element | Steel | 'blood' | 'rest';
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
/** Everyone he's been, first to last: they're down the blade of his sword. The last is who he is just now. */
export const NAMES = ['Aldwin', 'Osric', 'Bertrand', 'Halden', 'Leofric', 'Edmund', 'Corwin', 'Tobias', 'Anselm'];
interface Disc { x: number; z: number; r: number; t: number; harm: number; by?: Move }
/** A wall of fire: which way it goes, how far along (from one side of the ring to the other), and where its gap is. */
interface Wall { yaw: number; s: number; wait: number; gap: number; hit: boolean }
interface Ring { x: number; z: number; r: number; hit: boolean; speed?: number; harm?: number }
/** Perrin or Selwyn, fighting him with you: which way off him they are, what they're about, and how many goes they've had. */
interface Aide { a: number; way: 'round' | 'in' | 'strike'; wait: number; n: number; on: boolean }
export interface King {
  path: Path;
  stage: KingStage;
  t: number;
  /** The ring you're both in: always closed. */
  x: number;
  z: number;
  r: number;
  turned: true;
  /** Where he's standing when you get there, and where it comes to a push. */
  mid: { x: number; z: number };
  phase: 1 | 2 | 3;
  who: Unit | null;
  /** Perrin, once they've come; and Selwyn, on the road where she does. */
  rook: Unit | null;
  arbiter: Unit | null;
  move: Move;
  moveT: number;
  step: number;
  wait: number;
  deck: Element[];
  side: 1 | -1;
  turnIn: number;
  discs: Disc[];
  walls: Wall[];
  rings: Ring[];
  sweep: { yaw: number; rate: number; t: number; again: number; arms: number; from: number; blood?: boolean } | null;
  pull: { t: number; blood?: boolean } | null;
  /** The thread: how long it's been on you, and what he had when it was. */
  tether: { t: number; hp: number; blood?: boolean; sip?: number } | null;
  /** What came up in his hand, and whether it's landed yet; what he's getting back by it; and the one place to stand. */
  lot: { type: Blood; t: number; up: boolean } | null;
  mend: { t: number; hp: number } | null;
  last: { x: number; z: number; t: number } | null;
  /** The sword, drawn back: which way, and how long. */
  slash: { yaw: number; t: number } | null;
  /** How many things he's done. */
  done: number;
  shades: Unit[];
  /** Whatever he had when he went four ways. */
  shadeHp: number;
  /** Seconds he's reeling: everything tells on him the more. */
  spent: number;
  /** Whether anything's caught you since he began on this; and whether you've been told what that's worth. */
  caught: boolean;
  /** He's been after you once already, since he began on this. */
  chased?: boolean;
  /** How many things he's done one straight after another, with nothing in between. */
  strung?: number;
  shown: boolean;
  /** Seconds till the next bolt of its own accord (once there's no more King). */
  stray: number;
  seen: Partial<Record<Move, boolean>>;
  clash: Clash | null;
  tries: number;
  tapped: boolean;
  held: boolean;
  tapAt: number;
  helped: boolean;
  away: boolean;
  /** Been here before: nothing's left to decide. */
  again: boolean;
  /** How many died in the war you picked, in words: you're asked. */
  toll: string;
  ending: Ending | null;
  /** What there is in his head, and where (see mind.ts); and whether you've been through it already. */
  spots: { x: number; z: number }[];
  mind: Mind | null;
  recalled: boolean;
  /** What Perrin and Selwyn are each about, in there with you; and which of them's on which side, walking behind. */
  aides: [Aide, Aide];
  swap: boolean;
  /** How often each thing he does has been tried on you, and how often it's told. */
  tried: Partial<Record<Move, number>>;
  told: Partial<Record<Move, number>>;
  /** Seconds till he'll sidestep again, or put his guard up; how many casts of yours he's seen; and whether you're in
      front of him, and he's turned something of yours on the blade. */
  flitIn: number;
  guardIn: number;
  casts: number;
  front: boolean;
  parried: boolean;
  /** Down a line: from where, which way, how far, and whether it's caught you. */
  dash: { yaw: number; far: number; gone: number; hit: boolean } | null;
  /** When (by `done`) the Nine Crowns come again. */
  crownsAt: number;
  /** Where you came in, to come back to. */
  tomb: { x: number; z: number; r: number; mid: { x: number; z: number } };
}
export interface KingKit {
  /** Him, as he's known, or as he was; or one that isn't him at all. */
  king(look: 'king' | 'lorne' | 'shade' | 'husk' | 'blank', x: number, z: number): Unit;
  rook(x: number, z: number): Unit;
  arbiter(x: number, z: number): Unit;
  /** Somebody he remembers, or doesn't quite. */
  folk(look: 'friend' | 'faded' | 'soldier' | 'kid', x: number, z: number, scale: number, who?: number): Unit;
  fall(u: Unit): void;
  /** You're somewhere else, looking at this; and you've been far enough in not to have to do it again. */
  you(x: number, z: number, look: { x: number; z: number }): void;
  recalled(): void;
  remove(u: Unit): void;
  act(id: string, element: Element, x: number, z: number, o?: { yaw?: number; pow?: number; rad?: number; targets?: Unit[]; color?: string }): void;
  lock(u: Unit): void;
  put(u: Unit, x: number, z: number): void;
  walk(u: Unit, dx: number, dz: number): void;
  /** You're dragged along. */
  drag(dx: number, dz: number): void;
  /** You're hurt by this share of your whole health; held; or lose this share of your mana. */
  hurt(share: number, by: Unit): void;
  hold(sec: number): void;
  drain(share: number): void;
  feed(text: string): void;
}

export const KING_LIVES = 5;
/** Where he goes from one part of it to the next, as shares of his health; and what's left at the end. */
const FLOOR = { 1: 0.68, 2: 0.36, 3: 0.08 } as const;
const DONE = 0.04;
/** Shares of your health. */
const HARM = { fire: 0.15, frost: 0.13, storm: 0.11, earth: 0.12, light: 0.14, wind: 0.17, shadow: 0.13, sword: 0.14, lunge: 0.13, blade: 0.09, crown: 0.2, wave: 0.13 };
const T0 = { fire: 1, frost: 0.95, earth: 0.85, light: 1.05, wind: 1.7, shade: 0.95, pop: 0.7 };
export const WALL_SPEED = 11.5;
export const GAP = 3;
export const WAVE_SPEED = 12.5;
export const BEAM_FAR = 26;
export const BEAM_LIFE = 2.7;
export const BURST_WIDE = 7.6;
export const THREAD_FAR = 15;
const THREAD_LIFE = 5;
const SHADE_LIFE = 5.2;
const ROW = { n: 7, gap: 3, wide: 2, each: 0.1 };
/** The sword: how long it's drawn back, how far it goes, and how far round to either side. */
export const SLASH = { tell: 0.75, far: 7.8, wide: 1.2, gap: 0.62 };
/** The lunge: how long it's shown, how long it takes, how wide it is. And how long he'll stand behind his guard. */
export const LUNGE = { tell: 0.66, time: 0.2, wide: 1.5, far: 15 };
const GUARD = 1.7;
/** The Nine Crowns: the first sword, how far apart they come, and how long each is shown; and him after them. */
export const NINE = { up: 0.95, gap: 0.3, tell: 0.85, wide: 2.5, high: 3.6, over: 13, land: 4.75, warn: 1.15, blow: 5.6 };
const APART = 8;
const TAP = 0.058;
const PUSH = 0.17;
const LEAD = 1.1;
const LOST = 0.4;
/** What a blow of yours is worth while he's open; and for how long you've got him, each part. */
const WIDE = 1.75;
const OPEN = { 1: 1.8, 2: 1.5, 3: 1.3 } as const;
/** How much harder he hits than what's in HARM: the same from first to last, however many times you fall. (It's made for
    somebody of his own level, in one of the better forms, who gets out of the way: whoever stands there and
    swings is beaten. See WORTH in outfits.ts.) */
const HEAVY = 2.9;
const FROM = 24;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const TOLD: Record<Exclude<Move, 'rest' | 'blood'>, string> = {
  sword: 'Here comes the sword! Get back, or get round behind him',
  lunge: 'He’s coming straight at you! Step off the line',
  guard: 'His guard’s up! Hit him from behind, or use your special move',
  crowns: 'The Nine Crowns! Keep moving, then jump when he lands',
  fire: 'A wall of fire! Find the gap and run through it',
  frost: 'Jump the frost as it reaches you',
  storm: 'Lightning, where you are and where you’re going. Keep moving!',
  earth: 'The ground’s coming up! Step between the rows',
  light: 'The beam’s coming round. Jump over it!',
  wind: 'He’s dragging you in. Get away from him!',
  shadow: 'Only one of them is him: the one with the light over his head',
  arcane: 'He’s drinking your mana! Get right away from him, or hit him till he lets go',
};

/** Going about in his memories, and once he's beaten, there's nobody to dash away from (and a thumb that only means to walk
 *  does it by accident). */
export const dashless = (b: { king?: King | null; cause?: { hush: boolean } | null }) => !!b.cause?.hush || !!b.king && ['mind', 'kneel', 'rest', 'choose', 'after'].includes(b.king.stage);
export const makeKing = (path: Path, at: { x: number; z: number; r: number; mid: { x: number; z: number } }, again: boolean, toll = 'forty', spots: { x: number; z: number }[] = [], recalled = false): King => ({
  path, stage: 'hello', t: 0, ...at, turned: true, phase: 1, who: null, rook: null, arbiter: null, move: 'rest', moveT: 0, step: 0, wait: 1, deck: [], side: 1, turnIn: 2,
  discs: [], walls: [], rings: [], sweep: null, pull: null, tether: null, lot: null, mend: null, last: null, slash: null, done: 0, shades: [], shadeHp: 0, spent: 0, caught: false, shown: false, stray: 3, seen: {},
  clash: null, tries: 0, tapped: false, held: false, tapAt: 0, helped: false, away: false, again, toll, ending: null, spots, mind: null, recalled, tomb: at,
  aides: [{ a: 2.2, way: 'round', wait: 1.4, n: 0, on: true }, { a: -2, way: 'round', wait: 2.2, n: 0, on: true }], swap: false, tried: {}, told: {}, flitIn: 2, guardIn: 5, casts: 0, front: true, parried: false, dash: null, crownsAt: 0,
});

/** Where the camera comes round to, for a look at him: a little to one side, or you'd be standing in the way. */
const beside = (p: { x: number; z: number }, u: { x: number; z: number }) => {
  const a = Math.atan2(u.x - p.x, u.z - p.z) + 0.5;
  return { x: p.x + Math.sin(a) * 9, z: p.z + Math.cos(a) * 9 };
};
const quiet = (r: Rival) => !r.line && !r.queue.length;
function to(k: King, stage: KingStage) {
  k.stage = stage;
  k.t = 0;
}
function hint(r: Rival, text: string, time: number) {
  r.hint = text;
  r.hintLeft = time;
}
/** The least a blow can leave him with: only what the end of it needs (it takes the two of you to finish that). */
export const floorOfKing = (k: King, u: Unit) => (u === k.who ? u.maxHp * DONE : 1);
/** A blow of yours on him: what gets through. */
export function strikeKing(k: King, u: Unit, amount: number, cut?: number): number {
  if (u !== k.who) return amount;
  if (k.spent > 0) amount *= WIDE;
  if (k.move === 'guard' && k.front && cut === undefined) {
    k.parried = true;
    return amount * 0.12;
  }
  return amount;
}
/** Whether he can be hit; and whether there's somebody there to be shown on the bar. */
/** He isn't at you, and nor's anything of his: there's time to read. */
export const calmKing = (k: King) => k.stage !== 'duel' && k.stage !== 'clash' && (k.stage !== 'seal' || !!k.helped);
export const kingFights = (k: King) => k.stage === 'duel' || k.stage === 'pour' || k.stage === 'face' || k.stage === 'seal' || k.stage === 'clash';

/** Whatever he had in hand, gone. */
function calm(k: King, kit: KingKit) {
  for (const u of k.shades) kit.remove(u);
  Object.assign(k, { discs: [], walls: [], rings: [], sweep: null, pull: null, tether: null, lot: null, mend: null, last: null, slash: null, dash: null, shades: [], move: 'rest', moveT: 0, step: 0 });
  k.spent = 0;
  if (k.who) Object.assign(k.who, { leap: 0, brace: 0 });
  if (k.who?.rook) k.who.rook.kneel = false;
}
function still(k: King, kit: KingKit) {
  calm(k, kit);
  const u = k.who!;
  Object.assign(u.rook!, { role: 'still', home: { x: u.x, z: u.z } });
  Object.assign(u, { state: 'move', timer: 0, stun: 0, down: 0, burn: 0, slow: 0, frozen: 0, brace: 0 });
}
function fight(k: King, kit: KingKit, wait: number) {
  k.who!.rook!.role = 'duel';
  k.move = 'rest';
  k.wait = wait;
  kit.lock(k.who!);
}

/** One step. Something for the camera to come round to, if there is. */
export function stepKing(k: King, r: Rival, sim: Sim, dt: number, kit: KingKit): Look | null {
  const p = sim.player;
  const said = LORNE[k.path];
  const here = p.down === 0 && !p.travel;
  k.t += dt;
  const d0 = Math.hypot(p.x - k.x, p.z - k.z);
  if (here && d0 > k.r) {
    p.x = k.x + ((p.x - k.x) * k.r) / d0;
    p.z = k.z + ((p.z - k.z) * k.r) / d0;
  }
  if (!k.who) {
    k.who = kit.king('king', k.mid.x, k.mid.z);
    k.who.yaw = 0;
  }
  const u = k.who;
  // (And he's in it with you, however hard he's leaned on.)
  const dk = Math.hypot(u.x - k.x, u.z - k.z);
  if (kingFights(k) && dk > k.r - 0.6) {
    u.x = k.x + ((u.x - k.x) * (k.r - 0.6)) / dk;
    u.z = k.z + ((u.z - k.z) * (k.r - 0.6)) / dk;
  }
  const m = u.rook!;
  if (u.state !== 'move' && (u.timer -= dt) <= 0) u.state = 'move';
  if (k.stage !== 'done' && k.stage !== 'after') m.mark = { x: p.x, z: p.z };

  if (k.stage === 'hello') {
    if (!here || !landed(p)) return null;
    if (r.said === 0) {
      r.said = 1;
      // (Wherever you've come down, he's between you and the middle of it.)
      const out = Math.hypot(p.x - k.mid.x, p.z - k.mid.z);
      if (out > 12) kit.put(u, p.x + ((k.mid.x - p.x) / out) * 9, p.z + ((k.mid.z - p.z) / out) * 9);
      kit.act('king.halo', 'arcane', u.x, u.z);
      say(r, k.again || k.recalled ? said.hello.slice(0, 1) : said.hello);
      k.t = 0;
      return beside(p, u);
    }
    if (!quiet(r) || k.t < 1) return null;
    if (k.path === 'uphold') {
      k.mind = makeMind(k.spots, k.again || k.recalled);
      kit.act('mind.marks', 'light', u.x, u.z);
      to(k, 'mind');
      return null;
    }
    fight(k, kit, 0.6);
    kit.act('king.gather', 'arcane', u.x, u.z, { targets: [u] });
    to(k, 'duel');
    return null;
  }
  if (k.stage === 'mind') {
    if (!here) return null;
    const next = stepMind(k, k.mind!, r, sim, dt, kit);
    if (next !== 'fight') return next;
    fight(k, kit, 0.6);
    kit.act('king.halo', 'arcane', u.x, u.z);
    kit.act('king.gather', 'arcane', u.x, u.z, { targets: [k.who!] });
    to(k, 'duel');
    return null;
  }
  if (k.stage === 'duel') {
    if (k.mind) beside3(k, sim, dt, kit, here);
    if (!here) {
      if (!k.away) {
        k.away = true;
        still(k, kit);
        if (p.down > 0) {
          say(r, said.fell);
          u.hp = Math.min(u.maxHp * (k.phase === 1 ? 1 : FLOOR[(k.phase - 1) as 1 | 2]), u.hp + u.maxHp * 0.05);
        }
      }
      m.mark = { x: k.x, z: k.z };
      return null;
    }
    if (k.away) {
      k.away = false;
      fight(k, kit, 1.2);
    }
    if (u.hp <= u.maxHp * (FLOOR[k.phase] + 0.002) && !p.dash && landed(p)) {
      still(k, kit);
      sim.lock = null;
      if (k.phase === 3) {
        say(r, said.seal);
        kit.put(u, k.mid.x, k.mid.z);
        kit.act('king.seal', 'arcane', u.x, u.z, { targets: [u] });
        kit.hold(3.4);
        r.hintLeft = 0;
        to(k, 'seal');
        return beside(p, u);
      }
      say(r, k.phase === 1 ? said.pour : said.face);
      kit.act(k.phase === 1 ? 'king.pour' : 'king.face', 'arcane', u.x, u.z, { targets: [u] });
      r.hintLeft = 0;
      to(k, k.phase === 1 ? 'pour' : 'face');
      return beside(p, u);
    }
    hazards(k, sim, dt, kit, here);
    if (k.stage === 'duel') mind(k, r, sim, dt, kit);
    return null;
  }
  if (k.stage === 'pour' || k.stage === 'face') {
    // (Under cover of the flash: another man altogether, in the same place.)
    if (k.stage === 'face' && k.phase === 2 && k.t >= FACE_AT) {
      const n = kit.king(k.mind ? 'blank' : 'lorne', u.x, u.z);
      Object.assign(n, { x: u.x, z: u.z, y: u.y, yaw: u.yaw, maxHp: u.maxHp, hp: u.hp });
      n.rook!.role = 'still';
      kit.remove(u);
      k.who = n;
      k.phase = 3;
      return null;
    }
    if (k.t < POUR_TIME || !quiet(r) || !here) return null;
    k.phase = k.stage === 'pour' ? 2 : 3;
    k.crownsAt = k.done + 3;
    k.deck = [];
    fight(k, kit, 0.5);
    to(k, 'duel');
    return null;
  }
  if (k.stage === 'seal') {
    // (Held, with all of it coming down; and then there's somebody at your shoulder.)
    if (here && k.t < SEAL_AT) kit.hold(0.3);
    p.safe = Math.max(p.safe, 0.2);
    if (!k.rook) {
      if (k.t < 1.9 || !here) return null;
      const a = Math.atan2(u.x - p.x, u.z - p.z);
      const n = kit.rook(p.x - Math.cos(a) * 2.2, p.z + Math.sin(a) * 2.2);
      k.rook = n;
      n.leap = FROM;
      n.rook!.mark = { x: u.x, z: u.z };
      kit.act('rook.arrive', 'storm', n.x, n.z);
      return null;
    }
    const n = k.rook;
    n.rook!.mark = { x: u.x, z: u.z };
    const s = k.t - 1.9;
    if (!k.mind) n.leap = s < ARRIVE ? FROM * Math.min(1, Math.max(0, (ARRIVE - s) / 0.22)) : 0;
    if (k.t < SEAL_AT) return null;
    if (!k.helped) {
      k.helped = true;
      kit.act('king.broke', k.mind ? 'light' : 'storm', p.x, p.z);
      // (In there it's Emeric himself who's had enough of it.)
      const self = k.mind?.self;
      if (self) {
        const a = Math.atan2(u.x - p.x, u.z - p.z);
        kit.put(self, p.x + Math.sin(a) * 1.6 + Math.cos(a) * 1.9, p.z + Math.cos(a) * 1.6 - Math.sin(a) * 1.9);
        self.rook!.mark = { x: u.x, z: u.z };
        Object.assign(self, { state: 'windup', timer: 1.6, swing: 3 });
        self.blows++;
        kit.act('arbiter.flit', 'light', self.x, self.z);
      }
      say(r, said.rook);
      return null;
    }
    if (!quiet(r) || !here) return null;
    return clash(k, r, sim, kit, said.help);
  }
  if (k.stage === 'clash') return push(k, r, sim, dt, kit);
  if (k.stage === 'wake') {
    if (k.t < 1.6 || !quiet(r)) return null;
    const m = k.mind!;
    if (!m.veil) {
      m.veil = { t: 0, to: 'tomb', over: false };
      kit.act('mind.wash', 'light', p.x, p.z);
      return null;
    }
    m.veil.t += dt;
    if (m.veil.t < VEIL) return null;
    // (And it's the same evening, in the crypt, and he's holding your hand.)
    if (m.self) kit.remove(m.self);
    kit.remove(u);
    Object.assign(k, k.tomb, { mind: null });
    const n = kit.king('lorne', k.mid.x, k.mid.z);
    n.team = 0;
    k.who = n;
    kit.you(k.mid.x, k.mid.z + 5, n);
    kit.put(k.rook!, p.x - 2.6, p.z - 1);
    if (k.arbiter) kit.put(k.arbiter, p.x + 3, p.z - 0.6);
    k.rook!.rook!.mark = { x: p.x, z: p.z };
    if (k.arbiter) k.arbiter.rook!.mark = { x: n.x, z: n.z };
    say(r, told(said.kneel, k));
    to(k, 'kneel');
    return { ...beside(p, n), now: true };
  }
  if (k.stage === 'rest') {
    const gone = (u.leap ?? 0) >= 60;
    // (Selwyn's down on one knee for the last of it, till he's gone.)
    if (k.arbiter && r.line && r.voice === 'arbiter') k.arbiter.rook!.kneel = true;
    if (!quiet(r)) return null;
    if (k.step === 0) {
      k.step = 1;
      k.t = 0;
      kit.act('mind.rest', 'light', u.x, u.z);
      return beside(p, u);
    }
    if (!gone && k.t > REST) {
      u.leap = 60;
      kit.remove(u);
      return null;
    }
    if (k.step === 1 && k.t > REST + 2) {
      k.step = 2;
      if (k.arbiter) k.arbiter.rook!.kneel = false;
      say(r, said.after!);
      return beside(p, k.rook!);
    }
    if (k.step === 2) {
      // (There's nothing to ask: it's what you came for.)
      k.ending ??= 'open';
      to(k, 'choose');
    }
    return null;
  }
  if (k.stage === 'kneel') {
    // (Down on the step: he keeps his feet, just about.)
    if (k.t < 1.2 || !quiet(r)) return null;
    if (k.again) {
      kit.act('rook.vanish', 'storm', k.rook!.x, k.rook!.z, { targets: [k.rook!] });
      to(k, 'done');
    } else if (said.rest) {
      k.step = 0;
      say(r, said.rest);
      to(k, 'rest');
    } else to(k, 'choose');
    return null;
  }
  if (k.stage === 'choose') {
    if (!k.ending) return null;
    say(r, ENDING[k.ending].said);
    kit.act(k.ending === 'sit' ? 'king.sit' : k.ending === 'open' ? 'king.open' : 'king.home', 'arcane', u.x, u.z, { pow: k.ending === 'spare' ? 1 : 0, targets: [u] });
    to(k, 'after');
    return beside(p, k.path === 'uphold' ? k.rook! : u);
  }
  if (k.stage === 'after') {
    if (k.ending === 'finish' && k.t > GONE_AT && u.leap !== 60) {
      u.leap = 60;
      kit.remove(u);
    }
    if (k.t > 4.6 && quiet(r)) to(k, 'done');
  }
  return null;
}
export const POUR_TIME = 3.6;
export const FACE_AT = 1.7;
const SEAL_AT = 1.9 + ARRIVE + 0.15;
const GONE_AT = 3.2;

/** With somebody either side of you, for once; and each fights him in their own way. Perrin goes round him just out of
    reach, and in, and out again; Selwyn keeps well off, moves, and throws light at him three at a time. (They keep out of
    your way, and right back from what's coming down; and not a blow when there's four of him, or they'd be telling you
    which.) His better half's no fighter: he keeps to the edge of it, wherever the two of you aren't. */
function beside3(k: King, sim: Sim, dt: number, kit: KingKit, here: boolean) {
  const u = k.who!;
  const p = sim.player;
  const { self } = k.mind!;
  /** On their way to a spot at a run, facing where they're going; or there, and facing him. */
  const run = (w: Unit, x: number, z: number, speed: number, near: number) => {
    const dx = x - w.x;
    const dz = z - w.z;
    const d = Math.hypot(dx, dz);
    const there = d <= near;
    if (!there) {
      const v = Math.min(d, speed * dt) / d;
      kit.walk(w, dx * v, dz * v);
    }
    w.rook!.home = { x: w.x, z: w.z };
    w.rook!.mark = there || d < 1.2 ? { x: u.x, z: u.z } : { x: w.x + (dx / d) * 5, z: w.z + (dz / d) * 5 };
    return there;
  };
  if (self) {
    // (Round the edge, away from whichever of you is nearer; and not back and forth.)
    const out = k.r - 1.6;
    let a = Math.atan2(self.x - k.x, self.z - k.z);
    for (const q of [p, u]) {
      if (Math.hypot(q.x - self.x, q.z - self.z) > 8) continue;
      a += wrap(a - Math.atan2(q.x - k.x, q.z - k.z)) >= 0 ? 0.3 : -0.3;
    }
    run(self, k.x + Math.sin(a) * out, k.z + Math.cos(a) * out, 6.5, 0.6);
  }
  if (!here) return;
  const yours = Math.atan2(p.x - u.x, p.z - u.z);
  const hide = k.move === 'shadow';
  const stay = hide || !!k.pull || k.move === 'crowns' || !!k.dash;
  ([k.rook, k.arbiter] as const).forEach((w, i) => {
    if (!w || w.leap) return;
    const q = k.aides[i];
    if (w.state !== 'move' && (w.timer -= dt) <= 0) w.state = 'move';
    q.wait -= dt;
    if (stay && q.way === 'in') q.way = 'round';
    if (q.way === 'in') {
      // Straight in at him.
      const a = Math.atan2(w.x - u.x, w.z - u.z);
      if (!run(w, u.x + Math.sin(a) * 2.7, u.z + Math.cos(a) * 2.7, 13.5, 0.3)) return;
      const big = ++q.n % 3 === 0;
      Object.assign(q, { way: 'strike', wait: big ? 0.42 : 0.3 });
      Object.assign(w, { state: 'windup', timer: q.wait, swing: big ? 2 : 0 });
      w.blows++;
      return;
    }
    if (q.way === 'strike') {
      w.rook!.home = { x: w.x, z: w.z };
      w.rook!.mark = { x: u.x, z: u.z };
      if (q.wait > 0) return;
      // (And out again, the other side of him from last time.)
      Object.assign(q, { way: 'round', wait: 2.4 + sim.random() * 1.8, a: (q.n % 2 ? -1 : 1) * (1.7 + sim.random() * 0.9), on: true });
      if (Math.hypot(w.x - u.x, w.z - u.z) > 4.6 || hide) return;
      kit.act(w.swing === 2 ? 'rook.sweep' : 'rook.stab', 'storm', w.x, w.z, { yaw: Math.atan2(u.x - w.x, u.z - w.z), targets: [w] });
      u.hp = Math.max(floorOfKing(k, u), u.hp - u.maxHp * 0.005);
      return;
    }
    // Round him, off to one side of where you are, and never on top of you.
    const far = (i ? 11 : 6.2) + (stay ? 3 : 0);
    let a = yours + q.a;
    let x = u.x + Math.sin(a) * far;
    let z = u.z + Math.cos(a) * far;
    const out = Math.hypot(x - k.x, z - k.z) / (k.r - 1.5);
    if (out > 1) {
      // (Off the edge of the ring: the other way about, then.)
      a = yours - q.a;
      const [x2, z2] = [u.x + Math.sin(a) * far, u.z + Math.cos(a) * far];
      const less = Math.hypot(x2 - k.x, z2 - k.z) / (k.r - 1.5);
      if (less < out) [x, z] = [x2, z2];
      const over = Math.max(1, Math.min(out, less));
      x = k.x + (x - k.x) / over;
      z = k.z + (z - k.z) / over;
    }
    const near = Math.hypot(x - p.x, z - p.z);
    if (near < 3.2) {
      x += ((x - p.x) / (near || 1)) * 3.2;
      z += ((z - p.z) / (near || 1)) * 3.2;
    }
    // (They don't shuffle about after every step he takes.)
    const off = Math.hypot(x - w.x, z - w.z);
    if (off > 3.2) q.on = true;
    if (q.on) q.on = !run(w, x, z, i ? 8 : 9.5, 0.7);
    else run(w, w.x, w.z, 0, 1);
    if (hide || q.wait > 0) return;
    if (!i) {
      if (!stay) q.way = 'in';
      return;
    }
    if (q.on && off > 6) return;
    // Three of them, one after another; and somewhere else, for the next.
    Object.assign(w, { state: 'windup', timer: 0.34, swing: 4 });
    w.blows++;
    kit.act('mind.shot', 'light', w.x, w.z, { targets: [w, u] });
    u.hp = Math.max(floorOfKing(k, u), u.hp - u.maxHp * 0.0015);
    q.n++;
    q.wait = 0.3;
    if (q.n % 3) return;
    q.wait = 2 + sim.random() * 1.4;
    q.a = -Math.sign(q.a) * (1.2 + sim.random() * 1.1);
  });
}
const told = (lines: Said[], k: King) => lines.map((l): Said => (typeof l === 'string' ? l : [l[0], l[1].replace('{toll}', k.toll)]));

/** What's already written comes to pass, whatever he's doing now. */
function hazards(k: King, sim: Sim, dt: number, kit: KingKit, here: boolean) {
  const p = sim.player;
  const u = k.who!;
  const over = p.y - sim.arena.heightAt(p.x, p.z);
  /** (He remembers what's worked.) */
  const hurt = (share: number, by?: Move) => {
    if (!here) return;
    k.caught = true;
    if (by) k.told[by] = (k.told[by] ?? 0) + 1;
    kit.hurt(share * HEAVY, u);
  };
  for (const q of k.discs) if ((q.t -= dt) <= 0 && Math.hypot(p.x - q.x, p.z - q.z) < q.r + 0.15 && over < 2.8) hurt(q.harm, q.by);
  k.discs = k.discs.filter((q) => q.t > 0);
  for (const w of k.walls) {
    if ((w.wait -= dt) > 0) continue;
    const was = w.s;
    w.s += WALL_SPEED * dt;
    const at = (p.x - k.x) * Math.sin(w.yaw) + (p.z - k.z) * Math.cos(w.yaw);
    const off = (p.x - k.x) * Math.cos(w.yaw) - (p.z - k.z) * Math.sin(w.yaw);
    if (w.hit || at < was - 0.6 || at > w.s + 0.6) continue;
    if (Math.abs(off - w.gap) < GAP) continue;
    w.hit = true;
    hurt(HARM.fire, 'fire');
  }
  k.walls = k.walls.filter((w) => w.s < k.r);
  for (const w of k.rings) {
    const was = w.r;
    w.r += (w.speed ?? WAVE_SPEED) * dt;
    const far = Math.hypot(p.x - w.x, p.z - w.z);
    if (w.hit || w.r <= 0 || far < was - 0.5 || far > w.r + 0.3) continue;
    w.hit = true;
    if (over < 0.55) hurt(w.harm ?? HARM.frost, 'frost');
  }
  k.rings = k.rings.filter((w) => w.r < k.r * 2);
  if (k.sweep) {
    const s = k.sweep;
    s.t += dt;
    s.again -= dt;
    if (s.t > s.from) s.yaw += s.rate * dt;
    if (s.t > s.from && s.again <= 0) {
      const dx = p.x - u.x;
      const dz = p.z - u.z;
      for (let i = 0; i < s.arms; i++) {
        const a = s.yaw + i * Math.PI;
        const ahead = dx * Math.sin(a) + dz * Math.cos(a);
        if (ahead < 0.5 || ahead > BEAM_FAR || Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) > 0.75 || over > 0.75) continue;
        s.again = 0.8;
        hurt(s.blood ? BLOOD['A−'].harm : HARM.light, 'light');
        break;
      }
    }
    if (s.t > s.from + BEAM_LIFE) k.sweep = null;
  }
  if (k.pull) {
    const { blood } = k.pull;
    k.pull.t += dt;
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    if (here && k.pull.t > 0.3 && d > 2.5) {
      const v = (over > 0.5 ? 2.6 : blood ? 5.2 : 4.6) * dt;
      kit.drag((dx / d) * v, (dz / d) * v);
    }
    if (k.pull.t >= (blood ? BT.tide : T0.wind)) {
      if (d < (blood ? TIDE_WIDE : BURST_WIDE) && over < 3) hurt(blood ? BLOOD['B−'].harm : HARM.wind, 'wind');
      k.pull = null;
    }
  }
  // (Never back past where this part of it began.)
  const mend = (share: number) => {
    const most = u.maxHp * (k.phase === 1 ? 1 : FLOOR[(k.phase - 1) as 1 | 2]);
    const got = u.hp < most ? Math.min(most, u.hp + u.maxHp * share) - u.hp : 0;
    u.hp += got;
    return got;
  };
  if (k.slash && (k.slash.t += dt) >= SLASH.tell) {
    const d = Math.hypot(p.x - u.x, p.z - u.z);
    if (d < SLASH.far && over < 2.6 && (d < 1 || Math.abs(wrap(Math.atan2(p.x - u.x, p.z - u.z) - k.slash.yaw)) < SLASH.wide)) hurt(HARM.sword, 'sword');
    k.slash = null;
  }
  if (k.mend) {
    const s = k.mend;
    s.t += dt;
    s.hp += mend(0.014 * dt);
    if (s.hp - u.hp > u.maxHp * 0.022 || s.t > MEND_TIME) {
      if (s.t <= MEND_TIME) kit.act('king.snap', 'arcane', u.x, u.z, { color: RED });
      k.mend = null;
    }
  }
  if (k.last && (k.last.t += dt) >= BT.last) {
    if (Math.hypot(p.x - k.last.x, p.z - k.last.z) > LIGHT_WIDE + 0.3) hurt(BLOOD['AB−'].harm);
    k.last = null;
  }
  if (k.tether) {
    const s = k.tether;
    s.t += dt;
    const far = Math.hypot(u.x - p.x, u.z - p.z);
    if (s.t > 0.7) {
      if (!s.blood) kit.drain(0.13 * dt);
      else if ((s.sip = (s.sip ?? 0) - dt) <= 0) {
        s.sip = 0.65;
        hurt(BLOOD['AB+'].harm);
      }
      s.hp += mend((s.blood ? 0.012 : 0.007) * dt);
    }
    const broke = far > THREAD_FAR || s.hp - u.hp > u.maxHp * 0.035;
    if (broke || s.t > THREAD_LIFE || !here) {
      k.tether = null;
      if (broke) {
        k.spent = 1.5;
        kit.act('king.snap', 'arcane', (u.x + p.x) / 2, (u.z + p.z) / 2, s.blood ? { color: RED } : {});
      }
    }
  }
}

/** What he does next: steel and magic by turns, and every fifth thing his own blood. Whichever it is, it's what suits: how
    far off you are, whether you're standing about, how much you've got left; and what's been landing on you. */
function pick(k: King, sim: Sim, d: number, over: number): Move {
  const p = sim.player;
  const n = ++k.done;
  if (k.phase > 1 && n >= k.crownsAt) return 'crowns';
  if (n % 5 === 0) return 'blood';
  if (n % 2) return d > 9.5 || over > 2.6 ? 'lunge' : 'sword';
  const fresh: Element[] = ['light', 'shadow', 'wind', 'arcane'];
  if (!k.deck.length) k.deck = k.phase === 1 ? ['fire', 'frost', 'storm', 'earth'] : [...fresh, 'fire', 'frost', 'storm', 'earth'];
  const still = Math.hypot(p.vx, p.vz) < 2.5 || (sim.wits?.still ?? 0) > 0.5;
  const winded = sim.wits?.winded ? 1.6 : 1;
  const suits: Partial<Record<Element, number>> = {
    fire: (d > 9 ? 1.6 : 1) * winded,
    frost: d < 9 ? 1.5 : 0.8,
    storm: still ? 2.4 : 1,
    earth: still ? 2 : d > 13 ? 0.5 : 1,
    light: d < 12 ? 1.4 : 0.8,
    wind: (d > 10 ? 1.8 : d < 5 ? 1.5 : 1) * winded,
    arcane: d < THREAD_FAR - 4 ? 1.3 : 0.4,
  };
  // (Never the same thing twice running: what he's done is out of the deck till it's gone round.)
  let best = k.deck[0];
  let most = -1;
  for (const e of k.deck) {
    const worked = ((k.told[e] ?? 0) + 1) / ((k.tried[e] ?? 0) + 1);
    const w = (suits[e] ?? 1) * (0.6 + Math.min(1.5, worked)) * (k.phase > 1 && !k.seen[e] ? 5 : 1) * (0.35 + sim.random());
    if (w > most) [best, most] = [e, w];
  }
  k.deck = k.deck.filter((e) => e !== best);
  return best;
}

function mind(k: King, r: Rival, sim: Sim, dt: number, kit: KingKit) {
  const p = sim.player;
  const u = k.who!;
  const dx = p.x - u.x;
  const dz = p.z - u.z;
  const d = Math.hypot(dx, dz) || 1e-3;
  k.moveT += dt;
  k.spent = Math.max(0, k.spent - dt);
  u.rook!.kneel = k.spent > 0.3 && k.move === 'rest';
  const face = (rate = 8) => (u.yaw += wrap(Math.atan2(dx, dz) - u.yaw) * Math.min(1, rate * dt));
  const cast = (time: number, swing: number) => {
    Object.assign(u, { state: 'windup', timer: time, swing });
    u.blows++;
  };
  const rest = (time: number) => {
    // (And straight in after it, while you're still busy with it.)
    if ((k.move === 'fire' || k.move === 'frost' || k.move === 'storm' || k.move === 'earth') && sim.random() < 0.1 + 0.25 * k.phase) return begin('lunge', true);
    // (You got out of the way of the sword, and that's where he goes next.)
    if (k.move === 'sword' && !k.caught && k.phase > 1 && !k.chased && sim.random() < 0.2 * k.phase) {
      k.chased = true;
      return begin('lunge', true);
    }
    // (And one thing straight after another, more of them the further down he is: when he's done with all of them, there's your opening.)
    if (!['guard', 'blood', 'rest'].includes(k.move) && (k.strung ?? 0) < k.phase && sim.random() < 0.26 * (k.phase + 1)) {
      k.strung = (k.strung ?? 0) + 1;
      return begin(pick(k, sim, d, over), true);
    }
    k.strung = 0;
    // (You were out of the way of every bit of it: he's put all he had into that, and he's nowhere.)
    const missed = !k.caught && !['guard', 'arcane', 'shadow', 'blood', 'rest'].includes(k.move);
    if (missed) k.spent = Math.max(k.spent, OPEN[k.phase]);
    if (k.spent > 1) {
      kit.act('king.wide', 'light', u.x, u.z, { targets: [u] });
      if (!k.shown) hint(r, 'You dodged it, and he’s wide open! Hit him with everything!', 3.5);
      k.shown = true;
    }
    k.move = 'rest';
    k.wait = time * (k.phase === 3 ? 0.3 : k.phase === 2 ? 0.42 : 0.6);
  };
  const disc = (id: string, el: Element, x: number, z: number, wide: number, t: number, harm: number) => {
    k.discs.push({ x, z, r: wide, t, harm, by: k.move });
    kit.act(id, el, x, z, { rad: wide });
  };
  const begin = (next: Move, after = false) => {
    if (!after) Object.assign(k, { caught: false, chased: false });
    Object.assign(k, { move: next, moveT: 0, step: 0, parried: false });
    k.tried[next] = (k.tried[next] ?? 0) + 1;
    if (k.seen[next]) return;
    k.seen[next] = true;
    if (next !== 'blood' && next !== 'rest') hint(r, TOLD[next], 4.5);
  };
  const over = p.y - sim.arena.heightAt(p.x, p.z);
  const shot = p.casts !== k.casts;
  k.casts = p.casts;
  k.front = Math.abs(wrap(Math.atan2(dx, dz) - u.yaw)) < 1.25;
  k.flitIn -= dt;
  k.guardIn -= dt;
  // (There's no more King, and it's getting away from him.)
  if (k.phase > 1 && k.move !== 'crowns' && k.spent <= 0 && (k.stray -= dt) <= 0) {
    k.stray = (k.phase === 3 ? 2 : 3.6) + sim.random() * 1.4;
    const at = bound(sim, 0.6);
    disc('sunder.bolt', 'storm', at.x, at.z, BOLT_WIDE, TELL.bolt, HARM.storm);
  }
  if (k.move === 'rest') {
    face();
    if (k.spent > 0) return;
    if ((k.turnIn -= dt) <= 0) {
      k.turnIn = 2 + sim.random() * 2.5;
      k.side = k.side === 1 ? -1 : 1;
    }
    const { phase } = k;
    // (He presses you: nearer, and quicker about it, the further down he is.)
    const inward = Math.max(-1, Math.min(1, (d - (phase === 1 ? 7.5 : 6.5)) * 0.4));
    let gx = (-dz / d) * k.side + (dx / d) * inward * 1.3;
    let gz = (dx / d) * k.side + (dz / d) * inward * 1.3;
    const cx = k.x - u.x;
    const cz = k.z - u.z;
    const out = Math.hypot(cx, cz);
    if (out > k.r * 0.7) {
      gx += (cx / out) * 1.5;
      gz += (cz / out) * 1.5;
    }
    const l = Math.hypot(gx, gz) || 1;
    const pace = 3 + phase * 0.5;
    kit.walk(u, (gx / l) * pace * dt, (gz / l) * pace * dt);
    u.moving = true;
    // Something thrown at him from a way off: his guard's up for it, or he isn't there.
    if ((shot || p.charge > 0.35) && d > 5.5) {
      if (k.guardIn <= 0 && sim.random() < 0.4) {
        k.guardIn = 9 - phase;
        return begin('guard');
      }
      if (k.flitIn <= 0) {
        k.flitIn = sim.random() < 0.65 ? 5 - phase : 1;
        if (k.flitIn > 1) {
          const a = Math.atan2(u.x - p.x, u.z - p.z) + k.side * 0.5;
          const x = p.x + Math.sin(a) * (d - 1);
          const z = p.z + Math.cos(a) * (d - 1);
          if (Math.hypot(x - k.x, z - k.z) < k.r - 1.5) {
            kit.act('king.flit', 'arcane', u.x, u.z);
            kit.put(u, x, z);
            kit.act('king.flit', 'arcane', u.x, u.z);
          }
        }
      }
    }
    // Stood right up against him, hacking away: he isn't there, he's behind you.
    if ((shot || p.charge > 0.35) && d < 4.5 && k.flitIn <= 0) {
      k.flitIn = 6 - phase;
      const x = p.x + (dx / d) * 3;
      const z = p.z + (dz / d) * 3;
      if (Math.hypot(x - k.x, z - k.z) < k.r - 1.5) {
        kit.act('king.flit', 'arcane', u.x, u.z);
        kit.put(u, x, z);
        u.yaw = Math.atan2(p.x - x, p.z - z);
        kit.act('king.flit', 'arcane', u.x, u.z);
        return begin('sword');
      }
    }
    // (No dashes left, or busy with something: that's when.)
    if ((k.wait -= dt * (sim.wits?.winded ? 1.8 : 1) * (sim.wits?.busy ? 1.3 : 1)) > 0) return;
    begin(pick(k, sim, d, over));
  }
  const { phase, moveT: t } = k;
  if (k.move === 'fire') {
    const gap = phase === 3 ? 1.15 : 1.5;
    if (k.step < phase && t >= k.step * gap) {
      if (k.step === 0) cast(T0.fire, 4);
      // Across the ring from behind him, or (after the first) from either side; the gap somewhere you can get to.
      const yaw = Math.atan2(k.x - u.x + dx * 0.6, k.z - u.z + dz * 0.6) + (k.step ? (k.step % 2 ? 1 : -1) * 1.2 : 0);
      const off = (p.x - k.x) * Math.cos(yaw) - (p.z - k.z) * Math.sin(yaw);
      const side = sim.random() < 0.5 ? -1 : 1;
      let hole = off + side * (4 + sim.random() * 3.5);
      if (Math.abs(hole) > k.r * 0.62) hole = off - side * 5;
      k.walls.push({ yaw, s: -k.r, wait: T0.fire, gap: hole, hit: false });
      kit.act('king.wall', 'fire', k.x, k.z, { yaw, pow: hole, rad: k.r });
      k.step++;
    }
    face();
    if (t >= T0.fire + (phase - 1) * gap + 1.3) rest(1.1);
  } else if (k.move === 'frost') {
    const gap = 0.82;
    if (k.step < phase && t >= k.step * gap) {
      if (k.step === 0) cast(T0.frost, 3);
      k.rings.push({ x: u.x, z: u.z, r: 1.5 - WAVE_SPEED * T0.frost, hit: false });
      kit.act('king.frost', 'frost', u.x, u.z, { rad: k.r * 1.3 });
      k.step++;
    }
    if (t >= T0.frost + (phase - 1) * gap + 0.5) rest(1.2);
  } else if (k.move === 'storm') {
    const n = 4 + phase * 2;
    const gap = 0.24;
    if (k.step === 0) cast(0.7, 3);
    if (k.step < n && t >= k.step * gap) {
      const i = k.step++;
      const a = sim.random() * Math.PI * 2;
      const far = i % 3 === 2 ? 3 + sim.random() * 4 : 0;
      const lead = i % 3 === 1 ? 0.75 : 0;
      disc('sunder.bolt', 'storm', p.x + p.vx * lead + Math.sin(a) * far, p.z + p.vz * lead + Math.cos(a) * far, BOLT_WIDE, TELL.bolt, HARM.storm);
    }
    face();
    if (t >= n * gap + 0.5) rest(1.1);
  } else if (k.move === 'earth') {
    const gap = 0.9;
    const casts = phase === 1 ? 1 : 2;
    if (k.step < casts && t >= k.step * gap) {
      cast(T0.earth, 4);
      const rows = phase === 3 ? 7 : 5;
      const first = Math.atan2(dx, dz) + (k.step % 2 ? 0.21 : 0);
      for (let i = 0; i < rows; i++) {
        const yaw = first + (i - (rows - 1) / 2) * 0.42;
        for (let j = 0; j < ROW.n; j++) {
          const far = 2.4 + j * ROW.gap;
          k.discs.push({ x: u.x + Math.sin(yaw) * far, z: u.z + Math.cos(yaw) * far, r: ROW.wide * (0.62 + j * 0.055), t: T0.earth + j * ROW.each, harm: HARM.earth, by: 'earth' });
        }
        kit.act('king.stone', 'earth', u.x, u.z, { yaw });
      }
      k.step++;
    }
    face();
    if (t >= T0.earth + (casts - 1) * gap + 0.6) rest(1.1);
  } else if (k.move === 'light') {
    if (k.step === 0) {
      k.step = 1;
      cast(T0.light, 4);
      // (From a third of a turn off, round to you and on past.)
      k.sweep = { yaw: Math.atan2(dx, dz) - k.side * 1.7, rate: k.side * (phase === 3 ? 2.6 : 2.1), t: 0, again: 0, arms: phase === 3 ? 2 : 1, from: T0.light };
      kit.act('king.sweep', 'light', u.x, u.z, { targets: [u] });
    }
    if (k.sweep) u.yaw = k.sweep.yaw;
    if (!k.sweep) rest(1);
  } else if (k.move === 'wind') {
    if (k.step === 0) {
      k.step = 1;
      cast(T0.wind, 3);
      k.pull = { t: 0 };
      kit.act('king.pull', 'wind', u.x, u.z, { targets: [u] });
    }
    if (t >= T0.wind + 0.3) rest(1);
  } else if (k.move === 'shadow') {
    if (k.step === 0) {
      k.step = 1;
      // All round you, and he's one of them.
      const a0 = sim.random() * Math.PI * 2;
      const real = Math.floor(sim.random() * 4);
      kit.act('king.split', 'shadow', u.x, u.z);
      sim.lock = null;
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i / 4) * Math.PI * 2;
        // (Never out past the edge of the ring.)
        let x = p.x + Math.sin(a) * 8;
        let z = p.z + Math.cos(a) * 8;
        const over = Math.hypot(x - k.x, z - k.z) / (k.r - 0.5);
        if (over > 1) {
          x = k.x + (x - k.x) / over;
          z = k.z + (z - k.z) / over;
        }
        if (i === real) kit.put(u, x, z);
        else k.shades.push(kit.king('shade', x, z));
      }
      for (const s of [u, ...k.shades]) {
        s.yaw = Math.atan2(p.x - s.x, p.z - s.z);
        kit.act('king.split', 'shadow', s.x, s.z);
        Object.assign(s, { state: 'windup', timer: 1.2, swing: 3 });
        s.blows++;
      }
      kit.act('king.crown', 'light', u.x, u.z, { targets: [u] });
      k.shadeHp = u.hp;
    }
    face();
    for (const s of k.shades) {
      s.rook!.mark = { x: p.x, z: p.z };
      if (s.hp > s.maxHp * 0.98) continue;
      // (Hit the wrong one, and it goes off.)
      disc('king.pop', 'shadow', s.x, s.z, 3.4, T0.pop, HARM.shadow);
      kit.remove(s);
      k.shades = k.shades.filter((q) => q !== s);
    }
    const caught = u.hp < k.shadeHp - u.maxHp * 0.002;
    if (caught || t > SHADE_LIFE) {
      if (caught) {
        k.spent = 2.2;
        kit.feed('That was the real one!');
      } else for (const s of [u, ...k.shades]) disc('king.pop', 'shadow', p.x + (s.x - p.x) * 0.28, p.z + (s.z - p.z) * 0.28, 2.7, T0.shade, HARM.shadow);
      for (const s of k.shades) {
        kit.act('king.split', 'shadow', s.x, s.z);
        kit.remove(s);
      }
      k.shades = [];
      kit.lock(u);
      rest(1.1);
    }
  } else if (k.move === 'arcane') {
    if (k.step === 0) {
      k.step = 1;
      cast(0.8, 4);
      k.tether = { t: 0, hp: u.hp };
      kit.act('king.tithe', 'arcane', u.x, u.z, { targets: [u] });
    }
    face();
    if (!k.tether) rest(0.8);
  } else if (k.move === 'sword') {
    // At you, till he's near enough (or it's been long enough); and then once, or twice, or three times.
    if (k.step === 0) {
      face(12);
      u.moving = true;
      kit.walk(u, (dx / d) * Math.min(d, 11 * dt), (dz / d) * Math.min(d, 11 * dt));
      if (d > 4.6 && t < 1.1) return;
      k.step = 1;
      k.moveT = SLASH.gap;
      return;
    }
    // (After you between one swing and the next; and if you've got right away, down a line at you.)
    if (!k.slash && k.step > 1 && k.step <= phase) {
      if (d > SLASH.far + 2.5) return begin('lunge', true);
      if (d > 4.2) {
        face(12);
        u.moving = true;
        kit.walk(u, (dx / d) * 9 * dt, (dz / d) * 9 * dt);
      }
    }
    if (!k.slash && k.step <= phase && t >= SLASH.gap) {
      const yaw = Math.atan2(dx, dz);
      u.yaw = yaw;
      k.slash = { yaw, t: 0 };
      cast(SLASH.tell, k.step === 3 ? 2 : k.step - 1);
      kit.act('king.slash', 'arcane', u.x, u.z, { yaw, pow: k.step % 2 ? 1 : -1 });
      k.step++;
      k.moveT = -SLASH.tell;
    }
    if (!k.slash && k.step > phase && t > 0.35) rest(1);
  } else if (k.move === 'lunge') {
    if (k.step === 0) {
      k.step = 1;
      // (At where you'll be, not where you are: but he can't turn once he's off.)
      const yaw = Math.atan2(dx + p.vx * 0.3, dz + p.vz * 0.3);
      u.yaw = yaw;
      k.dash = { yaw, far: Math.min(LUNGE.far, d + 3.5), gone: 0, hit: false };
      cast(LUNGE.tell + 0.08, 0);
      kit.act('king.lunge', 'arcane', u.x, u.z, { yaw, rad: k.dash.far, targets: [u] });
    }
    const s = k.dash;
    if (s) {
      u.yaw = s.yaw;
      if (t < LUNGE.tell) return;
      const go = Math.min(s.far - s.gone, (s.far / LUNGE.time) * dt);
      const [sx, sz] = [Math.sin(s.yaw), Math.cos(s.yaw)];
      if (!s.hit && over < 2.3) {
        const ahead = dx * sx + dz * sz;
        if (ahead > -0.8 && ahead < go + 1.6 && Math.abs(dx * sz - dz * sx) < LUNGE.wide) {
          s.hit = true;
          k.told.lunge = (k.told.lunge ?? 0) + 1;
          k.caught = true;
          kit.hurt(HARM.lunge * HEAVY, u);
        }
      }
      // (Not out through the edge of it.)
      if (Math.hypot(u.x + sx * go - k.x, u.z + sz * go - k.z) < k.r - 0.8) kit.walk(u, sx * go, sz * go);
      s.gone += go;
      if (s.gone < s.far - 0.01) return;
      k.dash = null;
      k.moveT = 0;
      return;
    }
    face(9);
    if (t < 0.28) return;
    // (And round with it, if you're still there.)
    if (phase > 1 && d < SLASH.far) return void Object.assign(k, { move: 'sword', step: phase, moveT: SLASH.gap - 0.12 });
    rest(0.8);
  } else if (k.move === 'guard') {
    if (k.step === 0) {
      k.step = 1;
      u.brace = GUARD;
      kit.act('king.guard', 'arcane', u.x, u.z, { targets: [u] });
    }
    // (Slow to turn, behind it: there's a way round.)
    face(1.6);
    if (t < GUARD && !(k.parried && t > 0.55) && !(d < 4 && k.front && t > 0.7)) return;
    u.brace = 0;
    if (k.parried || k.front) begin(d < 5 ? 'sword' : 'lunge');
    else rest(0.9);
  } else if (k.move === 'crowns') {
    if (k.step === 0) {
      k.step = 1;
      // (Back off from you first, across the ring, to where you can see all of it.)
      const a = d > 1 ? Math.atan2(u.x - p.x, u.z - p.z) : u.yaw + Math.PI;
      const way = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4].map((q) => ({ x: p.x + Math.sin(a + q) * 11, z: p.z + Math.cos(a + q) * 11 })).find((q) => Math.hypot(q.x - k.x, q.z - k.z) < k.r - 2) ?? k.mid;
      kit.act('king.flit', 'arcane', u.x, u.z);
      kit.put(u, way.x, way.z);
      u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
      cast(0.9, 3);
      kit.act('king.crowns', 'light', u.x, u.z, { targets: [u] });
    }
    face();
    // Up off the ground, and a sword for every one of them.
    if (k.step < 11) u.leap = NINE.high * easeOut(Math.min(1, t / 0.7));
    const n = k.step - 1;
    if (n < 9 && t >= NINE.up + n * NINE.gap) {
      k.step++;
      // (Where you are, where you're going, and one to either side of the way there.)
      const lead = n % 3 === 1 ? NINE.tell * 0.8 : n % 3 === 2 ? 0.35 : 0;
      const side = n % 3 === 2 ? (n % 2 ? 1 : -1) * 3 : 0;
      const v = Math.hypot(p.vx, p.vz) || 1;
      const at = { x: p.x + p.vx * lead + (p.vz / v) * side, z: p.z + p.vz * lead - (p.vx / v) * side };
      k.discs.push({ ...at, r: NINE.wide, t: NINE.tell, harm: HARM.blade, by: 'crowns' });
      kit.act('king.blade', 'light', at.x, at.z, { rad: NINE.wide, pow: n, targets: [u] });
    }
    // And him, on top of you.
    if (k.step === 10 && t >= NINE.land - NINE.warn) {
      k.step = 11;
      const out = Math.max(1, Math.hypot(p.x - k.x, p.z - k.z) / (k.r - 2.5));
      const at = { x: k.x + (p.x - k.x) / out, z: k.z + (p.z - k.z) / out };
      kit.act('king.flit', 'arcane', u.x, u.z);
      kit.put(u, at.x, at.z);
      u.leap = NINE.over;
      cast(NINE.warn, 0);
      k.discs.push({ x: u.x, z: u.z, r: NINE.blow, t: NINE.warn, harm: HARM.crown, by: 'crowns' });
      // (And out from there along the ground, twice over at the last.)
      for (let i = 0; i < (phase === 3 ? 2 : 1); i++) k.rings.push({ x: u.x, z: u.z, r: 1.5 - WAVE_SPEED * (NINE.warn + i * 0.7), hit: false, harm: HARM.wave });
      kit.act('king.landing', 'light', u.x, u.z, { rad: NINE.blow, pow: phase === 3 ? 2 : 1 });
    }
    if (k.step === 11 && t > NINE.land - 0.18) u.leap = NINE.over * Math.max(0, (NINE.land - t) / 0.18);
    if (t < NINE.land + 0.1) return;
    // (It takes it out of him: that's your chance.)
    u.leap = 0;
    k.spent = 2.6;
    k.crownsAt = k.done + 9;
    rest(0.8);
  } else if (k.move === 'blood') {
    if (k.step === 0) {
      k.step = 1;
      cast(0.9, 3);
      // (At the last there's more of it than there is of him: it comes up twice, and he takes the rarer.)
      k.lot = { type: rollBlood(sim.random, phase === 3 ? 2 : 1), t: 0, up: false };
      kit.act('blood.roll', 'fire', u.x, u.z, { targets: [u], color: RED });
      r.hintLeft = 0;
    }
    const lot = k.lot!;
    lot.t += dt;
    if (!k.sweep) face();
    if (k.step === 1 && t >= LOT) {
      k.step = 2;
      lot.up = true;
      hint(r, BLOOD[lot.type].told, 3.2);
      k.moveT = 0;
      cast(1, 4);
    }
    if (k.step >= 2 && bleed(k, lot.type, sim, kit)) {
      const rare = lot.type === 'AB−';
      k.lot = null;
      // (It takes it out of him, the rarest: that's your chance.)
      if (rare) k.spent = 3;
      rest(1.1);
    }
  }
}

/** What he does with it, whichever it is (`k.moveT`: since it came up). True once that's over. */
function bleed(k: King, type: Blood, sim: Sim, kit: KingKit): boolean {
  const p = sim.player;
  const u = k.who!;
  const t = k.moveT;
  const n = k.step - 2;
  const { harm } = BLOOD[type];
  const put = (x: number, z: number, wide: number, at: number) => void k.discs.push({ x, z, r: wide, t: at, harm });
  const act = (id: string, x = u.x, z = u.z, o: { yaw?: number; rad?: number } = {}) => kit.act(id, 'fire', x, z, { targets: [u], color: RED, ...o });
  if (type === 'O+') {
    const many = 5 + k.phase * 2;
    if (n < many && t >= n * 0.27) {
      const a = sim.random() * Math.PI * 2;
      const far = n % 3 === 2 ? 2.5 + sim.random() * 4 : 0;
      const lead = n % 3 === 1 ? 0.8 : 0;
      const [x, z] = [p.x + p.vx * lead + Math.sin(a) * far, p.z + p.vz * lead + Math.cos(a) * far];
      put(x, z, 2.2, BT.rain);
      act('blood.rain', x, z, { rad: 2.2 });
      k.step++;
    }
    return t > many * 0.27 + 0.8;
  }
  if (type === 'A+') {
    const many = k.phase === 1 ? 2 : 3;
    if (n < many && t >= n * 0.95) {
      k.rings.push({ x: u.x, z: u.z, r: 1.5 - VEIN_SPEED * BT.vein, hit: false, speed: VEIN_SPEED, harm });
      act('blood.vein', u.x, u.z, { rad: k.r * 1.3 });
      k.step++;
    }
    return t > (many - 1) * 0.95 + BT.vein + 0.5;
  }
  if (type === 'B+') {
    if (n < 2 && t >= n * 1.15) {
      const first = Math.atan2(p.x - u.x, p.z - u.z) + (n ? Math.PI / THORN.rows : 0);
      for (let i = 0; i < THORN.rows; i++) {
        const yaw = first + (i / THORN.rows) * Math.PI * 2;
        for (let j = 0; j < THORN.n; j++) put(u.x + Math.sin(yaw) * (2.6 + j * THORN.gap), u.z + Math.cos(yaw) * (2.6 + j * THORN.gap), THORN.wide * (0.75 + j * 0.05), BT.thorn + j * THORN.each);
        act('blood.thorn', u.x, u.z, { yaw });
      }
      k.step++;
    }
    return t > 1.15 + BT.thorn + 0.7;
  }
  const once = n === 0;
  if (once) k.step++;
  if (type === 'O−') {
    if (once) {
      k.mend = { t: 0, hp: u.hp };
      act('blood.given');
    }
    return !k.mend;
  }
  if (type === 'A−') {
    if (once) {
      k.sweep = { yaw: Math.atan2(p.x - u.x, p.z - u.z) - k.side * 1.5, rate: k.side * 2.5, t: 0, again: 0, arms: 2, from: BT.sweep, blood: true };
      act('blood.sweep');
    }
    if (k.sweep) u.yaw = k.sweep.yaw;
    return !k.sweep;
  }
  if (type === 'AB+') {
    if (once) {
      k.tether = { t: 0, hp: u.hp, blood: true };
      act('blood.thirst');
    }
    return !k.tether;
  }
  if (type === 'B−') {
    if (once) {
      k.pull = { t: 0, blood: true };
      act('blood.tide');
    }
    return t > BT.tide + 0.4;
  }
  if (once) {
    // (Somewhere you've got to run to; and never out past the edge.)
    const a = Math.atan2(k.x - p.x, k.z - p.z) + (sim.random() - 0.5) * 1.6;
    const far = Math.min(12, k.r * 0.9);
    let x = p.x + Math.sin(a) * far;
    let z = p.z + Math.cos(a) * far;
    const over = Math.hypot(x - k.x, z - k.z) / (k.r * 0.8);
    if (over > 1) {
      x = k.x + (x - k.x) / over;
      z = k.z + (z - k.z) / over;
    }
    k.last = { x, z, t: 0 };
    act('blood.last', x, z);
  }
  return !k.last;
}
/** How many of the nine are still lit, on his sword: they've all gone out by the time his face has. */
export function namesLeft(k: King): number {
  const u = k.who;
  if (!u || k.phase === 3 || k.stage === 'face') return 0;
  return Math.max(1, Math.min(9, Math.ceil((9 * (u.hp / u.maxHp - FLOOR[2])) / (1 - FLOOR[2]))));
}

/** The two of you go to either end of it. */
function clash(k: King, r: Rival, sim: Sim, kit: KingKit, lines: Rival['queue']): { x: number; z: number } {
  const p = sim.player;
  const u = k.who!;
  // (In the square, along the front of the fountain and not through it.)
  const a = k.path === 'overthrow' ? (u.x >= p.x ? Math.PI / 2 : -Math.PI / 2) : Math.hypot(u.x - p.x, u.z - p.z) > 1 ? Math.atan2(u.x - p.x, u.z - p.z) : 0;
  const end = (n: number, q: { x: number; z: number }) => ({ x: k.mid.x + Math.sin(a) * APART * n, z: k.mid.z + Math.cos(a) * APART * n, x0: q.x, z0: q.z });
  // (Seen from the side the fountain isn't on; and whoever's with you is on the other, out of the way of it.)
  const side = k.path === 'overthrow' && k.mid.z * Math.sin(a) - k.mid.x * Math.cos(a) < 0 ? -1 : 1;
  k.clash = { k: 0.5, t: 0, you: end(-1, p), them: end(1, u), won: null, side };
  u.rook!.clash = k.clash;
  u.rook!.pour = { c: k.clash, foe: true };
  u.rook!.role = 'still';
  k.tapped = false;
  sim.lock = null;
  const { you } = k.clash;
  const by = (off: number, back: number) => [you.x + Math.cos(a) * off * side - Math.sin(a) * back, you.z - Math.sin(a) * off * side - Math.cos(a) * back] as const;
  kit.put(k.rook!, ...by(2.1, 0.6));
  if (k.path === 'uphold') {
    const [x, z] = by(4.6, -1.2);
    if (k.arbiter) kit.put(k.arbiter, x, z);
    else {
      k.arbiter = kit.arbiter(x, z);
      kit.act('arbiter.flit', 'light', x, z);
    }
  }
  const self = k.mind?.self;
  if (self) {
    kit.put(self, ...by(6, 0.5));
    self.rook!.home = { x: self.x, z: self.z };
  }
  for (const w of [k.rook, k.arbiter, self]) if (w) w.rook!.pour = { c: k.clash };
  kit.act('sunder.clash', 'arcane', k.mid.x, k.mid.z, { targets: [u] });
  kit.act('king.help', 'storm', k.mid.x, k.mid.z, { targets: [u, k.rook!, ...(k.arbiter ? [k.arbiter] : []), ...(k.mind?.self ? [k.mind.self] : [])], pow: k.path === 'overthrow' ? 1 : 0 });
  say(r, lines);
  to(k, 'clash');
  return { x: you.x + Math.sin(a + 0.75) * 12, z: you.z + Math.cos(a + 0.75) * 12 };
}

function push(k: King, r: Rival, sim: Sim, dt: number, kit: KingKit): { x: number; z: number } | null {
  const p = sim.player;
  const u = k.who!;
  const c = k.clash!;
  const said = LORNE[k.path];
  // (Lost: a breath, and at it again. Nobody goes anywhere.)
  if (c.won === false) {
    if (k.t < 2.4 || p.down > 0 || p.travel) return null;
    k.clash = null;
    return clash(k, r, sim, kit, []);
  }
  c.t += dt;
  const q = easeOut(Math.min(1, c.t / 0.5));
  p.x = lerp(c.you.x0, c.you.x, q);
  p.z = lerp(c.you.z0, c.you.z, q);
  kit.put(u, lerp(c.them.x0, c.them.x, q), lerp(c.them.z0, c.them.z, q));
  p.yaw = Math.atan2(u.x - p.x, u.z - p.z);
  p.vx = p.vz = 0;
  p.safe = p.bound = p.casting = 0.25;
  u.rook!.home = { x: u.x, z: u.z };
  for (const w of [u, k.rook, k.arbiter, k.mind?.self]) {
    if (!w) continue;
    if (w !== u) w.rook!.mark = { x: u.x, z: u.z };
    w.yaw = w === u ? Math.atan2(p.x - u.x, p.z - u.z) : Math.atan2(u.x - w.x, u.z - w.z);
    Object.assign(w, { state: 'windup', timer: 0.3, swing: w === k.rook ? 0 : 4 }); // (kept at it: how they stand is in `pour`)
  }
  c.press = Math.max(0, (c.press ?? 0) - dt * 4.5);
  hint(r, 'Everybody’s behind you!', 0.4);
  if (c.t < LEAD) {
    k.tapped = false;
    return null;
  }
  k.tapAt -= dt;
  if (k.tapped && k.tapAt <= 0) {
    k.tapAt = 0.07;
    c.k += TAP * (1 + 0.3 * k.tries);
    c.press = 1;
  }
  k.tapped = false;
  c.k -= dt * (PUSH + 0.08 * Math.sin(c.t * 2.1)) * (k.tries ? 0.8 : 1);
  if (c.k > 0 && c.k < 1) return null;
  c.won = c.k >= 1;
  u.rook!.clash = null;
  for (const w of [u, k.rook, k.arbiter, k.mind?.self]) if (w) w.rook!.pour = null;
  r.hintLeft = 0;
  if (!c.won) {
    k.tries++;
    k.t = 0;
    kit.act('sunder.blast', 'arcane', p.x, p.z);
    p.safe = p.bound = p.casting = 0;
    // (It hurts; it can't be what finishes you.)
    kit.hurt(Math.min(LOST, Math.max(0, p.hp / (sim.worn?.maxHp ?? 100) - 0.08)), u);
    say(r, said.lost);
    return null;
  }
  k.clash = null;
  kit.act('sunder.blast', 'arcane', u.x, u.z);
  u.hp = u.maxHp * DONE;
  u.team = 0;
  Object.assign(u, { state: 'move', timer: 0, down: 0 });
  for (const w of [k.rook, k.arbiter]) if (w) Object.assign(w, { state: 'move', timer: 0 });
  r.outcome = 'beaten';
  if (k.mind && !k.again) {
    say(r, said.won);
    to(k, 'wake');
    return null;
  }
  // (All of it's said at arm's length: he's thrown down in front of you, and Perrin's at your shoulder.)
  const a = Math.atan2(u.x - p.x, u.z - p.z);
  kit.put(u, p.x + Math.sin(a) * 6.5, p.z + Math.cos(a) * 6.5);
  kit.put(k.rook!, p.x + Math.sin(a) * 3.2 - Math.cos(a) * 2.4, p.z + Math.cos(a) * 3.2 + Math.sin(a) * 2.4);
  k.rook!.rook!.mark = { x: p.x, z: p.z };
  if (k.arbiter) kit.put(k.arbiter, p.x + Math.sin(a) * 1.5 + Math.cos(a) * 4, p.z + Math.cos(a) * 1.5 - Math.sin(a) * 4);
  say(r, k.again ? said.won : [...said.won, ...told(said.kneel, k)]);
  to(k, 'kneel');
  return beside(p, u);
}

/** The line over the fight. */
export function kingLabel(k: King): string {
  if (k.stage === 'hello') return k.path === 'uphold' ? 'The empty tomb' : 'The square, at nightfall';
  if (k.stage === 'mind') return mindLabel(k.mind!);
  if (k.stage === 'clash' || k.stage === 'seal') return 'All of you, and him';
  if (k.stage === 'wake' || k.stage === 'rest' || k.stage === 'kneel' || k.stage === 'choose' || k.stage === 'after' || k.stage === 'done') return 'It’s over';
  const left = namesLeft(k);
  if (!left) return k.mind ? 'Nobody at all' : 'Only Emeric';
  return `King ${NAMES[left - 1]}, the ${NTH[left - 1]}`;
}

// ---------------------------------------------------------------------------------------------------------------------
// What it looks like: whichever school it is, in its own colour; and warm on the ground first, so it's never taken for yours.

const WARN = '#ff7a4a';
const OPENED = '#ffe27a';
export const CROWN = '#ffd98a';
const who = () => st.c.victims[0]?.u;
const king = () => st.sim.battle?.king;
/** A burst up out of the ground, in the act's own colour. */
function erupt(x: number, z: number, size: number, tall: number) {
  floor('burst', x, z, size * 2.1, 0.42, { grow: 1.25 });
  card({ tile: 'column', x, y: ground(x, z), z, size, tall, life: 0.45, face: 'stand', hot: 0.9 });
  sparks(x, ground(x, z) + 0.4, z, 8, 9, { life: 0.6, size: 0.32, color: '#ffffff', fadeTo: st.c.color, gravity: 11, drag: 1.2 });
}

defineAct('king.wall', T0.fire + 6, () => {
  const { ax: cx, az: cz, yaw, pow: gap, rad: R } = st.c as { ax: number; az: number; yaw: number; pow: number; rad: number };
  const s = -R + Math.max(0, st.t - T0.fire) * WALL_SPEED;
  if (s > R) return;
  const half = Math.sqrt(Math.max(0, R * R - s * s));
  const at = (off: number, along = s) => [cx + Math.sin(yaw) * along + Math.cos(yaw) * off, cz + Math.cos(yaw) * along - Math.sin(yaw) * off] as const;
  if (on(0)) sound('charge', ...at(0), 70, 0.8);
  // Where the gap runs, all the way across: two lines on the ground with nothing between them.
  const lit = Math.min(1, st.t * 3) * Math.min(1, Math.max(0, (R - s) / (R * 0.4)));
  for (const e of [-1, 1]) {
    const o = gap + e * GAP;
    if (Math.abs(o) >= R) continue;
    const far = Math.sqrt(R * R - o * o);
    const [x0, z0] = at(o, Math.max(s, -far));
    const [x1, z1] = at(o, far);
    if (far > s) propTo(e < 0 ? 0 : 1, 'beam', x0, ground(x0, z0) + 0.16, z0, x1, ground(x1, z1) + 0.16, z1, 0.12, 0.75 * lit, '#fff1a8').m = 2;
  }
  if (on(T0.fire)) sound('cast_fire', ...at(0), 90, 1);
  // The wall itself, either side of it.
  const up = seg(T0.fire * 0.5, T0.fire);
  [[-half, gap - GAP], [gap + GAP, half]].forEach(([a, b], i) => {
    if (b - a < 0.4) return;
    const [x0, z0] = at(a);
    const [x1, z1] = at(b);
    propTo(2 + i, 'beam', x0, ground(x0, z0) + 0.5, z0, x1, ground(x1, z1) + 0.5, z1, 0.25 + 0.5 * up, 0.4 + 0.6 * up, st.t < T0.fire ? WARN : '#ff9a3d').m = 2;
  });
  if (up < 0.4) return;
  beats(T0.fire * 0.6, T0.fire + (2 * R) / WALL_SPEED, 13, (n) => {
    for (let i = -9; i <= 9; i++) {
      const o = (i + (n % 2) * 0.5) * 2.7;
      if (Math.abs(o) > half || Math.abs(o - gap) < GAP + 0.7) continue;
      const [x, z] = at(o);
      card({ book: 'fire', loop: 26, phase: rnd(i + 20, n) * 32, x, y: ground(x, z) - 0.3, z, size: 3.4 + rnd(i + 20, n), tall: 1.7, life: 0.45, face: 'stand', hot: 0.6, color: '#ff9a4a' });
      if ((i + n) % 5 === 0) sparks(x, ground(x, z) + 1.4, z, 2, 4, { life: 0.7, size: 0.26, color: '#fff1a8', fadeTo: '#ff5a1a', gravity: -3, drag: 1.4 });
    }
    if (n % 4 === 0) light(...lift(at(gap + (n % 8 ? 9 : -9))), 9, 20, 0.25, '#ff9a4a');
  });
});
const lift = ([x, z]: readonly [number, number]) => [x, ground(x, z) + 2, z] as const;

defineAct('king.frost', T0.frost + 4, () => {
  const { ax: x, ay: y, az: z, rad: R } = st.c as { ax: number; ay: number; az: number; rad: number };
  const T = T0.frost;
  if (on(0)) sound('charge', x, z, 60, 0.7);
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, 4.5 * easeOut(seg(0, 0.3)), 0.4 + 0.6 * k, WARN);
    prop(1, 'circle', x, y + 0.13, z, lerp(9, 1.5, k), 0.7 * k);
    return;
  }
  const r = 1.5 + (st.t - T) * WAVE_SPEED;
  if (r < R) {
    const fade = 1 - (r / R) ** 3;
    prop(0, 'circle', x, y + 0.25, z, r, fade, WARN);
    prop(1, 'circle', x, y + 0.5, z, r * 0.97, 0.9 * fade);
    beats(T, T + (R - 1.5) / WAVE_SPEED, 18, (i) => {
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2 + i * 0.7;
        const px = x + Math.sin(a) * r;
        const pz = z + Math.cos(a) * r;
        card({ tile: 'column', x: px, y: ground(px, pz) - 0.1, z: pz, size: 1.8, tall: 1.4, life: 0.3, face: 'stand', hot: 0.7 });
      }
    });
  }
  if (!on(T)) return;
  floor('burst', x, z, 9, 0.5, { grow: 1.3 });
  sparks(x, y + 0.5, z, 24, 12, { life: 0.8, size: 0.4, color: '#ffffff', fadeTo: st.c.color, gravity: 13, drag: 1 }, true);
  light(x, y + 2, z, 11, 26, 0.3);
  shake(0.5 * felt(x, z));
  sound('explosion', x, z, 80, 0.7);
  sound('cast_ice', x, z, 90, 1);
});

defineAct('king.stone', T0.earth + ROW.n * ROW.each + 0.7, () => {
  const { ax: x, az: z, yaw } = st.c as { ax: number; az: number; yaw: number };
  if (on(0)) sound('rumble', x, z, 60, 0.6);
  for (let j = 0; j < ROW.n; j++) {
    const far = 2.4 + j * ROW.gap;
    const px = x + Math.sin(yaw) * far;
    const pz = z + Math.cos(yaw) * far;
    const T = T0.earth + j * ROW.each;
    const wide = ROW.wide * (0.62 + j * 0.055);
    if (st.t < T) {
      const k = seg(0, T);
      prop(j, 'circle', px, ground(px, pz) + 0.1, pz, wide, Math.min(1, Math.max(0, st.t * 6 - j * 0.35)) * (0.4 + 0.6 * k), WARN);
    } else if (st.t < T + 0.5) {
      const k = Math.min(1, (st.t - T) / 0.09) * (1 - seg(T + 0.25, T + 0.5));
      const a = yaw + rnd(j, 3) * 2;
      propTo(j, 'crag', px, ground(px, pz) - 0.2, pz, px + Math.sin(a), 0, pz + Math.cos(a), wide * 0.55, 1, '#a87846').h = (2 + 0.22 * j) * k;
    }
    if (!on(T)) continue;
    erupt(px, pz, wide * 1.3, 4.6);
    card({ tile: 'smoke', x: px, y: ground(px, pz) + 1, z: pz, size: wide * 2, grow: 1.7, life: 0.7, color: '#b59a72', smoke: true });
    if (j % 2 === 0) {
      scorch(px, pz, 1.1);
      sound('hit_spell', px, pz, 50, 0.6);
      shake(0.22 * felt(px, pz));
    }
  }
});

/** The sword, drawn back and brought round: where it'll go is on the ground before it does. */
defineAct('king.slash', SLASH.tell + 0.5, () => {
  const { ax: x, ay: y, az: z, yaw, pow: way } = st.c as { ax: number; ay: number; az: number; yaw: number; pow: number };
  const T = SLASH.tell;
  const { far, wide } = SLASH;
  const at = (a: number, r = far) => [x + Math.sin(yaw + a) * r, z + Math.cos(yaw + a) * r] as const;
  if (st.t < T) {
    const a = Math.min(1, st.t * 5);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = at(lerp(-wide, wide, i / n));
      const [x1, z1] = at(lerp(-wide, wide, (i + 1) / n));
      propTo(i, 'beam', x0, ground(x0, z0) + 0.15, z0, x1, ground(x1, z1) + 0.15, z1, 0.12, a, WARN).m = 2;
    }
    for (const e of [-1, 1]) {
      const [x1, z1] = at(e * wide);
      propTo(e < 0 ? n : n + 1, 'beam', x, y + 0.15, z, x1, ground(x1, z1) + 0.15, z1, 0.12, a, WARN).m = 2;
    }
    // (And it fills, from one side to the other: that's how long there is.)
    const [xf, zf] = at(way * lerp(-wide, wide, seg(0, T)));
    propTo(n + 2, 'beam', x, y + 0.2, z, xf, ground(xf, zf) + 0.2, zf, 0.3, 0.8 * a, CROWN).m = 2;
    return;
  }
  const k = seg(T, T + 0.16);
  const fade = 1 - seg(T + 0.16, T + 0.45);
  const [hx, hz] = at(way * lerp(-wide, wide, k), far * 0.82);
  const s = propTo(0, 'ribbon', x, y + 1.3, z, hx, y + 1.3, hz, 2.6, fade, CROWN);
  Object.assign(s, { h: way * 2 * wide * k, nx: 0, ny: 1, nz: 0 });
  if (!on(T)) return;
  sound('swing_heavy', x, z, 70, 1);
  sound('clang_big', x, z, 60, 0.4);
  for (let i = 0; i < 7; i++) {
    const [px, pz] = at(lerp(-wide, wide, i / 6), far * 0.85);
    sparks(px, ground(px, pz) + 0.7, pz, 5, 7, { life: 0.45, size: 0.3, color: '#ffffff', fadeTo: CROWN, gravity: 10, drag: 1.2 });
  }
  light(x + Math.sin(yaw) * 4, y + 2, z + Math.cos(yaw) * 4, 9, 18, 0.2, CROWN);
  shake(0.35 * felt(x, z));
});

defineAct('king.sweep', T0.light + BEAM_LIFE + 0.3, () => {
  const u = who();
  const s = king()?.sweep;
  if (!u || !s) return;
  const y = ground(u.x, u.z);
  if (on(0)) sound('charge', u.x, u.z, 80, 0.9);
  const live = s.t > T0.light;
  for (let i = 0; i < s.arms; i++) {
    const a = s.yaw + i * Math.PI;
    const [x0, z0] = [u.x + Math.sin(a) * 0.9, u.z + Math.cos(a) * 0.9];
    const [x1, z1] = [u.x + Math.sin(a) * BEAM_FAR, u.z + Math.cos(a) * BEAM_FAR];
    const y1 = ground(x1, z1);
    if (!live) {
      propTo(i * 3, 'beam', x0, y + 0.3, z0, x1, y1 + 0.3, z1, 0.1 + 0.12 * seg(0, T0.light), 0.8, WARN).m = 2;
      // (Which way it's going to go.)
      const b = a + Math.sign(s.rate) * 0.5 * ((st.t * 2) % 1);
      propTo(i * 3 + 1, 'beam', u.x + Math.sin(b) * 3, y + 0.25, u.z + Math.cos(b) * 3, u.x + Math.sin(b) * 13, y + 0.25, u.z + Math.cos(b) * 13, 0.08, 0.45, WARN).m = 2;
      continue;
    }
    const beat = 1 + 0.1 * Math.sin(st.t * 40);
    propTo(i * 3, 'beam', x0, y + 0.55, z0, x1, y1 + 0.55, z1, 0.62 * beat, 1, CROWN).m = 2;
    propTo(i * 3 + 1, 'beam', x0, y + 0.55, z0, x1, y1 + 0.55, z1, 0.28, 1, '#ffffff').m = 2;
    beats(T0.light, T0.light + BEAM_LIFE, 40, (n) => {
      const far = 3 + rnd(n, i) * 20;
      const px = u.x + Math.sin(a) * far;
      const pz = u.z + Math.cos(a) * far;
      sparks(px, ground(px, pz) + 0.5, pz, 3, 6, { life: 0.4, size: 0.26, color: '#ffffff', fadeTo: CROWN, gravity: 6, drag: 1.5 });
      floor('light', px, pz, 2.6, 0.35, { color: CROWN });
    });
  }
  if (!on(T0.light)) return;
  light(u.x, y + 2, u.z, 12, 30, 0.4, CROWN);
  shake(0.4 * felt(u.x, u.z));
  sound('cast_light', u.x, u.z, 100, 1);
});

defineAct('king.pull', T0.wind + 0.8, () => {
  const u = who();
  if (!u) return;
  const { x, z } = u;
  const y = ground(x, z);
  const T = T0.wind;
  if (on(0)) sound('cast_wind', x, z, 90, 1);
  if (st.t < T) {
    if (!king()?.pull) return;
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, BURST_WIDE, 0.4 + 0.6 * k, WARN);
    prop(1, 'circle', x, y + 0.14, z, lerp(BURST_WIDE * 2.2, 1, (st.t * 1.6) % 1), 0.5);
    prop(2, 'dome', x, y, z, 1 + 1.6 * k, 0.4 + 0.3 * k);
    beats(0, T, 30, (i) => {
      const a = i * 2.4;
      const far = 9 + rnd(i) * 8;
      const b = a + 0.5;
      streak(x + Math.sin(a) * far, y + 0.7 + rnd(i, 2) * 2, z + Math.cos(a) * far, x + Math.sin(b) * 2.4, y + 1.1, z + Math.cos(b) * 2.4, 0.14, 0.3, st.c.color);
    });
    return;
  }
  if (!on(T)) return;
  floor('burst', x, z, BURST_WIDE * 2.1, 0.5, { grow: 1.15 });
  ringOut(x, z, 2, BURST_WIDE * 2.6, 0.45);
  for (let i = 0; i < 9; i++) card({ tile: 'column', x: x + Math.sin(i * 0.7) * 4.5, y, z: z + Math.cos(i * 0.7) * 4.5, size: 2, tall: 5, life: 0.4, face: 'stand', hot: 0.8 });
  sparks(x, y + 1, z, 28, 14, { life: 0.7, size: 0.36, color: '#ffffff', fadeTo: st.c.color, gravity: 5, drag: 1 }, true);
  light(x, y + 2, z, 13, 30, 0.3);
  shake(0.8 * felt(x, z));
  sound('explosion', x, z, 90, 0.9);
});

/** Somebody made of shadow, coming or going. */
defineAct('king.split', 0.7, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (st.t < 0.4) prop(0, 'pillar', x, y, z, 0.9 * (1 - seg(0, 0.4)), 0.9 * (1 - seg(0, 0.4))).h = 6;
  if (!on(0)) return;
  ringOut(x, z, 0.5, 5, 0.35);
  for (let i = 0; i < 4; i++) card({ tile: 'smoke', x: x + Math.sin(i * 1.6) * 0.5, y: y + 0.6 + i * 0.4, z: z + Math.cos(i * 1.6) * 0.5, size: 1.9, grow: 1.6, life: 0.6, color: '#3a2358', smoke: true });
  sound('blink', x, z, 50, 0.7);
});
/** He isn't there; or he is. */
defineAct('king.flit', 0.5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sound('dodge', x, z, 40, 0.5);
  sparks(x, y + 1.3, z, 12, 5, { life: 0.4, size: 0.3, color: '#ffffff', fadeTo: CROWN, gravity: 0, drag: 3 });
  card({ tile: 'glint', x, y: y + 1.4, z, size: 2.4, life: 0.2, hot: 1, color: CROWN });
});
/** Straight at you: the line of it, on the ground, and then him down it. */
defineAct('king.lunge', LUNGE.tell + 0.6, () => {
  const { ax: x, az: z, yaw, rad } = st.c as { ax: number; az: number; yaw: number; rad: number };
  const u = who();
  const T = LUNGE.tell;
  const [sx, sz] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (d: number, s = 0) => [x + sx * d + sz * s, z + sz * d - sx * s] as const;
  if (st.t < T) {
    if (on(0)) sound('charge', x, z, 60, 0.6);
    const a = Math.min(1, st.t * 6);
    const n = 5;
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const [x0, z0] = at((rad * i) / n, side * LUNGE.wide);
      const [x1, z1] = at((rad * (i + 1)) / n, side * LUNGE.wide);
      propTo((side < 0 ? 0 : n) + i, 'beam', x0, ground(x0, z0) + 0.15, z0, x1, ground(x1, z1) + 0.15, z1, 0.12, a, WARN).m = 2;
    }
    const [xf, zf] = at(rad * seg(0, T));
    propTo(n * 2, 'beam', x, ground(x, z) + 0.18, z, xf, ground(xf, zf) + 0.18, zf, 0.45, 0.6 * a, CROWN).m = 2;
    return;
  }
  if (on(T)) {
    sound('dive', x, z, 80, 0.8);
    sound('swing_heavy', x, z, 80, 1);
    ringOut(x, z, 1, 6, 0.3, { color: CROWN });
    shake(0.3 * felt(x, z));
  }
  beats(T, T + LUNGE.time, 6, (i) => {
    streak(x, u.y + 1.3, z, u.x, u.y + 1.3, u.z, 0.4 - i * 0.04, 0.26, '#fff3d0');
    sparks(u.x, u.y + 0.4, u.z, 5, 5, { life: 0.4, size: 0.3, color: '#ffffff', fadeTo: CROWN, gravity: 8, drag: 1.4 });
  });
  if (on(T + LUNGE.time)) sound('clang_big', u.x, u.z, 60, 0.45);
});
/** The blade up between you, and a wall of light off it: whatever comes at the front of it's turned. */
defineAct('king.guard', GUARD + 0.1, () => {
  const u = who();
  const k = king();
  if (!u || !k || k.move !== 'guard') return;
  if (on(0)) sound('block', u.x, u.z, 50, 0.7);
  const a = Math.min(1, st.t * 7) * (0.7 + 0.2 * Math.sin(st.t * 14));
  const wide = 1.15;
  for (let i = 0; i < 6; i++) {
    const [a0, a1] = [lerp(-wide, wide, i / 6), lerp(-wide, wide, (i + 1) / 6)];
    for (const h of [0.5, 1.5, 2.5]) propTo(i + 6 * Math.floor(h), 'beam', u.x + Math.sin(u.yaw + a0) * 1.7, u.y + h, u.z + Math.cos(u.yaw + a0) * 1.7, u.x + Math.sin(u.yaw + a1) * 1.7, u.y + h, u.z + Math.cos(u.yaw + a1) * 1.7, h === 1.5 ? 0.2 : 0.1, a, CROWN).m = 2;
  }
  if (k.parried && on(0.3)) sparks(u.x + Math.sin(u.yaw) * 1.7, u.y + 1.5, u.z + Math.cos(u.yaw) * 1.7, 12, 7, { life: 0.4, size: 0.32, color: '#ffffff', fadeTo: CROWN, gravity: 8, drag: 1.2 });
});
/** The Nine Crowns: the nine of them, fanned out behind him like the points of one, till each is let go. */
const inNine = (n: number, u: Unit, out: number): [number, number, number] => {
  const a = (n - 4) * 0.36;
  const back = 0.7;
  return [u.x - Math.sin(u.yaw) * back + Math.cos(u.yaw) * Math.sin(a) * out, u.y + 1.5 + Math.cos(a) * out, u.z - Math.cos(u.yaw) * back - Math.sin(u.yaw) * Math.sin(a) * out];
};
defineAct('king.crowns', NINE.land + 0.2, () => {
  const u = who();
  const k = king();
  if (!u || !k || k.move !== 'crowns') return;
  if (on(0)) {
    sound('holy', u.x, u.z, 160, 0.9);
    sound('rumble', u.x, u.z, 160, 0.8);
    ringOut(u.x, u.z, 1, 16, 0.6, { color: CROWN });
  }
  dusk(0.34 * Math.min(1, st.t * 3) * (1 - seg(NINE.land - 0.2, NINE.land + 0.2)), '#1a1440');
  if (on(0.5)) sound('finisher', u.x, u.z, 160, 0.7);
  for (let i = 0; i < 9; i++) {
    if (st.t > NINE.up + i * NINE.gap) continue;
    const go = easeOut(seg(0.12 + i * 0.05, 0.5 + i * 0.05));
    const [x0, y0, z0] = inNine(i, u, 1.5 * go);
    const [x1, y1, z1] = inNine(i, u, 1.5 * go + 3.4 * go + 0.05);
    Object.assign(propTo(i, 'crownblade', x0, y0, z0, x1, y1, z1, 1.7, go, i % 2 ? '#5a86ff' : CROWN), { m: 0.6, k: 1, h: u.yaw });
  }
  light(u.x, u.y + 2, u.z, 9, 30, 0.08, CROWN);
});
/** One of them, down where you were. */
defineAct('king.blade', NINE.tell + 1, () => {
  const { ax: x, ay: y, az: z, rad, pow } = st.c as { ax: number; ay: number; az: number; rad: number; pow: number };
  const u = who();
  const T = NINE.tell;
  const k = seg(0, T);
  if (on(0)) sound('swing', u.x, u.z, 90, 0.5);
  if (st.t < T) prop(0, 'circle', x, y + 0.1, z, rad, 0.4 + 0.6 * k, WARN);
  // (Out of its place, over, and point first at the ground.)
  const L = 3.4;
  const fade = 1 - seg(T + 0.35, T + 0.9);
  const from = inNine(pow, u, 3);
  const up = Math.sin(k * Math.PI) * 5 * (1 - k);
  const m = k * k;
  const tip = [lerp(from[0], x, m), lerp(from[1], y - 0.4, m) + up, lerp(from[2], z, m)];
  const lie = Math.min(1, k * 2.5);
  const out = [from[0] - u.x, from[1] - u.y - 1.5, from[2] - u.z].map((q) => q / 3);
  // (From pointing out from him to coming down.)
  const way = [lerp(out[0], (x - from[0]) * 0.03, lie), lerp(out[1], -1, lie), lerp(out[2], (z - from[2]) * 0.03, lie)];
  const l = Math.hypot(way[0], way[1], way[2]) || 1;
  Object.assign(propTo(1, 'crownblade', tip[0] - (way[0] / l) * L, tip[1] - (way[1] / l) * L, tip[2] - (way[2] / l) * L, tip[0], tip[1], tip[2], 1.7, fade, pow % 2 ? '#5a86ff' : CROWN), { m: 0.8, k: 1, h: u.yaw });
  if (!on(T)) return;
  floor('crackle', x, z, rad * 2, 0.8, { grow: 1.2, color: CROWN, body: 0.4 });
  ringOut(x, z, 1, rad * 2.6, 0.32, { color: CROWN });
  sparks(x, y + 0.5, z, 9, 8, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: CROWN, gravity: 11, drag: 1.2 });
  scorch(x, z, 1.4);
  shake(0.3 * felt(x, z));
  sound('clang_big', x, z, 80, 0.55);
  sound('hit_spell', x, z, 80, 0.7);
});
/** And him after them. */
defineAct('king.landing', NINE.warn + 2.6, () => {
  const { ax: x, ay: y, az: z, rad, pow } = st.c as { ax: number; ay: number; az: number; rad: number; pow: number };
  const T = NINE.warn;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, rad, 0.4 + 0.6 * k, WARN);
    prop(1, 'circle', x, y + 0.14, z, rad * k, 0.9, CROWN);
    if (on(T - 0.3)) sound('dive', x, z, 160, 1);
  }
  if (on(T)) {
    erupt(x, z, rad, 9);
    ringOut(x, z, 1, rad * 3, 0.45, { color: CROWN });
    scorch(x, z, 3.4);
    light(x, y + 3, z, 14, 34, 0.35, CROWN);
    shake(1.1 * felt(x, z));
    sound('slam', x, z, 170, 1);
    sound('explosion', x, z, 170, 0.8);
  }
  // (The wave of it, along the ground: jump.)
  for (let i = 0; i < pow; i++) {
    const r = 1.5 + WAVE_SPEED * (st.t - T - i * 0.7);
    if (r < 1.5 || r > 26) continue;
    prop(2 + i * 2, 'circle', x, y + 0.5, z, r * 0.97, 1 - seg(T + i * 0.7 + 1.2, T + i * 0.7 + 1.9), CROWN);
    prop(3 + i * 2, 'circle', x, y + 0.2, z, r, (1 - seg(T + i * 0.7 + 1.2, T + i * 0.7 + 1.9)), WARN);
  }
});
/** The one that's him. */
defineAct('king.crown', SHADE_LIFE + 0.2, () => {
  const u = who();
  const k = king();
  if (!u || !k || k.move !== 'shadow') return;
  const y = u.y + 2.75 + 0.1 * Math.sin(st.t * 4);
  prop(0, 'orb', u.x, y, u.z, 0.26, 1, CROWN);
  prop(1, 'circle', u.x, y, u.z, 0.75, 0.9, CROWN);
});
defineAct('king.pop', T0.shade + 0.6, () => {
  const { ax: x, ay: y, az: z, rad } = st.c as { ax: number; ay: number; az: number; rad: number };
  const T = rad > 3 ? T0.pop : T0.shade;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, rad, 0.45 + 0.55 * k, WARN);
    prop(1, 'void', x, y + 1.2, z, 0.3 + 0.7 * k, 1);
  }
  if (!on(T)) return;
  erupt(x, z, rad, 5.5);
  ringOut(x, z, 1, rad * 2.6, 0.35);
  light(x, y + 2, z, 8, 18, 0.24);
  shake(0.35 * felt(x, z));
  sound('explosion', x, z, 60, 0.7);
});

/** The thread between you, with your mana going up it. */
defineAct('king.tithe', THREAD_LIFE + 0.2, () => {
  const u = who();
  const s = king()?.tether;
  if (!u || !s) return;
  const p = st.p;
  if (on(0)) sound('shimmer', p.x, p.z, 60, 1);
  const k = Math.min(1, s.t / 0.7);
  const y = p.y + 1.2;
  const at = (q: number) => [lerp(p.x, u.x, q), lerp(y, u.y + 1.5, q) + Math.sin(q * Math.PI) * 0.5, lerp(p.z, u.z, q)] as const;
  for (let i = 0; i < 6; i++) {
    const [a, b, c] = at(i / 6);
    const [d, e, f] = at(((i + 1) / 6) * k);
    if ((i + 1) / 6 <= k + 0.17) propTo(i, 'beam', a, b, c, d, e, f, 0.09 + 0.03 * Math.sin(st.t * 14 + i), 0.9, st.c.color).m = 2;
  }
  for (let i = 0; i < 4; i++) {
    const q = (st.t * 0.9 + i / 4) % 1;
    if (q < k) prop(6 + i, 'orb', ...at(q), 0.2 + 0.1 * q, 1, '#8fd0ff');
  }
  // How far's far enough.
  prop(10, 'circle', u.x, ground(u.x, u.z) + 0.1, u.z, THREAD_FAR, 0.22, st.c.color);
});
/** He's open: a ring of gold on the ground round him, closing as his moment runs out, and the glint of it over his head. */
defineAct('king.wide', 3.2, () => {
  const u = who();
  const k = king();
  if (!u || !k || k.spent <= 0) return;
  if (on(0)) {
    sound('clang_big', u.x, u.z, 60, 0.7);
    sparks(u.x, u.y + 1.6, u.z, 18, 7, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: OPENED, gravity: 8, drag: 1.2 });
    card({ tile: 'glint', x: u.x, y: u.y + 2.6, z: u.z, size: 4, life: 0.35, hot: 1, color: OPENED });
  }
  const left = Math.min(1, k.spent / 1.9);
  prop(0, 'circle', u.x, u.y + 0.12, u.z, 1.2 + 2.6 * left, 0.95, OPENED);
  prop(1, 'circle', u.x, u.y + 0.15, u.z, 1.2, 0.6 + 0.3 * Math.sin(st.t * 16), '#ffffff');
});
defineAct('king.snap', 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sparks(x, y + 1.4, z, 20, 9, { life: 0.6, size: 0.32, color: '#ffffff', fadeTo: st.c.color, gravity: 8, drag: 1.2 });
  card({ tile: 'glint', x, y: y + 1.4, z, size: 5, life: 0.3, hot: 1 });
  sound('clang_big', x, z, 60, 0.8);
});

/** What marks him out from any distance: a light for each school, going round behind his head; out of his hands, by the end. */
defineAct('king.halo', 1e5, () => {
  const k = king();
  const u = k?.who;
  if (!k || !u || !(k.stage === 'hello' || kingFights(k)) || (u.leap ?? 0) > 0) return;
  // (Four of him: whichever it is, it isn't this that tells you.)
  if (k.move === 'shadow') return;
  const wide = k.phase === 1 ? 0.95 : k.phase === 2 ? 1.25 : 1.6;
  const spin = st.t * (k.phase === 3 ? 2.4 : 0.8);
  const [bx, bz] = [Math.sin(u.yaw), Math.cos(u.yaw)];
  ELEMENTS.forEach((e, i) => {
    const a = (i / 8) * Math.PI * 2 + spin;
    const r = wide * (k.phase === 3 ? 1 + 0.18 * Math.sin(st.t * 7 + i * 2) : 1);
    prop(i, 'orb', u.x - bx * 0.7 + bz * Math.sin(a) * r, u.y + 2.5 + Math.cos(a) * r, u.z - bz * 0.7 - bx * Math.sin(a) * r, k.phase === 1 ? 0.15 : 0.2, 1, ELEMENT_COLOR[e]);
  });
});
/** He's stopped being polite about it. */
defineAct('king.gather', 1, () => {
  const u = who();
  if (!u) return;
  ELEMENTS.forEach((e, i) => {
    const a = (i / 8) * Math.PI * 2 + st.t * 3;
    const r = 2.4 * (1 - seg(0.5, 1));
    prop(i, 'orb', u.x + Math.sin(a) * r, u.y + 1.6, u.z + Math.cos(a) * r, 0.24, seg(0, 0.2), ELEMENT_COLOR[e]);
  });
  if (on(0)) sound('cast_light', u.x, u.z, 80, 0.9);
  if (on(0.9)) ringOut(u.x, u.z, 1, 14, 0.5, { color: CROWN });
});
/** From each of the schools, wherever they are from here: what it's in the way of, it comes over. */
const FROM_HALLS = ELEMENTS.map((e) => {
  const h = HALLS.find((q) => q.school === e)!;
  const [x, z] = atHour(h.at, 30);
  return { color: ELEMENT_COLOR[e], x, z };
});
function streams(x: number, y: number, z: number, k: number, a: number, first: number, wide = 0.3) {
  const c = king();
  if (!c) return;
  FROM_HALLS.forEach((h, i) => {
    const hx = c.x + h.x * 0.9;
    const hz = c.z + h.z * 0.9;
    const q = Math.min(1, Math.max(0, k * 1.5 - i * 0.06));
    const hy = ground(hx, hz) + 9;
    propTo(first + i, 'beam', hx, hy, hz, lerp(hx, x, q), lerp(hy, y, q), lerp(hz, z, q), wide * (1 + 0.2 * Math.sin(st.t * 17 + i)), a, h.color).m = 2;
  });
}
defineAct('king.pour', POUR_TIME, () => {
  const u = who();
  if (!u) return;
  const { x, z } = u;
  const y = u.y;
  const out = 1 - seg(POUR_TIME - 0.5, POUR_TIME);
  dusk(0.5 * Math.min(1, st.t * 2) * out, '#1d1230');
  if (on(0)) {
    sound('charge', x, z, 160, 1);
    sound('rumble', x, z, 160, 0.8);
  }
  streams(x, y + 3.2, z, seg(0.1, 1.2), out, 0);
  const k = seg(0.9, 3);
  if (k > 0) prop(8, 'orb', x, y + 3.2, z, (0.4 + 1.5 * k) * out, 1, '#fff6e0');
  prop(9, 'circle', x, y + 0.12, z, 5 * easeOut(seg(0, 0.8)), out, CROWN);
  beats(1, 3, 12, (i) => {
    const h = FROM_HALLS[i % 8];
    sparks(x, y + 3.2, z, 5, 7, { life: 0.6, size: 0.32, color: '#ffffff', fadeTo: h.color, gravity: 2, drag: 2 });
    sound('shimmer', x, z, 90, 0.4 + 0.5 * k);
  });
  if (!on(POUR_TIME - 0.5)) return;
  ringOut(x, z, 2, 40, 0.8, { color: CROWN });
  light(x, y + 3, z, 16, 44, 0.5, CROWN);
  shake(0.8);
  sound('boom', x, z, 160, 1);
});
/** The crown comes apart, and the face, and there's a young man in an old robe. */
defineAct('king.face', POUR_TIME, () => {
  const u = king()?.who;
  if (!u) return;
  const { x, y, z } = u;
  const T = FACE_AT;
  if (st.t < T) {
    const k = seg(0, T);
    if (on(0)) sound('charge', x, z, 120, 1);
    prop(0, 'circle', x, y + 0.12, z, 4 * k, 1, CROWN);
    beats(0, T, 14, (i) => {
      const a = i * 2.4;
      card({ tile: 'glint', x: x + Math.sin(a) * 0.7, y: y + 0.6 + rnd(i) * 1.8, z: z + Math.cos(a) * 0.7, size: 1.5 + 2 * k, life: 0.25, hot: 1, color: CROWN });
      sparks(x, y + 1.5, z, 3, 5, { life: 0.8, size: 0.34, color: CROWN, fadeTo: '#c9962f', gravity: 6, drag: 1 });
      if (i % 3 === 0) sound('block', x, z, 60, 0.5 + 0.4 * k);
    });
    return;
  }
  const f = seg(T, T + 0.7);
  if (f < 1) {
    prop(0, 'dome', x, y, z, lerp(1, 9, easeOut(f)), 1 - f, '#ffffff');
    prop(1, 'pillar', x, y, z, 2.6 * (1 - f), 1 - f, '#fff6e0').h = 40;
  }
  if (!on(T)) return;
  card({ tile: 'glint', x, y: y + 1.3, z, size: 12, life: 0.4, hot: 1, color: '#ffffff' });
  ringOut(x, z, 2, 36, 0.8, { color: '#ffffff' });
  sparks(x, y + 1.6, z, 40, 11, { life: 1, size: 0.4, color: '#ffffff', fadeTo: CROWN, gravity: 9, drag: 1 }, true);
  light(x, y + 3, z, 18, 46, 0.5, '#fff6e0');
  shake(1);
  sound('explosion', x, z, 160, 1);
  sound('cast_light', x, z, 160, 1);
});
/** All of it, coming down on you. */
defineAct('king.seal', SEAL_AT + 0.1, () => {
  const k = king();
  const u = k?.who;
  if (!k || !u) return;
  const p = st.p;
  const y = ground(p.x, p.z);
  const q = seg(0, SEAL_AT);
  dusk(0.55 * Math.min(1, st.t * 2), '#1d1230');
  if (on(0)) {
    sound('charge', p.x, p.z, 160, 1);
    sound('rumble', p.x, p.z, 160, 1);
  }
  streams(u.x, u.y + 4, u.z, seg(0, 0.8), 1, 0);
  prop(8, 'orb', u.x, u.y + 4, u.z, 0.8 + 1.6 * q, 1, '#fff6e0');
  prop(9, 'circle', p.x, y + 0.12, p.z, 4.6 * easeOut(seg(0, 0.5)), 1, WARN);
  prop(10, 'circle', p.x, y + lerp(14, 4, q), p.z, 7, 0.9, CROWN);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    propTo(11 + i, 'chain', p.x + Math.sin(a) * 3, y + 0.1, p.z + Math.cos(a) * 3, p.x, p.y + 1.1, p.z, 0.24, seg(0, 0.3), CROWN).h = 0.12;
  }
  beats(0.4, SEAL_AT, 4, () => sound('drum', p.x, p.z, 60, 1));
});
defineAct('king.broke', 0.9, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const k = seg(0, 0.6);
  if (k < 1) prop(0, 'dome', x, y, z, lerp(1.5, 8, easeOut(k)), 1 - k, STORM);
  if (!on(0)) return;
  strike(x, y, z, 30, 0.8, 0.35, 2);
  ringOut(x, z, 1, 18, 0.5, { color: STORM });
  sparks(x, y + 1, z, 30, 13, { life: 0.7, size: 0.36, color: '#ffffff', fadeTo: CROWN, gravity: 10, drag: 1 }, true);
  shake(0.9);
  sound('clang_big', x, z, 90, 1);
  sound('thunder', x, z, 120, 1);
});
/** Perrin, and everyone else, behind you. */
defineAct('king.help', 40, () => {
  const c = king()?.clash;
  const [u, rook, arb, self] = st.c.victims.map((v) => v.u);
  if (!c || c.won !== null || !u || !rook) return;
  const p = st.p;
  const k = easeOut(seg(DRAWN + 0.1, LEAD + 0.3));
  if (k <= 0) return;
  const meet = Math.min(0.94, Math.max(0.06, c.k));
  // (Where yours and his meet: see `sunder.clash`.)
  const a0 = c.at ?? { x: p.x, y: p.y + 1.45, z: p.z };
  const b0 = u.rook!.pour?.at ?? { x: u.x, y: u.y + 1.45, z: u.z };
  const mx = lerp(a0.x, b0.x, meet);
  const mz = lerp(a0.z, b0.z, meet);
  const my = lerp(a0.y, b0.y, meet);
  const arm = (i: number, w: Unit, color: string) => {
    const a = Math.atan2(u.x - w.x, u.z - w.z);
    const q = w.rook?.pour?.at ?? { x: w.x + Math.sin(a) * 1.4, y: w.y + 1.4, z: w.z + Math.cos(a) * 1.4 };
    const [tx, ty, tz] = [lerp(q.x, mx, k), lerp(q.y, my, k), lerp(q.z, mz, k)];
    propTo(i, 'beam', q.x, q.y, q.z, tx, ty, tz, 0.28 + 0.05 * Math.sin(st.t * 23 + i), 1, color).m = 2;
    propTo(i + 1, 'beam', q.x, q.y, q.z, tx, ty, tz, 0.11, 1, '#ffffff').m = 2;
  };
  arm(0, rook, STORM);
  if (arb) arm(2, arb, '#ffd36a');
  if (self) arm(4, self, '#fff6e0');
  beats(LEAD, 40, 200, (i) => jolt(lerp(rook.x, mx, rnd(i)), my, lerp(rook.z, mz, rnd(i)), 0.7, i));
  // (And one from every school in the city, a moment after.)
  const s = seg(LEAD + 0.8, LEAD + 2.2);
  if (st.c.pow && s > 0) streams(mx, my, mz, s, 1, 4, 0.22);
  if (st.c.pow && on(LEAD + 1.8)) {
    ringOut(mx, mz, 1, 30, 0.7, { color: '#ffffff' });
    light(mx, my, mz, 16, 40, 0.4, '#ffffff');
    sound('cast_light', mx, mz, 160, 1);
  }
});

/** It goes back to whoever it came from: out of him, up, and in at every window. (`pow`: and leaves him standing.) */
defineAct('king.home', 5, () => {
  const { ax: x, ay: y, az: z, pow } = st.c;
  if (on(0)) sound('shimmer', x, z, 160, 1);
  const c = king();
  if (!c) return;
  const fade = 1 - seg(3.8, 4.8);
  prop(8, 'circle', x, y + 0.12, z, 4 * easeOut(seg(0, 0.8)), fade, CROWN);
  if (!pow) prop(9, 'pillar', x, y, z, 1.3 * seg(0, 0.8) * fade, 0.8 * fade, '#fff6e0').h = 34;
  FROM_HALLS.forEach((h, i) => {
    const T = 0.5 + i * 0.16;
    const k = seg(T, T + 1.7);
    if (k <= 0 || k >= 1) return;
    const hx = c.x + h.x * 1.1;
    const hz = c.z + h.z * 1.1;
    const q = k * k * (3 - 2 * k);
    const px = lerp(x, hx, q);
    const pz = lerp(z, hz, q);
    const py = lerp(y + 1.4, ground(hx, hz) + 3, q) + Math.sin(q * Math.PI) * 7;
    prop(i, 'orb', px, py, pz, 0.5, 1, h.color);
    beats(T, T + 1.7, 14, () => sparks(px, py, pz, 3, 1.5, { life: 1, size: 0.3, color: '#ffffff', fadeTo: h.color, gravity: 0.6, drag: 2 }));
  });
  FROM_HALLS.forEach((h, i) => {
    if (!on(2.2 + i * 0.16)) return;
    const hx = c.x + h.x * 1.1;
    const hz = c.z + h.z * 1.1;
    light(hx, ground(hx, hz) + 3, hz, 12, 24, 0.9, h.color);
    ringOut(hx, hz, 1, 12, 0.7, { color: h.color });
    sound('shimmer', x, z, 160, 0.8);
  });
  if (on(GONE_AT - 0.1) && !pow) {
    card({ tile: 'glint', x, y: y + 1.3, z, size: 7, life: 0.5, hot: 1, color: '#ffffff' });
    sparks(x, y + 1.2, z, 30, 4, { life: 1.6, size: 0.3, color: '#ffffff', fadeTo: CROWN, gravity: -2, drag: 1.6 });
  }
});
/** And all of it comes to you. */
defineAct('king.sit', 5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const p = st.p;
  const fade = 1 - seg(4, 4.9);
  if (on(0)) {
    sound('charge', p.x, p.z, 160, 1);
    sound('rumble', p.x, p.z, 160, 0.8);
  }
  dusk(0.6 * Math.min(1, st.t) * fade, '#1d1230');
  streams(p.x, p.y + 2.8, p.z, seg(0.3, 1.8), fade, 0);
  prop(8, 'circle', p.x, p.y + 0.12, p.z, 5 * easeOut(seg(0.2, 1.2)), fade, CROWN);
  prop(9, 'circle', p.x, p.y + 2.8, p.z, 1.1 * seg(1.2, 2.2), fade, CROWN);
  prop(10, 'pillar', p.x, p.y, p.z, 1.2 * seg(1.4, 2.4) * fade, 0.7 * fade, CROWN).h = 40;
  const k = seg(0.2, 1.4);
  if (k > 0 && k < 1) prop(11, 'orb', lerp(x, p.x, k), lerp(y + 1.4, p.y + 2.8, k), lerp(z, p.z, k), 0.8, 1, '#fff6e0');
  if (!on(2.4)) return;
  ringOut(p.x, p.z, 2, 50, 1.1, { color: CROWN });
  light(p.x, p.y + 3, p.z, 18, 50, 0.8, CROWN);
  shake(1);
  sound('boom', p.x, p.z, 200, 1);
});
/** The old charter, held up between you: lines struck out of it and others written in, and then what it took goes home. */
defineAct('king.open', 5.4, () => {
  const { ax, az } = st.c;
  const p = st.p;
  const x = lerp(ax, p.x, 0.5);
  const z = lerp(az, p.z, 0.5);
  const y = ground(x, z);
  const up = easeOut(seg(0, 0.6));
  const fade = 1 - seg(3.6, 4.2);
  if (on(0)) sound('page', x, z, 90, 1);
  if (fade > 0) {
    const s = prop(0, 'seal', x, y + 1.2 + 0.6 * up + 0.08 * Math.sin(st.t * 3), z, 1.7 * up, fade, CROWN);
    s.tx = p.x;
    s.tz = p.z;
    s.h = seg(0.4, 3);
    prop(1, 'circle', x, y + 0.12, z, 3.4 * up, 0.8 * fade, CROWN);
  }
  // (The pen, going across it, a line at a time.)
  beats(0.6, 3.2, 26, (i) => {
    const row = Math.floor(i / 5);
    const a = Math.atan2(p.x - x, p.z - z) + Math.PI / 2;
    const off = ((i % 5) / 4 - 0.5) * 1.5;
    const px = x + Math.sin(a) * off;
    const pz = z + Math.cos(a) * off;
    const py = y + 2.4 - row * 0.24;
    card({ tile: 'glint', x: px, y: py, z: pz, size: 0.8, life: 0.25, hot: 1, color: i % 10 < 5 ? '#ff8a6a' : '#fff6e0' });
    sparks(px, py, pz, 2, 1.6, { life: 0.7, size: 0.2, color: '#ffffff', fadeTo: CROWN, gravity: 3, drag: 1 });
    if (i % 5 === 0) sound('page', x, z, 60, 0.6);
  });
  FROM_HALLS.forEach((h, i) => {
    const T = 3.3 + i * 0.06;
    const k = seg(T, T + 1.3);
    if (k <= 0 || k >= 1) return;
    const a = (i / 8) * Math.PI * 2;
    const far = 26 * k * k;
    prop(2 + i, 'orb', x + Math.sin(a) * far, y + 1.8 + Math.sin(k * Math.PI) * 6, z + Math.cos(a) * far, 0.5 * (1 - 0.5 * k), 1, h.color);
  });
  if (!on(3.3)) return;
  ringOut(x, z, 1, 46, 1.3, { color: '#ffffff' });
  for (const h of FROM_HALLS) sparks(x, y + 2, z, 6, 9, { life: 1.4, size: 0.36, color: '#ffffff', fadeTo: h.color, gravity: -1, drag: 1.4 });
  light(x, y + 3, z, 16, 46, 0.9, '#fff6e0');
  sound('cast_light', x, z, 200, 1);
});
