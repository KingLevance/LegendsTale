/* What each form's knack does in a fight (what they're called, and what the player's told of them, is in engine/knacks.ts).

   A knack is a handful of moments it has something to say at: a spell's cast, a blow's struck, one of theirs falls. sim.ts
   asks at each of them, and hands over a kit to do things with. Nothing here touches the sim but through that. What it
   keeps in mind is a `KnackState`, on the player, and new for every fight. */
import { ELEMENT_COLOR } from '../engine/content';
import { against } from '../engine/affinity';
import type { BattleStats } from '../engine/game';
import type { Element, OutfitId } from '../engine/types';
import type { Pickup, Player, Unit } from './sim';

export interface KnackState {
  id: OutfitId;
  /** How many of whatever it counts; seconds left of whatever it's got going; seconds till it can do it again. */
  n: number;
  t: number;
  wait: number;
  /** Who it's got in mind (a uid). */
  who: number;
  /** The once in a fight has been had. */
  used: boolean;
  /** Blows still to land again; and who's been got back up, and for how long. */
  echoes?: { u: Unit; left: number; amount: number; element: Element }[];
  risen?: { u: Unit; left: number }[];
}
export const newKnack = (id: OutfitId): KnackState => ({ id, n: 0, t: 0, wait: 0, who: 0, used: false });

export interface KnackKit {
  p: Player;
  stats: BattleStats;
  random(): number;
  /** Those of theirs still up within `r` of there, nearest first. */
  foes(x: number, z: number, r: number): Unit[];
  friends(r: number): Unit[];
  /** Whether it's one that can be pushed about, held and put off. */
  small(u: Unit): boolean;
  /** (`exact`: it's been worked out already what gets through to them. `tick`: a trickle.) */
  hurt(u: Unit, amount: number, element: Element, how?: 'exact' | 'tick'): void;
  blast(x: number, y: number, z: number, r: number, amount: number, element: Element, toss: number): void;
  /** Off his feet, and out of the way of (x,z). */
  shove(u: Unit, x: number, z: number, by: number): void;
  stun(u: Unit, sec: number): void;
  freeze(u: Unit, sec: number): void;
  chill(u: Unit, sec: number): void;
  daunt(u: Unit, sec: number): void;
  /** They've lost you. */
  lose(u: Unit): void;
  heal(share: number): void;
  shield(share: number, most: number): void;
  mana(n: number): void;
  /** So many seconds off your spells (but not the one in that slot). */
  ready(sec: number, but?: number): void;
  drop(kind: Pickup['kind'], u: Unit): void;
  pickups(): Pickup[];
  rise(u: Unit): Unit | null;
  dismiss(u: Unit): void;
  high(): number;
  show(kind: 'burst' | 'nova' | 'heal' | 'ward' | 'deflect' | 'zap', element: Element, x: number, y: number, z: number, r: number, to?: { x: number; y: number; z: number }): void;
  puff(x: number, y: number, z: number, color: string, n: number): void;
  /** A word over your head. */
  say(word: string, element: Element): void;
}

