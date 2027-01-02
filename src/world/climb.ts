/* Going up the King's Stair (who's on it, and what it gives, is in engine/climb.ts).

     come    whoever's next is on their way up out of the stone
     fight   and here they are (see hunt.ts)
     won     they've gone, and are let finish what they were saying
     choose  the world holds still while you pick something to take on with you, or go home with what you've won
     rise    up to the next step: the stone mends itself, what was knocked down stands up again, and the clouds go by

   Everything's measured against a mage of a certain level, higher for each step, and not against you: so a stronger mage
   gets further up. The sim owns the world; this decides, and asks it through a `ClimbKit`. */
import { type BoonId, dealt, lapOf, offerOf, owedAt, PICKS, ROUNDS, stepAt, STEPS, SUMMIT } from '../engine/climb';
import type { Perks } from '../engine/stairgifts';
import type { StairRun } from '../engine/types';
import type { BattleStats } from '../engine/game';
import { parOf } from '../engine/levels';
import { pageOn } from '../engine/stairpages';
import { beats, card, defineAct, light, on, prop, seg, shake, sound, sparks, st } from './cutaway';
import { huntedIn } from './hunted';
import { floor, ringOut } from './spells';

export interface Climb {
  /** The step you're on, and the one you started from. */
  at: number;
  from: number;
  stage: 'come' | 'fight' | 'won' | 'choose' | 'rise';
  t: number;
  boons: BoonId[];
  offer: BoonId[];
  /** What was picked, till it's been dealt with. */
  picked: BoonId | 'leave' | 'again' | null;
  /** How many of them there are to pick from, and how many times more they can be swapped for others. */
  wide: number;
  swaps: number;
  /** How much of your health comes back between steps. */
  rest: number;
  /** You've had enough, half way through one. */
  quit?: boolean;
  /** Whoever's next is still being unpacked (see `readyStep` in scene.ts): the climb takes that much longer. */
  wait?: boolean;
  /** How many of the King's pages you've read (see stairpages.ts), if they're to be found this time; which of them you've just
      come to, and nothing moves till it's read; and the step the last was on, that there's only one to each. */
  read?: number;
  page?: number | null;
  paged?: number;
  /** You've been shown the place, the first time. */
  seen?: boolean;
  /** Things to pick before you've begun, for the steps you've not had to win again (and what was dealt you besides). */
  owed: number;
  /** Your own strength, with all of that on top of it (worked out again when either changes). */
  worn?: { own: BattleStats; n: number; at: number; stats: BattleStats };
}
/** How far from the middle anybody can go; and how far apart you and they begin. */
export const STAIR_R = 27;
const APART = 19;
const COME = 0.9;
export const RISE = 3;
const WON = 1.9;
/** At the very top, his crowns come over to you, and it's worth waiting for: how long they take, and then how long there is
    to look at them. */
export const CROWNING = 4.4;
const TOPPED = CROWNING + 2.2;
export function makeClimb(from: number, perks?: Perks): Climb {
  const owed = owedAt(from) + (perks?.head ?? 0);
  const pick = Math.min(owed, PICKS + (perks?.head ?? 0));
  return { at: from, from, stage: 'come', t: 0, boons: dealt(owed - pick), offer: [], picked: null, wide: perks?.wide ? 4 : 3, swaps: perks?.again ?? 0, rest: 0.4 + 0.1 * (perks?.rest ?? 0), owed: pick };
}
/** ...or going on with one from where it stood: that step's just been won, and there's something to pick for it. */
export function resumed(run: StairRun, perks?: Perks): Climb {
  return { ...makeClimb(run.from, perks), at: run.to, boons: [...run.boons], stage: 'won', t: TOPPED, swaps: run.swaps, owed: 0 };
}
/** Steps won, this time up. */
export const wonSteps = (c: Climb) => c.at - (c.stage === 'choose' || c.stage === 'rise' || c.stage === 'won' ? 0 : 1);

/** What level whoever's on step `n` is: a little past the King at the first, up to the hundredth over the first twenty, and on past anything you can be yourself,
    to twice that at the top. */
