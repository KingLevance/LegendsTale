/* Going up the King's Stair (who's on it, and what it gives, is in engine/climb.ts).

     come    whoever's next is on their way up out of the stone
     fight   and here they are (see hunt.ts)
     won     they've gone, and are let finish what they were saying
     choose  the world holds still while you pick something to take on with you, or go home with what you've won
     rise    up to the next step: the stone mends itself, what was knocked down stands up again, and the clouds go by

   Everything's measured against a mage of a certain level, higher for each step, and not against you: so a stronger mage
   gets further up. The sim owns the world; this decides, and asks it through a `ClimbKit`. */
import { type BoonId, lapOf, offerOf, owedAt, STEPS, stepAt } from '../engine/climb';
import { battleStats, type BattleStats } from '../engine/game';
import { RANKS } from '../engine/content';
import { card, defineAct, light, on, prop, seg, shake, sound, st } from './cutaway';

export interface Climb {
  /** The step you're on, and the one you started from. */
  at: number;
  from: number;
  stage: 'come' | 'fight' | 'won' | 'choose' | 'rise';
  t: number;
  boons: BoonId[];
  offer: BoonId[];
  /** What was picked, till it's been dealt with. */
  picked: BoonId | 'leave' | null;
  /** You've had enough, half way through one. */
  quit?: boolean;
  /** Things to pick before you've begun, for the steps you've not had to win again. */
  owed: number;
  /** Your own strength, with all of that on top of it (worked out again when either changes). */
  worn?: { own: BattleStats; n: number; stats: BattleStats };
}
/** How far from the middle anybody can go; and how far apart you and they begin. */
export const STAIR_R = 27;
const APART = 19;
const COME = 0.9;
export const RISE = 3;
const WON = 1.9;
export const makeClimb = (from: number): Climb => ({ at: from, from, stage: 'come', t: 0, boons: [], offer: [], picked: null, owed: owedAt(from) });
/** Steps won, this time up. */
export const wonSteps = (c: Climb) => c.at - (c.stage === 'choose' || c.stage === 'rise' || c.stage === 'won' ? 0 : 1);

/** The mage that step `n` was made for. */
export function meantFor(n: number): BattleStats {
  const level = 20 + 4 * n;
  return battleStats({ level, renown: RANKS[Math.min(RANKS.length - 1, 5 + Math.floor(n / 4))].renown, loadout: { staff: 'archstaff', outfit: 'regalia', spells: [] } });
}
/** How tough whoever's on it is, in health; what one of their blows does; and how much worse, and quicker, than usual the
    rest of what they do is, for a mage of this much health. */
export function hardAt(n: number, own: BattleStats) {
  const m = meantFor(n);
  const lap = lapOf(n);
  return {
    hp: Math.round(m.power * stepAt(n).hp * 1.2 * (1 + 0.25 * lap)),
    blow: m.maxHp * 0.085 + m.ward,
    harm: Math.min(3.2, Math.max(0.55, m.maxHp / own.maxHp)) * (1.35 + 0.05 * Math.min(20, n)),
    quick: Math.max(0.62, 1 - 0.022 * (n - 1)),
  };
}

/** You, with what you've been given. */
export function boosted(c: Climb, own: BattleStats): BattleStats {
  const w = c.worn;
  if (w && w.own === own && w.n === c.boons.length) return w.stats;
  const n = (id: BoonId) => c.boons.reduce((k, b) => k + (b === id ? 1 : 0), 0);
  const stats: BattleStats = {
    ...own,
    power: own.power * 1.12 ** n('might'),
    maxHp: Math.round(own.maxHp * 1.15 ** n('heart')),
    manaRegen: own.manaRegen * (1 + 0.3 * n('spring')),
    leech: (own.leech ?? 0) + 0.02 * n('thirst'),
    rate: own.rate / (1 + 0.12 * n('haste')),
    dashes: own.dashes + n('feet'),
    dashBack: own.dashBack * 0.8 ** n('swift'),
    surge: own.surge + 0.3 * n('fury'),
  };
  c.worn = { own, n: c.boons.length, stats };
  return stats;
}

export interface ClimbKit {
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
    c.offer = offerOf(c.boons, p.lives, random);
    c.picked = null;
    go('choose');
  };
  if (c.stage === 'come') {
    if (c.owed > 0 && c.t > 0.3) choose();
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
    }
  } else if (c.stage === 'won') {
    if (c.t > WON) {
      kit.gone();
      choose();
    }
  } else if (c.stage === 'choose') {
    if (!c.picked) return false;
    if (c.picked === 'leave') return true;
    if (c.picked === 'chance') kit.life();
    c.boons.push(c.picked);
    c.picked = null;
    if (c.owed > 0) {
      c.owed--;
      go('come');
      return false;
    }
    kit.heal(0.4);
    kit.mend();
    kit.act('climb.rise');
    go('rise');
  } else if (c.t > RISE) {
    c.at++;
    go('come');
  }
  return false;
}

/** What the top of the screen says. */
export const climbLabel = (c: Climb) => `Step ${c.at}${lapOf(c.at) ? ` · round ${lapOf(c.at) + 1}` : ''}`;
/** What there is to pick from, for the screen. */
export interface ClimbView {
  at: number;
  won: number;
  offer: BoonId[];
  have: BoonId[];
  /** Before you've begun: how many there are still to pick, this one among them. */
  owed: number;
  next: string;
}
export const climbView = (c: Climb): ClimbView | null => (c.stage === 'choose' && !c.picked ? { at: c.at, won: c.at - c.from + (c.owed ? 0 : 1), offer: c.offer, have: c.boons, owed: c.owed, next: stepAt(c.at + (c.owed ? 0 : 1)).name } : null);

/** Every figure there is on it. */
export const STAIR_MODELS = [...new Set(STEPS.flatMap((s) => [s.model, ...(s.with ? [s.with.model] : [])]))];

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