interface Moments {
  /** What a spell costs, against what it says (1), and what it's worth; before it's cast. */
  cost?(k: KnackState, kit: KnackKit): number;
  spell?(k: KnackState, kit: KnackKit): number;
  /** It's been cast, from that slot, for so much mana. (True: it's ready again already.) */
  cast?(k: KnackState, kit: KnackKit, slot: number, paid: number): boolean | void;
  /** A blow with the weapon's being struck: what it's worth. */
  blow?(k: KnackState, kit: KnackKit): number;
  /** What anything of yours is worth against them. (Asked often, and nothing's to come of asking.) */
  more?(k: KnackState, kit: KnackKit, u: Unit, element: string): number;
  /** Something of yours has landed (`real`: what it took off them). */
  hit?(k: KnackState, kit: KnackKit, u: Unit, real: number, element: Element): void;
  felled?(k: KnackState, kit: KnackKit, u: Unit): void;
  /** What's left of any harm to you. */
  less?(k: KnackState, kit: KnackKit): number;
  /** Whether this one's stopped altogether. */
  stops?(k: KnackState, kit: KnackKit, share: number): boolean;
  hurt?(k: KnackState, kit: KnackKit, share: number, by?: Unit): void;
  /** Whether you're to be let off falling. (It's seen to your health.) */
  saves?(k: KnackState, kit: KnackKit): boolean;
  dash?(k: KnackState, kit: KnackKit): void;
  /** Past somebody, on the way (once each a dash). */
  through?(k: KnackState, kit: KnackKit, u: Unit): void;
  landed?(k: KnackState, kit: KnackKit): void;
  /** What something picked up is worth. */
  got?(k: KnackState, kit: KnackKit, kind: Pickup['kind']): number;
  /** You've drunk more than you can hold: this much more. */
  brim?(k: KnackState, kit: KnackKit, share: number): void;
  /** What it does to your numbers while it's got something going (null: nothing just now). */
  tuned?(k: KnackState, own: BattleStats): Partial<BattleStats> | null;
  step?(k: KnackState, kit: KnackKit, dt: number): void;
}

const tick = (k: KnackState, dt: number) => {
  k.wait = Math.max(0, k.wait - dt);
  k.t = Math.max(0, k.t - dt);
};
const pass = (k: KnackState, _: KnackKit, dt: number) => tick(k, dt);
const chest = (u: { y: number; def: { scale: number } }) => u.y + u.def.scale * 1.1;
/** Is he facing the other way? */
const backTo = (u: Unit, p: Player) => {
  const [dx, dz] = [p.x - u.x, p.z - u.z];
  const d = Math.hypot(dx, dz);
  return d > 0.3 && (dx * Math.sin(u.yaw) + dz * Math.cos(u.yaw)) / d < -0.2;
};