export const stairLevel = (n: number) => (n <= 20 ? 50 + 2.5 * n : 100 + 1.25 * (n - 20));
/** The long middle of it, from about the sixtieth step to the ninetieth: 0 below that and in the last ten, 1 from the sixty
    second to the seventy sixth, and going off again after. What you've won by then would otherwise carry you up it with no
    more trouble than the fortieth was. (See `strings` in hunt.ts too.) */
export const middle = (n: number) => Math.max(0, Math.min(1, (n - 54) / 8, (91 - n) / 15));
/** How tough whoever's on it is, in health; what one of their blows does; and how much worse, and quicker, than usual the
    rest of what they do is. All of it goes by their level, whoever's come up. Past the first ten you're going
    up with more and more to help you, so they're made to outlast that: `long` is set by how the bot gets on (see
    climb.test.ts), so that a step takes about half a minute at the twentieth, special moves and all, one and a half at the fiftieth, and
    three at the hundredth. */
export function hardAt(n: number) {
  const level = stairLevel(n);
  const par = parOf(level);
  const lap = lapOf(n);
  const past = Math.max(0, n - STEPS.length);
  // (The last ten are up against somebody who's got nearly all there is, and has every weapon made over half way through.)
  const last = n === SUMMIT ? 1.2 : lap >= ROUNDS.length - 1 ? 1.1 : 1;
  // (And they're all in a form worth having by now: first one of the better ones, and then what's to be won here. See outfits.ts.)
  const worn = Math.min(1, (n - 1) / 40);
  // (The middle comes down to just what the last ten start at, so it never drops.)
  const mid = lap >= ROUNDS.length - 1 ? 0 : Math.min(1, Math.max(0, (n - 54) / 8));
  // (And from the sixties up what's been won below begins to tell: more health, some of it back with every blow, and a special
  // move that's hardly over before there's another. So they hit harder to match, and the top's for somebody near the hundredth
  // level who doesn't stand still.)
  const late = Math.max(0, Math.min(1, (n - 62) / 38)) ** 0.6;
  const hits = (1 + 0.1 * mid + 0.06 * middle(n)) * (1 + 0.25 * Math.min(1, n / 20) + 1.6 * late);
  const long = 1 + 2 * (1 - Math.exp(-past / 35));
  return {
    level,
    hp: Math.round(par.attack * stepAt(n).hp * 1.75 * (1 + 0.1 * lap) * long * last * (1 + 0.08 * worn) * (1 + 0.1 * mid)),
    blow: par.health * 0.12 * last * hits * (1 + 0.42 * worn),
    harm: (1.3 + 0.03 * Math.min(20, n)) * last * hits * (1 + 0.42 * worn),
    quick: Math.max(0.62, 1 - 0.022 * (n - 1)) * (1 - 0.0048 * Math.min(90, past)),
  };
}

/** You, with what you've been given. */
export function boosted(c: Climb, own: BattleStats): BattleStats {
  const w = c.worn;
  if (w && w.own === own && w.n === c.boons.length && w.at === c.at) return w.stats;
  const n = (id: BoonId) => c.boons.reduce((k, b) => k + (b === id ? 1 : 0), 0);
  const stats: BattleStats = {
    ...own,
    power: own.power * (1 + 0.12 * n('might')),
    hit: own.hit * (1 + 0.12 * n('might')),
    maxHp: Math.round(own.maxHp * (1 + 0.15 * n('heart'))),
    manaRegen: own.manaRegen * (1 + 0.3 * n('spring')),
    leech: (own.leech ?? 0) + 0.02 * n('thirst'),
    rate: own.rate / (1 + 0.12 * n('haste')),
    dashes: own.dashes + n('feet'),
    dashBack: own.dashBack * 0.8 ** n('swift'),
    surge: own.surge + 0.3 * n('fury'),
  };
  c.worn = { own, n: c.boons.length, at: c.at, stats };
  return stats;
}

