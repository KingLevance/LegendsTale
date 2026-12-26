/* Getting away from Perrin at Hollin (act four, uphold; what's said is HUNTED in engine/story.ts). You can't outrun him, and
   he's seen every spell you have, so it's done on foot, from one bank of smoke to the next.

     fell    he comes for you, and half a roof comes down between you
     hunt    he's somewhere ahead, turning, with the light of his spear out in front of him. Be seen in it and he comes
             straight at you: unless he's lost you before he goes, when it's only to where he saw you last
     caught  he has you: it goes dark, and you try again from the last smoke you were in. It gets easier each time

   At the trees it's back to cause.ts. */
import { HUNTED } from '../engine/story';
import { seesInto, type Spot } from './spots';
import { say, type Rival } from './rival';
import type { Sim, Unit } from './sim';

export interface Chase {
  stage: 'fell' | 'hunt' | 'caught' | 'away';
  t: number;
  /** The banks of smoke, on the way to the trees; and the trees. */
  banks: Spot[];
  out: Spot;
  /** The furthest of them you've got to. */
  safe: number;
  /** How nearly he's seen you (0..1); and how long till he comes at you (null: he isn't about to), and at what. */
  seen: number;
  /** Which way he's turning to look. */
  aim: number;
  tell: number | null;
  last: Spot;
  /** Where he's stood, which side of your way that is, how long he's been there; and what you were at when he got there. */
  stand: Spot;
  side: 1 | -1;
  stood: number;
  you: Spot;
  again: number;
  /** What he shouts, and when next. */
  shout: number;
  next: number;
  dark: boolean;
  /** The smoke's to be sent up again. */
  puff: number;
}
export interface ChaseKit {
  put(u: Unit, x: number, z: number): void;
  back(x: number, z: number, to: Spot): void;
  clear(a: Spot, b: Spot): boolean;
  /** Everybody but him's gone. */
  alone(): void;
  act(id: string, x: number, z: number, u?: Unit): void;
}

/** How far a bank of smoke hides you; how far the light of his spear goes, and how wide (radians, to each side). */
export const SMOKE = 4.4;
export const BEAM = 19;
export const WIDE = 0.5;
const TELL = 0.75;
const NOTICE = 0.42;
/** He'd have to walk into you. */
const TOUCH = 1.7;
const STAYS = 8;
/** Out in the open he can hear you in the snow: he turns to it, this fast (radians a second). */
const TURN = 1.25;
const SMOKES = 5;

/** From the inn, across the bottom of the village and round behind the last house, to the pines. (From its middle.) */
const BANKS: [number, number][] = [
  [37, -5],
  [16, -5],
  [-1, -20],
  [-14, -2],
  [-6, 19],
  [-28, 26],
];
const OUT: [number, number] = [-49, 31];