/** How they're put to the player is in engine/knacks.ts: change a number here, and change it there. */
const MOMENTS: Partial<Record<OutfitId, Moments>> = {
  wizard: {
    cast(_, kit, __, paid) {
      if (paid <= 0 || kit.random() >= 1 / 8) return;
      kit.mana(paid);
      kit.say('FREE', 'arcane');
    },
  },
  duelist: { more: (_, __, u) => (u.hp >= u.maxHp - 0.5 ? 1.25 : 1) },
  wayfarer: { got: (_, __, kind) => (kind === 'health' || kind === 'mana' ? 1.5 : 1) },
  witch: {
    hurt(k, kit) {
      if (k.used || kit.p.hp > kit.stats.maxHp * 0.3) return;
      k.used = true;
      kit.heal(0.25);
      kit.show('heal', 'fire', kit.p.x, kit.p.y, kit.p.z, 1.6);
      kit.say('POTION', 'fire');
    },
  },
  knight: {
    cast(k) {
      k.n = 1;
    },
    blow(k, kit) {
      if (!k.n) return 1;
      k.n = 0;
      kit.puff(kit.p.x, kit.p.y + 1.4, kit.p.z, ELEMENT_COLOR.arcane, 12);
      return 1.5;
    },
  },
  ninja: {
    dash(_, kit) {
      kit.p.unseen = 1.5;
      for (const u of kit.foes(kit.p.x, kit.p.z, 16)) if (kit.small(u) && u.target === 'player') kit.lose(u);
      kit.puff(kit.p.x, kit.p.y + 0.8, kit.p.z, '#5a5f6e', 16);
    },
  },
  cleric: {
    step(k, kit, dt) {
      tick(k, dt);
      if (k.wait > 0) return;
      const near = kit.friends(9);
      if (kit.p.hp >= kit.stats.maxHp && !near.some((u) => u.hp < u.maxHp)) return;
      k.wait = 8;
      kit.heal(0.04);
      for (const u of near) u.hp = Math.min(u.maxHp, u.hp + kit.stats.maxHp * 0.04);
      kit.show('heal', 'light', kit.p.x, kit.p.y, kit.p.z, 3);
    },
  },
  thicket: {
    step(k, kit, dt) {
      k.t = kit.p.onGround && kit.p.speed < 0.3 && !kit.p.dash ? k.t + dt : 0;
      const on = k.t > 0.6;
      if (on && !k.n) kit.puff(kit.p.x, kit.p.y + 0.5, kit.p.z, ELEMENT_COLOR.earth, 14);
      k.n = on ? 1 : 0;
    },
    less: (k) => (k.n ? 0.7 : 1),
  },
  stormwitch: {
    cast(_, kit) {
      const { p } = kit;
      const u = kit.foes(p.x, p.z, 20)[0];
      if (!u) return;
      kit.show('zap', 'storm', p.x, p.y + 2.1, p.z, 1, { x: u.x, y: chest(u), z: u.z });
      kit.hurt(u, kit.stats.power * 0.9, 'storm');
    },
  },
  sandblade: {
    dash(k, kit) {
      if (k.wait > 0) return;
      k.wait = 2;
      const { p } = kit;
      kit.puff(p.x, p.y + 0.9, p.z, '#e2c48a', 40);
      for (const u of kit.foes(p.x, p.z, 5)) kit.stun(u, 1);
    },
    step: pass,
  },
  ranger: { more: (_, kit) => (kit.p.speed > kit.stats.speed * 0.5 ? 1.12 : 1) },
  toysoldier: {
    blow(k) {
      k.n = Math.min(5, k.n + 1);
      k.t = 2;
      return 1;
    },
    tuned: (k, own) => (k.n ? { rate: own.rate / (1 + 0.04 * k.n) } : null),
    step(k, _, dt) {
      tick(k, dt);
      if (!k.t) k.n = 0;
    },
  },
  corsair: { got: (_, __, kind) => (kind === 'gold' ? 1.5 : 1) },

  paladin: {
    stops(k, kit, share) {
      // (Not wasted on a scratch.)
      if (k.wait > 0 || share < 0.01) return false;
      k.wait = 12;
      kit.show('deflect', 'light', kit.p.x, kit.p.y + 1.2, kit.p.z, 1.4);
      kit.show('ward', 'light', kit.p.x, kit.p.y + 1, kit.p.z, 1.6);
      kit.say('NOT TODAY', 'light');
      return true;
    },
    step: pass,
  },
  lorekeeper: {
    cast(_, kit) {
      if (kit.random() >= 1 / 6) return;
      kit.say('AGAIN', 'arcane');
      return true;
    },
  },
  forgehand: {
    blow(k) {
      k.n++;
      return 1;
    },
    hit(k, kit, u) {
      if (k.n < 3) return;
      k.n = 0;
      kit.blast(u.x, chest(u), u.z, 3.5, kit.stats.hit * 0.65, 'fire', 0);
    },
  },
  tidecaller: { spell: (_, kit) => 1 + 0.25 * Math.min(1, kit.p.mana / kit.stats.maxMana) },
  hartknight: {
    through(_, kit, u) {
      kit.hurt(u, kit.stats.power * 0.8, 'earth');
      kit.shove(u, kit.p.x - (kit.p.dash?.x ?? 0), kit.p.z - (kit.p.dash?.z ?? 0), 2.5);
      kit.stun(u, 0.6);
    },
  },
  wildheart: { more: (_, kit) => 1 + 0.35 * Math.max(0, 1 - kit.p.hp / kit.stats.maxHp) },
  druid: {
    felled(_, kit, u) {
      if (kit.random() >= 1 / 3) return;
      kit.drop('health', u);
      kit.puff(u.x, u.y + 0.4, u.z, '#ff9ad0', 10);
    },
  },
  vampire: {
    // (However many go at once, there's only so fast anybody can drink.)
    felled(k, kit) {
      if (k.n >= 4) return;
      k.n++;
      k.t = 1;
      kit.heal(0.05);
      kit.puff(kit.p.x, kit.p.y + 1.2, kit.p.z, '#d01840', 8);
    },
    step(k, _, dt) {
      tick(k, dt);
      if (!k.t) k.n = 0;
    },
  },
  magpie: {
    got(_, kit) {
      kit.ready(1);
      return 1;
    },
    step(_, kit, dt) {
      const { p } = kit;
      for (const s of kit.pickups()) {
        const [dx, dz] = [p.x - s.x, p.z - s.z];
        const d = Math.hypot(dx, dz);
        if (s.kind === 'bag' || s.drawn !== undefined || d > 14 || d < 0.1) continue;
        const go = Math.min(1, (18 * dt) / d);
        s.x += dx * go;
        s.z += dz * go;
        s.y += (p.y - s.y) * go;
      }
    },
  },
  stitched: {
    saves(k, kit) {
      if (k.used) return false;
      k.used = true;
      const { p, stats } = kit;
      p.hp = Math.round(stats.maxHp * 0.3);
      p.safe = Math.max(p.safe, 1.5);
      kit.blast(p.x, p.y + 1, p.z, 5, stats.power * 1.5, 'storm', 1);
      kit.show('zap', 'storm', p.x, p.y + 16, p.z, 1, { x: p.x, y: p.y + 1.5, z: p.z });
      kit.say('UP YOU GET', 'storm');
      return true;
    },
  },
  highwayman: { more: (_, kit, u) => (backTo(u, kit.p) ? 1.3 : 1) },
  stormskald: {
    hit(k, kit, u) {
      if (++k.n < 8 || k.wait > 0) return;
      k.n = 0;
      k.wait = 0.6;
      kit.show('zap', 'storm', u.x, u.y + 18, u.z, 1, { x: u.x, y: chest(u), z: u.z });
      kit.hurt(u, kit.stats.power * 1.6, 'storm');
    },
    step: pass,
  },

  pixie: { cost: (_, kit) => (kit.high() > 0.6 ? 0.5 : 1) },
  roseknight: {
    hurt(k, kit, _, by) {
      if (!by || k.wait > 0 || Math.hypot(by.x - kit.p.x, by.z - kit.p.z) > 4.5) return;
      k.wait = 1;
      kit.stun(by, 1.5);
      kit.chill(by, 2);
      kit.puff(by.x, by.y + 0.6, by.z, '#e0447a', 14);
    },
    step: pass,
  },
  thornling: {
    hurt(k, kit, share) {
      k.n += share;
      if (k.n < 0.25) return;
      k.n = 0;
      kit.blast(kit.p.x, kit.p.y + 0.8, kit.p.z, 6, kit.stats.power * 3, 'earth', 1);
    },
  },
  skywarden: { more: (_, kit) => (kit.high() > 0.6 ? 1.25 : 1) },
  blackiron: {
    landed(k, kit) {
      if (k.wait > 0) return;
      k.wait = 1.5;
      kit.blast(kit.p.x, kit.p.y + 0.4, kit.p.z, 4.5, kit.stats.power * 1.1, 'earth', 0.8);
    },
    step: pass,
  },
  // (Paid for where spells are: see `credit`.)
  lich: {},
  dread: {
    hurt(k, _, __, by) {
      if (by) k.who = by.uid;
    },
    more: (k, _, u) => (u.uid === k.who ? 1.25 : 1),
  },
  firstfire: {
    hit(_, __, u, real) {
      u.burn = 3;
      u.burnDps = Math.max(u.burnDps, real * 0.12);
    },
  },
  morningstar: {
    cast(_, kit, slot) {
      kit.ready(1, slot);
    },
  },
  cinderhelm: {
    step(k, kit, dt) {
      tick(k, dt);
      if (k.wait > 0) return;
      k.wait = 0.5;
      for (const u of kit.foes(kit.p.x, kit.p.z, 3.5)) {
        kit.hurt(u, kit.stats.power * 0.14, 'fire', 'tick');
        kit.puff(u.x, chest(u), u.z, '#ff8a3c', 4);
      }
    },
  },
  whitebishop: {
    hurt(k) {
      k.t = 0;
      k.n = 0;
    },
    step(k, kit, dt) {
      k.t += dt;
      if (k.t > 5 && !k.n) {
        k.n = 1;
        kit.puff(kit.p.x, kit.p.y + 1.6, kit.p.z, '#fff6d8', 14);
      }
    },
    spell: (k) => (k.n ? 1.25 : 1),
  },
  moondancer: {
    dash(k) {
      k.t = 3;
    },
    tuned: (k, own) => (k.t > 0 ? { rate: own.rate / 1.2 } : null),
    step: pass,
  },
  snowchief: {
    hurt(k, kit, share) {
      if (k.wait > 0 || share < 0.1) return;
      k.wait = 8;
      const { p } = kit;
      kit.show('nova', 'frost', p.x, p.y + 0.3, p.z, 6);
      for (const u of kit.foes(p.x, p.z, 6)) kit.freeze(u, 1.5);
    },
    step: pass,
  },
  hellkin: {
    felled(k) {
      k.n = Math.min(10, k.n + 1);
      k.t = 10;
    },
    more: (k) => 1 + 0.02 * k.n,
    step(k, _, dt) {
      tick(k, dt);
      if (!k.t) k.n = 0;
    },
  },

  regalia: { tuned: (_, own) => ({ surge: own.surge + 0.35 }) },
  gravecrown: {
    felled(k, kit, u) {
      if (!kit.small(u) || ++k.n < 4 || (k.risen?.length ?? 0) >= 3) return;
      const up = kit.rise(u);
      if (!up) return;
      k.n = 0;
      (k.risen ??= []).push({ u: up, left: 15 });
      kit.show('ward', 'shadow', u.x, u.y + 0.8, u.z, 1.4);
    },
    step(k, kit, dt) {
      k.risen = k.risen?.filter((r) => {
        r.left -= dt;
        if (r.left > 0 && r.u.state !== 'dead') return true;
        kit.puff(r.u.x, r.u.y + 1, r.u.z, ELEMENT_COLOR.shadow, 14);
        kit.dismiss(r.u);
        return false;
      });
    },
  },
  warchief: { less: (_, kit) => 1 - 0.04 * Math.min(8, kit.foes(kit.p.x, kit.p.z, 8).length) },
  thunderguard: {
    hit(k, kit, u, real) {
      if (k.wait > 0) return;
      k.wait = 0.3;
      const o = kit.foes(u.x, u.z, 9).find((w) => w !== u);
      if (o) kit.show('zap', 'storm', u.x, chest(u), u.z, 1, { x: o.x, y: chest(o), z: o.z });
      if (o) kit.hurt(o, Math.min(real * 0.4, kit.stats.power * 3), 'storm', 'exact');
      else if (u.hp > 0) kit.hurt(u, Math.min(real * 0.2, kit.stats.power * 1.5), 'storm', 'exact');
    },
    step: pass,
  },
  galerunner: {
    dash(k) {
      k.t = 3;
    },
    blow(k, kit) {
      if (!k.t) return 1;
      k.t = 0;
      kit.puff(kit.p.x, kit.p.y + 1, kit.p.z, ELEMENT_COLOR.wind, 14);
      return 1.5;
    },
    step: pass,
  },
  bearlord: {
    step(k, kit, dt) {
      if (k.t > 0) {
        const go = Math.min(dt, k.t);
        kit.heal(0.06 * go);
        if (Math.floor(k.t * 2) !== Math.floor((k.t - go) * 2)) kit.puff(kit.p.x, kit.p.y + 1, kit.p.z, ELEMENT_COLOR.earth, 6);
      }
      tick(k, dt);
      if (k.wait > 0 || kit.p.hp > kit.stats.maxHp * 0.35) return;
      k.wait = 40;
      k.t = 5;
      kit.show('heal', 'earth', kit.p.x, kit.p.y, kit.p.z, 2.4);
      kit.say('BEAR WITH ME', 'earth');
    },
  },
  frostwolf: {
    through(_, kit, u) {
      kit.hurt(u, kit.stats.power * 0.4, 'frost');
      kit.freeze(u, 1.5);
      kit.puff(u.x, chest(u), u.z, '#dff6ff', 12);
    },
  },
  seraph: {
    step(k, kit, dt) {
      if (!kit.p.wings?.open) return;
      kit.heal(0.02 * dt);
      tick(k, dt);
      if (k.wait > 0) return;
      k.wait = 1;
      const under = kit.friends(9).filter((u) => u.hp < u.maxHp);
      for (const u of under) {
        u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.04);
        kit.puff(u.x, chest(u), u.z, '#fff3b8', 5);
      }
    },
  },
  paleking: {
    felled(_, kit) {
      kit.shield(0.05, 0.25);
    },
  },
  starhorn: {
    cost: (k) => (k.n === 3 ? 0 : 1),
    spell: (k) => (k.n === 3 ? 1.4 : 1),
    cast(k, kit) {
      if (k.n === 3) {
        kit.show('burst', 'arcane', kit.p.x, kit.p.y + 2.4, kit.p.z, 1.2);
        k.n = 0;
      } else if (++k.n === 3) kit.say('MAKE A WISH', 'arcane');
    },
  },

  coldwarden: {
    step(k, kit, dt) {
      tick(k, dt);
      if (k.wait > 0) return;
      k.wait = 0.3;
      for (const u of kit.foes(kit.p.x, kit.p.z, 8)) kit.chill(u, 0.7);
    },
  },
  karrow: {
    brim(_, kit, share) {
      kit.shield(share, 0.3);
    },
  },
  oldking: { more: (_, __, u, element) => 1 / Math.min(1, against(element, u.element)) },
  starself: {
    hit(k, _, u, real, element) {
      const all = (k.echoes ??= []);
      if (all.length < 40) all.push({ u, left: 0.5, amount: real * 0.2, element });
    },
    step(k, kit, dt) {
      if (!k.echoes?.length) return;
      const due = k.echoes.filter((e) => (e.left -= dt) <= 0);
      if (!due.length) return;
      k.echoes = k.echoes.filter((e) => e.left > 0);
      for (const e of due) {
        if (e.u.state === 'dead') continue;
        kit.puff(e.u.x, chest(e.u), e.u.z, '#b9c4ff', 5);
        kit.hurt(e.u, e.amount, e.element, 'exact');
      }
    },
  },
  kingsfear: {
    step(k, kit, dt) {
      tick(k, dt);
      if (k.wait > 0) return;
      const near = kit.foes(kit.p.x, kit.p.z, 9).filter((u) => kit.small(u));
      if (!near.length) return;
      k.wait = 7;
      for (const u of near) kit.daunt(u, 2.2);
      kit.show('nova', 'shadow', kit.p.x, kit.p.y + 0.3, kit.p.z, 5);
    },
  },
};

export const momentsOf = (k: KnackState | undefined): Moments | undefined => k && MOMENTS[k.id];

/** On Credit: what's missing of a spell's price, in health (a share of all of it). And you're never let spend the last of it. */
export const CREDIT = 0.75;
export const CREDIT_LEFT = 0.1;
export function credit(k: KnackState | undefined, p: Pick<Player, 'mana' | 'hp'>, cost: number, stats: Pick<BattleStats, 'maxHp' | 'maxMana'>): number | null {
  if (k?.id !== 'lich' || p.mana >= cost) return null;
  const owed = ((cost - p.mana) / stats.maxMana) * CREDIT * stats.maxHp;
  return p.hp - owed > stats.maxHp * CREDIT_LEFT ? owed : null;
}