export interface ClimbKit {
  /** The place itself, for somebody who's never been (see firstsight.ts). */
  show(): void;
  /** Whoever's on this step, up out of the stone over there. */
  come(n: number, x: number, z: number): void;
  /** Nobody's left standing, and nobody's still talking. */
  clear(): boolean;
  gone(): void;
  act(id: string): void;
  /** Everything as it was before anybody fought over it. */
  mend(): void;
  /** Some of your health back, all of your mana, and (for the asking) another life. */
  heal(share: number): void;
  life(): void;
  feed(line: string): void;
  /** That's step `n` won, and whatever's on it is yours (see engine/stairgifts.ts). */
  won(n: number): void;
}
export interface Climber {
  x: number;
  z: number;
  lives: number;
}

/** One step of it: true once you've gone home. */
export function stepClimb(c: Climb, p: Climber, dt: number, random: () => number, kit: ClimbKit): boolean {
  c.t += dt;
  const go = (stage: Climb['stage']) => Object.assign(c, { stage, t: 0 });
  const choose = () => {
    c.offer = offerOf(c.boons, p.lives, random, c.wide);
    c.picked = null;
    go('choose');
  };
  if (c.stage === 'come') {
    const page = c.read === undefined || c.paged === c.at ? null : pageOn(c.at, c.read);
    if (page === 0 && !c.seen) {
      c.seen = true;
      kit.show();
    } else if (page !== null) Object.assign(c, { page, paged: c.at, t: 0 });
    else if (c.owed > 0 && c.t > 0.3) choose();
    else if (c.wait) c.t = Math.min(c.t, COME);
    else if (c.t > COME && c.owed <= 0) {
      // (Across the middle from you, wherever that is.)
      const d = Math.hypot(p.x, p.z);
      const [ux, uz] = d > 2 ? [p.x / d, p.z / d] : [0, 1];
      const far = Math.max(d - APART, -(STAIR_R - 6));
      kit.come(c.at, ux * far, uz * far);
      go('fight');
    }
  } else if (c.stage === 'fight') {
    if (c.t > 0.5 && kit.clear()) {
      go('won');
      kit.feed(`Step ${c.at} won!`);
      kit.won(c.at);
      if (c.at === SUMMIT) kit.act('climb.last');
    }
  } else if (c.stage === 'won') {
    if (c.t > (c.at === SUMMIT ? TOPPED : WON)) {
      kit.gone();
      choose();
    }
  } else if (c.stage === 'choose') {
    if (!c.picked) return false;
    if (c.picked === 'leave') return true;
    if (c.picked === 'again') {
      if (c.swaps-- > 0) choose();
      else Object.assign(c, { picked: null, swaps: 0 });
      return false;
    }
    if (c.picked === 'chance') kit.life();
    c.boons.push(c.picked);
    c.picked = null;
    if (c.owed > 0) {
      c.owed--;
      go('come');
      return false;
    }
    kit.heal(c.rest);
    kit.mend();
    kit.act('climb.rise');
    go('rise');
  } else if (c.t > RISE && !c.wait) {
    c.at++;
    go('come');
  }
  return false;
}

/** What the top of the screen says. */
export const climbLabel = (c: Climb) => `Step ${c.at}${lapOf(c.at) ? ` · ${ROUNDS[Math.min(ROUNDS.length - 1, lapOf(c.at))].name}` : ''}`;
/** What there is to pick from, for the screen. */
export interface ClimbView {
  at: number;
  won: number;
  offer: BoonId[];
  have: BoonId[];
  /** Before you've begun: how many there are still to pick, this one among them. */
  owed: number;
  /** Dealt to you already, for the steps below; and how many times you can ask for others. */
  dealt: number;
  swaps: number;
  next: string;
}
export const climbView = (c: Climb): ClimbView | null => (c.stage === 'choose' && !c.picked ? { at: c.at, won: c.at - c.from + (c.owed ? 0 : 1), offer: c.offer, have: c.boons, owed: c.owed, dealt: c.boons.length, swaps: c.swaps, next: stepAt(c.at + (c.owed ? 0 : 1)).name } : null);