export const makeChase = (x: number, z: number): Chase => {
  const at = ([dx, dz]: [number, number]) => ({ x: x + dx, z: z + dz });
  return { stage: 'fell', t: 0, banks: BANKS.map(at), out: at(OUT), safe: 0, seen: 0, aim: 0, tell: null, last: at(BANKS[0]), stand: at(BANKS[1]), side: 1, stood: 0, you: at(BANKS[0]), again: 0, shout: 0, next: 1.5, dark: false, puff: 0 };
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const inSmoke = (c: Chase, p: Spot) => c.banks.findIndex((b) => far(b, p) < SMOKE);

/** He can see you: you're in his light, with nothing in the way. */
const sees = (c: Chase, u: Unit, p: Spot, kit: ChaseKit, wide = WIDE, reach = BEAM) => inSmoke(c, p) < 0 && seesInto(u, u.yaw, p, wide, reach) && kit.clear(u, p);

export function stepChase(c: Chase, r: Rival, sim: Sim, dt: number, kit: ChaseKit): void {
  const p = sim.player;
  const u = r.rook!;
  const m = u.rook!;
  const to = (stage: Chase['stage']) => void Object.assign(c, { stage, t: 0 });
  const hint = (text: string, time = 0.4) => Object.assign(r, { hint: text, hintLeft: time });
  c.t += dt;
  if ((c.puff -= dt) <= 0) {
    c.puff = SMOKES;
    for (const b of c.banks) if (c.stage !== 'fell' || c.dark) if (far(b, p) < 48) kit.act('cause.smoke', b.x, b.z);
  }
  /** There at once, on a streak of lightning. */
  const flash = (x: number, z: number) => {
    kit.act('cause.gone', u.x, u.z);
    kit.put(u, x, z);
    m.home = { x: u.x, z: u.z };
    kit.act('cause.here', u.x, u.z);
  };
  /** Somewhere between you and the trees, and off to one side. */
  const post = () => {
    const d = far(c.out, p) || 1;
    const [ax, az] = [(c.out.x - p.x) / d, (c.out.z - p.z) / d];
    c.side = c.side === 1 ? -1 : 1;
    const next = c.banks[c.safe + 1] ?? c.out;
    const on = Math.min(13, far(next, p) * 0.55);
    // (Toward wherever you'd be making for next, and stood back from it.)
    const n = far(next, p) || 1;
    const [bx, bz] = n > 5 ? [(next.x - p.x) / n, (next.z - p.z) / n] : [ax, az];
    c.stand = { x: p.x + bx * on - bz * c.side * 9, z: p.z + bz * on + bx * c.side * 9 };
    c.you = { x: p.x, z: p.z };
    c.stood = 0;
    flash(c.stand.x, c.stand.z);
    c.aim = Math.atan2(p.x - u.x, p.z - u.z) + c.side * 0.5;
  };
  /** Back in the smoke, and him gone past. */
  const again = () => {
    const at = c.banks[c.safe];
    kit.back(at.x, at.z, c.banks[c.safe + 1] ?? c.out);
    Object.assign(c, { seen: 0, tell: null, dark: false, puff: 0, next: 2 });
    post();
    to('hunt');
  };

  if (c.stage === 'fell') {
    if (c.t - dt <= 0) {
      m.mark = { x: p.x, z: p.z };
      kit.act('cause.fall', (u.x + p.x) / 2, (u.z + p.z) / 2, u);
    }
    c.dark = c.t > 0.75 && c.t < 2.1;
    if (c.dark && c.t - dt <= 0.75) c.puff = 0;
    if (c.t < 1.7) return;
    kit.alone();
    again();
    return;
  }
  if (c.stage === 'caught') {
    m.mark = { x: p.x, z: p.z };
    c.dark = c.t > 1.5 && c.t < 2.7;
    if (c.t >= 2.3) again();
    return;
  }
  if (c.stage === 'away') return;

  const bank = inSmoke(c, p);
  if (bank > c.safe) c.safe = bank;
  if (far(p, c.out) < 4.5) {
    r.hintLeft = 0;
    to('away');
    return;
  }
  const caught = () => {
    say(r, HUNTED.caught[c.again % HUNTED.caught.length]);
    c.again++;
    r.hintLeft = 0;
    to('caught');
  };
  const easy = 1 + c.again * 0.3;
  c.stood += dt;
  if (c.tell !== null) {
    // (His eyes are on you for as long as he can see you at all.)
    const still = inSmoke(c, p) < 0 && far(u, p) < BEAM + 8 && kit.clear(u, p);
    if (still) c.last = { x: p.x, z: p.z };
    m.mark = { ...c.last };
    hint(still ? 'He’s seen you! Get out of his sight!' : 'He’s lost you. Keep out of his way!');
    if ((c.tell -= dt) > 0) return;
    c.tell = null;
    c.seen = 0;
    const d = far(u, c.last) || 1;
    const gap = Math.max(0, d - 1.4);
    flash(u.x + ((c.last.x - u.x) / d) * gap, u.z + ((c.last.z - u.z) / d) * gap);
    if (still || far(u, p) < TOUCH) return caught();
    // (And has a look round, from there.)
    c.stood = STAYS - 2.6;
    c.you = { x: p.x, z: p.z };
    c.stand = { x: u.x, z: u.z };
    return;
  }
  const you = sees(c, u, p, kit);
  if (far(u, p) < TOUCH) return caught();
  c.seen = Math.max(0, c.seen + (you ? 1 / (NOTICE * easy) : -0.8) * dt);
  if (c.seen >= 1) {
    c.tell = TELL * easy;
    c.last = { x: p.x, z: p.z };
    kit.act('cause.fix', u.x, u.z, u);
    return;
  }
  // Turning, one way and the other, over the ground you've to cross.
  const next = c.banks[c.safe + 1] ?? c.out;
  const mid = { x: (c.banks[c.safe].x + next.x) / 2, z: (c.banks[c.safe].z + next.z) / 2 };
  const base = Math.atan2(mid.x - u.x, mid.z - u.z);
  const want = bank < 0 ? Math.atan2(p.x - u.x, p.z - u.z) : base + Math.sin(c.stood * 1.05 + 0.3) * 1.75 * c.side;
  const turn = Math.atan2(Math.sin(want - c.aim), Math.cos(want - c.aim));
  c.aim += Math.max(-1, Math.min(1, turn / (dt * (bank < 0 ? TURN / easy : 2.4)))) * dt * (bank < 0 ? TURN / easy : 2.4);
  const a = c.aim;
  m.mark = { x: u.x + Math.sin(a) * 6, z: u.z + Math.cos(a) * 6 };
  if (c.stood > STAYS || (far(c.you, p) > 17 && c.stood > 1.2)) post();

  if ((c.next -= dt) <= 0 && !r.line && !r.queue.length) {
    if (c.shout < HUNTED.chase.length) say(r, [HUNTED.chase[c.shout++]]);
    c.next = 7;
  }
  // (The first of the way, and the middle of it.)
  const n = far(next, p) || 1;
  const step = { x: p.x + ((next.x - p.x) / n) * 6, z: p.z + ((next.z - p.z) / n) * 6 };
  if (you) hint('You’re in his light! Get out of it!');
  else if (bank >= 0) hint([p, step, mid].some((q) => seesInto(u, u.yaw, q, WIDE + 0.25, BEAM + 6)) ? 'He can’t see you in the smoke. Wait for his light to go past.' : c.safe === c.banks.length - 1 ? 'He’s looking the other way. Run for the trees!' : 'He’s looking the other way. Run for the next smoke!');
  else hint(n > far(c.banks[c.safe], p) ? 'He can hear you! Get back into the smoke!' : c.safe === c.banks.length - 1 ? 'He can hear you! Get to the trees!' : 'He can hear you! Get into the smoke!');
}

export const chaseWay = (c: Chase): { at: Spot; near: number; say: string } | null => (c.stage !== 'hunt' ? null : c.safe < c.banks.length - 1 ? { at: c.banks[c.safe + 1], near: SMOKE - 1, say: 'Get to the next smoke' } : { at: c.out, near: 4, say: 'Get to the trees' });