/** The figures there are on it, from step `n` for so many. */
export const stairModels = (n: number, many: number) => [...new Set(Array.from({ length: many }, (_, i) => stepAt(n + i)).flatMap((s) => [...(s.you || s.person ? [] : [huntedIn(s.model, s.name)]), ...(s.with ?? []).map((w) => huntedIn(w.model, w.name))]))];

// ---- What it looks like ------------------------------------------------------------------------------------------------

/** Up: a ring of light goes out over the stone and it mends behind it; past the edge, the clouds are going down. */
defineAct('climb.rise', RISE, () => {
  const k = seg(0, RISE);
  const swell = Math.sin(Math.PI * k);
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) {
    sound('rumble', x, z, 200, 1);
    sound('shimmer', x, z, 200, 0.9);
    light(x, y + 3, z, 26, 40, 1.2);
  }
  shake(0.16 * swell);
  const out = seg(0, 1.5);
  if (out < 1) prop(0, 'circle', x, y + 0.2, z, 2 + (STAIR_R + 4) * out, 1 - out * out);
  prop(1, 'circle', x, y + 0.12, z, STAIR_R + 1.4, swell * 0.8);
  // (Streaks of it, going past.)
  const n = Math.floor(st.t * 26) - Math.floor((st.t - st.dt) * 26);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = STAIR_R + 4 + Math.random() * 12;
    card({ tile: 'column', x: x + Math.sin(a) * r, y: y - 6 + Math.random() * 16, z: z + Math.cos(a) * r, size: 0.8, tall: 7 + Math.random() * 7, life: 0.55, face: 'stand', hot: 0.6, alpha: 0.5 * swell });
  }
  if (on(RISE - 0.35)) {
    shake(0.6);
    sound('slam', x, z, 200, 0.9);
  }
});
/** The top: nine crowns come over from whoever had them (the scene draws those: see `lookOut`), each with a note of its own,
    and when you've got them all the whole sky knows about it. */
defineAct('climb.last', TOPPED, () => {
  const { x, y, z } = st.p;
  const T = CROWNING;
  if (on(0)) {
    sound('rumble', x, z, 200, 1);
    sound('charge', x, z, 200, 0.8);
  }
  const k = seg(0, T);
  // (The light gathers under your feet, and closes in.)
  prop(0, 'circle', x, y + 0.12, z, 3 + 7 * (1 - k), 0.25 + 0.75 * k, '#ffb52e');
  prop(1, 'circle', x, y + 0.16, z, 1.6 + 1.2 * k, 0.9 * k, '#fff0b8');
  shake(0.1 + 0.25 * k * k);
  beats(T * 0.5, T, 9, (i) => {
    sound(i % 3 === 2 ? 'clang_big' : 'shimmer', x, z, 200, 0.55 + 0.05 * i);
    light(x, y + 3, z, 8 + i * 1.5, 18, 0.25);
    ringOut(x, z, 1, 7 + i, 0.4, { alpha: 0.5 });
    sparks(x, y + 2.4, z, 10, 6, { life: 0.8, size: 0.24, color: '#fff6cf', fadeTo: '#ff9a1e', gravity: 6, drag: 1 });
  });
  if (st.t > T) {
    const out = seg(T, TOPPED);
    prop(2, 'pillar', x, y, z, 2.6 * (1 - out) + 0.4, 0.85 * (1 - out) * (1 - out)).h = 60;
    prop(3, 'circle', x, y + 0.2, z, 3 + STAIR_R * out, 1 - out * out, '#ffb52e');
  }
  if (!on(T)) return;
  ringOut(x, z, 2, 46, 0.9);
  floor('burst', x, z, 14, 0.8, { grow: 1.4 });
  sparks(x, y + 1.5, z, 60, 14, { life: 1.6, size: 0.36, color: '#fff6cf', fadeTo: '#ff7a12', gravity: 5, drag: 0.8 }, true);
  light(x, y + 4, z, 30, 60, 1.2);
  shake(1);
  sound('explosion', x, z, 200, 1);
  sound('boom', x, z, 200, 1);
});
